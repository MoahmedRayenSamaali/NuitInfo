const path = require('path');
const express = require('express');

const { clientDetector } = require('./middleware/clientDetector');
const state = require('./store/state');
const { box, ANSI, colorize, footerNav } = require('./utils/ansi');

// Terminal views
const { renderHome } = require('./views/terminal/home');
const { renderQuizList, renderQuizQuestion, renderQuizFeedback } = require('./views/terminal/quiz');
const { renderStats } = require('./views/terminal/stats');
const { renderClassement } = require('./views/terminal/classement');
const { renderInfo } = require('./views/terminal/info');
const { streamIntroAnimation } = require('./views/terminal/intro');

// Web views
const { renderWebLayout, escapeHtml } = require('./views/web/layout');
const {
  renderWebHome,
  renderWebQuizList,
  renderWebQuizQuestion,
  renderWebStats,
  renderWebClassement,
  renderWebInfo,
} = require('./views/web/pages');

function getBaseUrl(req) {
  const host = req.get('host');
  if (!host) return 'http://localhost:3000';
  return `${req.protocol}://${host}`;
}

function createApp() {
  const app = express();
  app.set('trust proxy', true);

  // Parse both curl default (-d "reponse=b") and JSON payloads
  app.use(express.urlencoded({ extended: true }));
  app.use(express.json());

  // Static web assets must bypass terminal content negotiation
  app.use(express.static(path.join(__dirname, '..', 'public')));

  // Lightweight JSON API for web live polling
  app.get('/api/state', (_req, res) => {
    res.json({
      stats: state.getStatsSummary(),
      leaderboard: state.getLeaderboard(),
      questions: state.getQuestions(),
    });
  });

  // Apply content negotiation for all application screens
  app.use(clientDetector);

  // 1. Accueil (/)
  app.get('/', (req, res) => {
    state.recordVisit(req.isTerminal);
    const stats = state.getStatsSummary();
    const baseUrl = getBaseUrl(req);

    if (req.isTerminal) {
      return res.sendTerminal(renderHome(stats, baseUrl));
    }
    return res.send(renderWebHome(stats, baseUrl));
  });

  // 2. Parcours: Quiz overview (/quiz)
  app.get('/quiz', (req, res) => {
    state.recordVisit(req.isTerminal);
    const questions = state.getQuestions();

    if (req.isTerminal) {
      return res.sendTerminal(renderQuizList(questions));
    }
    return res.send(renderWebQuizList(questions));
  });

  // 2b. Parcours: Single question (/quiz/:id)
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
        return res.sendTerminal(`${notFound}\n\n${footerNav('/quiz')}\n`, 404);
      }
      return res.status(404).send(
        renderWebLayout({
          title: 'Question introuvable',
          activePath: '/quiz',
          content: `<div class="alert alert-bad">Question #${escapeHtml(req.params.id)} introuvable. <a href="/quiz" style="color: var(--cyan);">Retour au quiz</a></div>`,
        })
      );
    }

    if (req.isTerminal) {
      return res.sendTerminal(renderQuizQuestion(question, baseUrl));
    }
    return res.send(renderWebQuizQuestion(question, null, baseUrl));
  });

  // 3. Interaction: Submit quiz answer (POST /quiz/:id)
  app.post('/quiz/:id', (req, res) => {
    const choice = req.body.reponse ?? req.body.answer ?? '';
    const pseudo = req.body.pseudo ?? req.body.team ?? '';
    const source = req.isTerminal ? 'terminal' : 'web';
    const baseUrl = getBaseUrl(req);

    const result = state.submitQuizAnswer(req.params.id, choice, pseudo, source);

    if (req.isTerminal) {
      return res.sendTerminal(renderQuizFeedback(result), result.ok ? 200 : 400);
    }

    const question = state.getQuestionById(req.params.id);
    if (!question) {
      return res.status(404).send(
        renderWebLayout({
          title: 'Erreur',
          activePath: '/quiz',
          content: `<div class="alert alert-bad">${escapeHtml(result.error)}</div>`,
        })
      );
    }
    return res.status(result.ok ? 200 : 400).send(renderWebQuizQuestion(question, result, baseUrl));
  });

  // 2c. Parcours: Shared statistics (/stats)
  app.get('/stats', (req, res) => {
    state.recordVisit(req.isTerminal);
    const stats = state.getStatsSummary();

    if (req.isTerminal) {
      return res.sendTerminal(renderStats(stats));
    }
    return res.send(renderWebStats(stats));
  });

  // 2d. Parcours: Shared leaderboard (/classement)
  app.get('/classement', (req, res) => {
    state.recordVisit(req.isTerminal);
    const leaderboard = state.getLeaderboard();

    if (req.isTerminal) {
      return res.sendTerminal(renderClassement(leaderboard));
    }
    return res.send(renderWebClassement(leaderboard));
  });

  // 3b. Interaction: Register or boost a team (POST /classement)
  app.post('/classement', (req, res) => {
    const team = req.body.equipe ?? req.body.team ?? req.body.pseudo ?? '';
    const source = req.isTerminal ? 'terminal' : 'web';

    if (!String(team).trim()) {
      if (req.isTerminal) {
        const err = box(
          [
            colorize('Paramètre manquant : equipe', ANSI.bold + ANSI.brightRed),
            colorize('Exemple : curl -sL -d "equipe=TeamNiort" <URL>/classement', ANSI.brightYellow),
          ],
          { title: 'ERREUR', borderColor: ANSI.red }
        );
        return res.sendTerminal(`${err}\n\n${footerNav('/classement')}\n`, 400);
      }
      return res.status(400).send(renderWebClassement(state.getLeaderboard(), ''));
    }

    const { entry, isNew } = state.applaudTeam(team, source);
    const msg = isNew
      ? `Équipe "${entry.name}" inscrite avec ${entry.score} pts !`
      : `Boost appliqué pour "${entry.name}" (${entry.score} pts) !`;

    if (req.isTerminal) {
      return res.sendTerminal(renderClassement(state.getLeaderboard(), msg));
    }
    return res.send(renderWebClassement(state.getLeaderboard(), msg));
  });

  // 2e. Parcours: Information & curl cheatsheet (/info)
  app.get('/info', (req, res) => {
    state.recordVisit(req.isTerminal);
    const baseUrl = getBaseUrl(req);

    if (req.isTerminal) {
      return res.sendTerminal(renderInfo(baseUrl));
    }
    return res.send(renderWebInfo(baseUrl));
  });

  // 4. Panache: Short ANSI boot animation (/intro)
  app.get('/intro', async (req, res) => {
    state.recordVisit(req.isTerminal);
    const stats = state.getStatsSummary();

    if (req.isTerminal) {
      await streamIntroAnimation(res, stats);
      return;
    }
    return res.redirect('/');
  });

  // 404 handler
  app.use((req, res) => {
    if (req.isTerminal) {
      const notFound = box(
        [
          colorize(`Route inconnue : ${req.path}`, ANSI.bold + ANSI.brightRed),
          colorize('Consultez / pour la liste des commandes disponibles.', ANSI.white),
        ],
        { title: '404 — ROUTE INCONNUE', borderColor: ANSI.red }
      );
      return res.sendTerminal(`${notFound}\n\n${footerNav('/')}\n`, 404);
    }

    return res.status(404).send(
      renderWebLayout({
        title: '404',
        activePath: '/',
        content: `<div class="alert alert-bad">Page introuvable. <a href="/" style="color: var(--cyan);">Retour à l'accueil</a></div>`,
      })
    );
  });

  return app;
}

module.exports = { createApp };
