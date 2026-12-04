const path = require('path');
const express = require('express');

const { clientDetector } = require('./middleware/clientDetector');
const state = require('./store/state');
const { ANSI, box, colorize, navBar, roleColor } = require('./ui');

// Terminal views
const { renderHome } = require('./views/terminal/home');
const { renderQuizList, renderQuizQuestion, renderQuizFeedback } = require('./views/terminal/quiz');
const { renderStats } = require('./views/terminal/stats');
const { renderClassement } = require('./views/terminal/classement');
const { renderPoll } = require('./views/terminal/poll');
const { renderAbout, renderHelp } = require('./views/terminal/info');
const { streamIntroAnimation, streamDemosceneLive } = require('./views/terminal/intro');
const {
  renderMatrix,
  renderCoffee,
  renderWhoami,
  render42,
  renderCredits,
} = require('./views/terminal/easterEggs');

// Web views
const { renderWebLayout, escapeHtml } = require('./views/web/layout');
const {
  renderWebHome,
  renderWebQuizList,
  renderWebQuizQuestion,
  renderWebStats,
  renderWebClassement,
  renderWebPoll,
  renderWebInfo,
} = require('./views/web/pages');

function getBaseUrl(req) {
  const host = req.get('host');
  if (!host) return 'http://localhost:3000';
  return `${req.protocol}://${host}`;
}

function getAdminToken() {
  return process.env.ADMIN_TOKEN || 'niort2026';
}

function requireAdmin(req, res, next) {
  const auth = req.get('authorization') || '';
  const bearer = auth.toLowerCase().startsWith('bearer ') ? auth.slice(7).trim() : '';
  const token = req.get('x-admin-token') || bearer;
  if (!token || token !== getAdminToken()) {
    return res.status(401).json({
      ok: false,
      error: 'Unauthorized: invalid or missing ADMIN_TOKEN.',
    });
  }
  return next();
}

function createApp() {
  const app = express();
  app.set('trust proxy', true);

  // Parse both curl default (-d "answer=b") and JSON payloads
  app.use(express.urlencoded({ extended: true }));
  app.use(express.json());

  // Static web assets bypass terminal content negotiation
  app.use(express.static(path.join(__dirname, '..', 'public')));

  // JSON snapshot API for polling / clients
  app.get('/api/state', (_req, res) => {
    res.json(state.getPublicSnapshot());
  });

  // Server-Sent Events (SSE) for real-time Web UI & Control Terminal watch
  app.get('/api/events', (req, res) => {
    res.status(200);
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    if (typeof res.flushHeaders === 'function') res.flushHeaders();

    const sendEvent = (payload) => {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    sendEvent({
      type: 'connected',
      time: new Date().toTimeString().slice(0, 5),
      detail: {},
      snapshot: state.getPublicSnapshot(),
    });

    const onUpdate = (event) => {
      sendEvent(event);
    };

    state.events.on('update', onUpdate);
    const heartbeat = setInterval(() => {
      res.write(': ping\n\n');
    }, 15000);

    req.on('close', () => {
      clearInterval(heartbeat);
      state.events.off('update', onUpdate);
    });
  });

  // Protected Control Terminal API (./bin/ctl)
  app.get('/api/ctl/status', requireAdmin, (_req, res) => {
    res.json({
      ok: true,
      uptimeSeconds: Math.round(process.uptime()),
      ...state.getPublicSnapshot(),
      settings: state.getSettings(),
    });
  });

  app.get('/api/ctl/list', requireAdmin, (_req, res) => {
    res.json({
      ok: true,
      settings: state.getSettings(),
      leaderboard: state.getLeaderboard(),
      poll: state.getPoll(),
      questions: state.getQuestions().map((q) => ({
        id: q.id,
        category: q.category,
        totalVotes: Object.values(q.votes).reduce((a, b) => a + b, 0),
      })),
    });
  });

  app.post('/api/ctl/set', requireAdmin, (req, res) => {
    const result = state.setSetting(req.body.key, req.body.value);
    return res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/ctl/theme', requireAdmin, (req, res) => {
    const result = state.setTheme(req.body.theme);
    return res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/ctl/broadcast', requireAdmin, (req, res) => {
    const ttl = Number(req.body.ttl) || 30;
    const result = state.setBroadcast(req.body.message, ttl);
    return res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/ctl/reset', requireAdmin, (_req, res) => {
    state.resetState();
    return res.json({ ok: true, message: 'État réinitialisé aux valeurs initiales.' });
  });

  // Content negotiation for all public application screens
  app.use(clientDetector);

  const webContext = () => ({
    themeName: state.getThemeName(),
    broadcast: state.getActiveBroadcast(),
  });

  const termOpts = (req) => ({
    themeName: state.getThemeName(),
    useTruecolor: req.useTruecolor,
  });

  // 1. Accueil (/) + optional ?anim=1 demoscene boot
  app.get('/', async (req, res) => {
    state.recordVisit(req.isTerminal);
    const stats = state.getStatsSummary();
    const baseUrl = getBaseUrl(req);

    if (req.isTerminal) {
      if (String(req.query.anim || '') === '1') {
        await streamDemosceneLive(res, stats, baseUrl, {
          ...termOpts(req),
          broadcast: state.getActiveBroadcast(),
        });
        return;
      }
      return res.sendTerminal(renderHome(stats, baseUrl, termOpts(req)));
    }
    return res.send(renderWebHome(stats, baseUrl, webContext()));
  });

  // Dedicated demoscene live route (/live)
  app.get('/live', async (req, res) => {
    state.recordVisit(req.isTerminal);
    const stats = state.getStatsSummary();
    const baseUrl = getBaseUrl(req);

    if (req.isTerminal) {
      await streamDemosceneLive(res, stats, baseUrl, {
        ...termOpts(req),
        broadcast: state.getActiveBroadcast(),
      });
      return;
    }
    return res.redirect('/');
  });

  // 2. Quiz overview (/quiz)
  app.get('/quiz', (req, res) => {
    state.recordVisit(req.isTerminal);
    const questions = state.getQuestions();
    const baseUrl = getBaseUrl(req);

    if (req.isTerminal) {
      return res.sendTerminal(renderQuizList(questions, baseUrl, termOpts(req)));
    }
    return res.send(renderWebQuizList(questions, webContext()));
  });

  // 2b. Single question (/quiz/:id)
  app.get('/quiz/:id', (req, res) => {
    state.recordVisit(req.isTerminal);
    const question = state.getQuestionById(req.params.id);
    const baseUrl = getBaseUrl(req);

    if (!question) {
      if (req.isTerminal) {
        const notFound = box(
          [
            colorize(`Question #${req.params.id} introuvable.`, ANSI.bold + ANSI.brightRed),
            colorize('Questions disponibles : /quiz/1 à /quiz/5', ANSI.white),
          ],
          { title: '404 — INTROUVABLE', borderColor: ANSI.red }
        );
        return res.sendTerminal(`${notFound}\n\n${navBar('/quiz', '/quiz/1')}\n`, 404);
      }
      return res.status(404).send(
        renderWebLayout({
          title: 'Question introuvable',
          activePath: '/quiz',
          content: `<div class="alert alert-bad">Question #${escapeHtml(req.params.id)} introuvable. <a href="/quiz" style="color: var(--cyan);">Retour au quiz</a></div>`,
          ...webContext(),
        })
      );
    }

    if (req.isTerminal) {
      return res.sendTerminal(renderQuizQuestion(question, baseUrl, termOpts(req)));
    }
    return res.send(renderWebQuizQuestion(question, null, baseUrl, webContext()));
  });

  // 3. Submit quiz answer (POST /quiz/:id)
  app.post('/quiz/:id', (req, res) => {
    const choice = req.body.reponse ?? req.body.answer ?? '';
    const pseudo = req.body.pseudo ?? req.body.team ?? '';
    const source = req.isTerminal ? 'terminal' : 'web';
    const baseUrl = getBaseUrl(req);

    const result = state.submitQuizAnswer(req.params.id, choice, pseudo, source);

    if (req.isTerminal) {
      return res.sendTerminal(renderQuizFeedback(result, baseUrl, termOpts(req)), result.ok ? 200 : 400);
    }

    const question = state.getQuestionById(req.params.id);
    if (!question) {
      return res.status(404).send(
        renderWebLayout({
          title: 'Erreur',
          activePath: '/quiz',
          content: `<div class="alert alert-bad">${escapeHtml(result.error)}</div>`,
          ...webContext(),
        })
      );
    }
    return res.status(result.ok ? 200 : 400).send(renderWebQuizQuestion(question, result, baseUrl, webContext()));
  });

  // 2c & 3c. Shared Poll (/poll)
  app.get('/poll', (req, res) => {
    state.recordVisit(req.isTerminal);
    const poll = state.getPoll();
    const baseUrl = getBaseUrl(req);

    if (req.isTerminal) {
      return res.sendTerminal(renderPoll(poll, baseUrl, termOpts(req)));
    }
    return res.send(renderWebPoll(poll, null, baseUrl, webContext()));
  });

  app.post('/poll', (req, res) => {
    const vote = req.body.vote ?? req.body.reponse ?? req.body.answer ?? '';
    const pseudo = req.body.pseudo ?? req.body.team ?? '';
    const source = req.isTerminal ? 'terminal' : 'web';
    const baseUrl = getBaseUrl(req);

    const result = state.submitPollVote(vote, pseudo, source);
    const poll = state.getPoll();

    if (req.isTerminal) {
      return res.sendTerminal(
        renderPoll(poll, baseUrl, { ...termOpts(req), feedback: result }),
        result.ok ? 200 : 400
      );
    }
    return res.status(result.ok ? 200 : 400).send(renderWebPoll(poll, result, baseUrl, webContext()));
  });

  // 2d. Shared statistics (/stats)
  app.get('/stats', (req, res) => {
    state.recordVisit(req.isTerminal);
    const stats = state.getStatsSummary();
    const baseUrl = getBaseUrl(req);

    if (req.isTerminal) {
      return res.sendTerminal(renderStats(stats, baseUrl, termOpts(req)));
    }
    return res.send(renderWebStats(stats, webContext()));
  });

  // 2e. Shared leaderboard (/classement)
  app.get('/classement', (req, res) => {
    state.recordVisit(req.isTerminal);
    const leaderboard = state.getLeaderboard();
    const baseUrl = getBaseUrl(req);

    if (req.isTerminal) {
      return res.sendTerminal(renderClassement(leaderboard, '', baseUrl, termOpts(req)));
    }
    return res.send(renderWebClassement(leaderboard, '', webContext()));
  });

  // 3b. Register or boost a team (POST /classement)
  app.post('/classement', (req, res) => {
    const team = req.body.equipe ?? req.body.team ?? req.body.pseudo ?? '';
    const source = req.isTerminal ? 'terminal' : 'web';
    const baseUrl = getBaseUrl(req);

    if (!String(team).trim()) {
      if (req.isTerminal) {
        const err = box(
          [
            colorize('Paramètre manquant : equipe', ANSI.bold + ANSI.brightRed),
            colorize(`Exemple : curl -sL -d "equipe=TeamNiort" ${baseUrl}/classement`, ANSI.brightYellow),
          ],
          { title: 'ERREUR', borderColor: ANSI.red }
        );
        return res.sendTerminal(`${err}\n\n${navBar('/classement', '/poll')}\n`, 400);
      }
      return res.status(400).send(renderWebClassement(state.getLeaderboard(), '', webContext()));
    }

    const { entry, isNew } = state.applaudTeam(team, source);
    const msg = isNew
      ? `Équipe "${entry.name}" inscrite avec ${entry.score} pts !`
      : `Boost appliqué pour "${entry.name}" (${entry.score} pts) !`;

    if (req.isTerminal) {
      return res.sendTerminal(renderClassement(state.getLeaderboard(), msg, baseUrl, termOpts(req)));
    }
    return res.send(renderWebClassement(state.getLeaderboard(), msg, webContext()));
  });

  // 2f. About & Info (/about and /info alias)
  app.get(['/about', '/info'], (req, res) => {
    state.recordVisit(req.isTerminal);
    const baseUrl = getBaseUrl(req);

    if (req.isTerminal) {
      return res.sendTerminal(renderAbout(baseUrl, termOpts(req)));
    }
    return res.send(renderWebInfo(baseUrl, webContext()));
  });

  // 2g. Help screen (/help)
  app.get('/help', (req, res) => {
    state.recordVisit(req.isTerminal);
    const baseUrl = getBaseUrl(req);

    if (req.isTerminal) {
      return res.sendTerminal(renderHelp(baseUrl, termOpts(req)));
    }
    return res.send(renderWebInfo(baseUrl, webContext()));
  });

  // 4. Short line-based boot animation (/intro)
  app.get('/intro', async (req, res) => {
    state.recordVisit(req.isTerminal);
    const stats = state.getStatsSummary();
    const baseUrl = getBaseUrl(req);

    if (req.isTerminal) {
      await streamIntroAnimation(res, stats, baseUrl, termOpts(req));
      return;
    }
    return res.redirect('/');
  });

  // 4b. Easter eggs
  app.get('/matrix', (req, res) => {
    state.recordVisit(req.isTerminal);
    return res.sendTerminal(renderMatrix(termOpts(req)));
  });

  app.get('/coffee', (req, res) => {
    state.recordVisit(req.isTerminal);
    return res.sendTerminal(renderCoffee(termOpts(req)));
  });

  app.get('/whoami', (req, res) => {
    state.recordVisit(req.isTerminal);
    return res.sendTerminal(renderWhoami(req, termOpts(req)));
  });

  app.get('/42', (req, res) => {
    state.recordVisit(req.isTerminal);
    return res.sendTerminal(render42(termOpts(req)));
  });

  app.get('/credits', (req, res) => {
    state.recordVisit(req.isTerminal);
    return res.sendTerminal(renderCredits(termOpts(req)));
  });

  // 404 handler (styled terminal box listing valid routes)
  app.use((req, res) => {
    if (req.isTerminal) {
      const danger = roleColor(state.getThemeName(), 'danger', req.useTruecolor);
      const notFound = box(
        [
          colorize(`Route inconnue : ${req.path}`, ANSI.bold + danger),
          '',
          colorize('Commandes valides :', ANSI.bold + ANSI.brightYellow),
          '  /   /quiz   /quiz/2   /poll   /stats   /classement   /about   /help',
          '  /live   /?anim=1   /matrix   /coffee   /whoami   /42   /credits',
        ],
        { title: '404 — ROUTE INCONNUE', borderColor: ANSI.red }
      );
      return res.sendTerminal(`${notFound}\n\n${navBar('/', '/help')}\n`, 404);
    }

    return res.status(404).send(
      renderWebLayout({
        title: '404',
        activePath: '/',
        content: `<div class="alert alert-bad">Page introuvable. <a href="/" style="color: var(--cyan);">Retour à l'accueil</a></div>`,
        ...webContext(),
      })
    );
  });

  return app;
}

module.exports = { createApp };
