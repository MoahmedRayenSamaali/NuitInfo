const fs = require('fs');
const path = require('path');
const EventEmitter = require('events');
const { listThemeNames } = require('../ui/themes');

const DATA_DIR = path.join(__dirname, '..', '..', 'data');
const STATE_FILE = path.join(DATA_DIR, 'state.json');
const events = new EventEmitter();
events.setMaxListeners(50);

const INITIAL_QUESTIONS = [
  {
    id: 1,
    category: 'HTTP & Protocole',
    question: "Quel en-tête HTTP permet au serveur d'adapter sa réponse entre navigateur et terminal ?",
    options: {
      a: 'X-Forwarded-For',
      b: 'Accept et User-Agent',
      c: 'Content-Length',
      d: 'Cache-Control',
    },
    correct: 'b',
    explanation:
      "Le duo Accept (absence de text/html) et User-Agent (curl, wget...) permet une négociation de contenu fiable.",
    votes: { a: 2, b: 14, c: 1, d: 1 },
  },
  {
    id: 2,
    category: 'Nuit de l\'Info 2026',
    question: "Quel type MIME doit renvoyer l'application pour un client terminal comme curl ?",
    options: {
      a: 'text/html; charset=utf-8',
      b: 'text/plain; charset=utf-8',
      c: 'application/octet-stream',
      d: 'application/xhtml+xml',
    },
    correct: 'b',
    explanation:
      'text/plain; charset=utf-8 garantit un affichage brut sans balises HTML et avec support UTF-8.',
    votes: { a: 1, b: 19, c: 2, d: 0 },
  },
  {
    id: 3,
    category: 'Accessibilité & Sobriété',
    question: 'Pourquoi limiter la sortie terminal à 80 colonnes maximum ?',
    options: {
      a: 'Pour économiser la RAM du serveur',
      b: 'Car HTTP interdit plus de 80 octets par ligne',
      c: 'Pour éviter les retours à la ligne cassés sur tout terminal',
      d: 'Pour désactiver les couleurs ANSI',
    },
    correct: 'c',
    explanation:
      'La largeur standard VT100/POSIX de 80 colonnes préserve l’alignement des tableaux et cadres ASCII/UTF-8.',
    votes: { a: 1, b: 0, c: 16, d: 1 },
  },
  {
    id: 4,
    category: 'Hub Niort Tech',
    question: "Quel code de statut HTTP indique qu'une ressource est créée ou mise à jour via POST ?",
    options: {
      a: '200 OK ou 201 Created',
      b: '418 I\'m a teapot',
      c: '304 Not Modified',
      d: '502 Bad Gateway',
    },
    correct: 'a',
    explanation:
      '200 OK (avec corps explicatif en terminal) ou 201 Created confirment le succès d’une interaction.',
    votes: { a: 12, b: 3, c: 1, d: 0 },
  },
  {
    id: 5,
    category: 'Éco-conception',
    question: 'Quel avantage majeur offre une interface terminal en plus du web moderne ?',
    options: {
      a: 'Elle nécessite 4 Go de JavaScript côté client',
      b: 'Elle fonctionne sans navigateur graphique et consomme très peu de bande passante',
      c: 'Elle bloque les requêtes GET',
      d: 'Elle remplace le protocole TCP',
    },
    correct: 'b',
    explanation:
      'Une vue texte pèse quelques kilo-octets, s’exécute partout en SSH/CLI et reste scriptable.',
    votes: { a: 0, b: 15, c: 1, d: 1 },
  },
];

const INITIAL_LEADERBOARD = [
  { name: 'NiortTech-Core', score: 420, correctAnswers: 4, attempts: 4, source: 'terminal' },
  { name: 'CyberMarais', score: 320, correctAnswers: 3, attempts: 4, source: 'web' },
  { name: 'VT100-Legends', score: 240, correctAnswers: 2, attempts: 3, source: 'terminal' },
  { name: 'DeuxSevres-Dev', score: 120, correctAnswers: 1, attempts: 2, source: 'web' },
];

const INITIAL_ACTIVITY = [
  { time: '00:42', actor: 'NiortTech-Core', action: 'Quiz #2 -> (b) Correct +100 pts', source: 'terminal' },
  { time: '00:51', actor: 'CyberMarais', action: 'Quiz #3 -> (c) Correct +100 pts', source: 'web' },
  { time: '00:58', actor: 'VT100-Legends', action: 'Quiz #1 -> (b) Correct +100 pts', source: 'terminal' },
];

const INITIAL_POLL = {
  question: 'Faut-il proposer un mode Terminal sobre sur les services publics et apps Web ?',
  yes: 24,
  no: 2,
};

const INITIAL_SETTINGS = {
  theme: 'cyber',
  motd: 'Sobriété numérique : 10 Ko en terminal vs plusieurs Mo en SPA.',
  quizBonus: 100,
};

function cloneDefaultState() {
  return {
    questions: JSON.parse(JSON.stringify(INITIAL_QUESTIONS)),
    leaderboard: JSON.parse(JSON.stringify(INITIAL_LEADERBOARD)),
    activityLog: JSON.parse(JSON.stringify(INITIAL_ACTIVITY)),
    poll: { ...INITIAL_POLL },
    settings: { ...INITIAL_SETTINGS },
    broadcast: null,
    metrics: {
      terminalRequests: 18,
      webRequests: 12,
      totalQuizAnswers: 91,
    },
  };
}

let state = loadState();

function normalizeState(parsed) {
  const base = cloneDefaultState();
  return {
    ...base,
    ...parsed,
    poll: { ...base.poll, ...(parsed.poll || {}) },
    settings: { ...base.settings, ...(parsed.settings || {}) },
    metrics: { ...base.metrics, ...(parsed.metrics || {}) },
  };
}

function loadState() {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const raw = fs.readFileSync(STATE_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.questions) && Array.isArray(parsed.leaderboard)) {
        return normalizeState(parsed);
      }
    }
  } catch {
    // Fall back to clean initial state if file is unreadable
  }
  return cloneDefaultState();
}

function persistState() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf8');
  } catch {
    // Non-fatal in read-only environments
  }
}

function formatNowHHMM() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function emitUpdate(type, detail = {}) {
  events.emit('update', {
    type,
    time: formatNowHHMM(),
    detail,
    snapshot: getPublicSnapshot(),
  });
}

function recordVisit(isTerminal) {
  if (isTerminal) {
    state.metrics.terminalRequests += 1;
  } else {
    state.metrics.webRequests += 1;
  }
  persistState();
  emitUpdate('visit', { source: isTerminal ? 'terminal' : 'web' });
}

function getQuestions() {
  return state.questions;
}

function getQuestionById(id) {
  const num = Number(id);
  return state.questions.find((q) => q.id === num) || null;
}

function sanitizeActor(rawName, source) {
  const cleaned = String(rawName || '')
    .replace(/[\r\n\t\x1b<>]/g, '')
    .trim()
    .slice(0, 22);
  if (cleaned) return cleaned;
  return source === 'terminal' ? 'Voyageur-CLI' : 'Visiteur-Web';
}

function submitQuizAnswer(questionId, rawChoice, rawActor, source = 'terminal') {
  const question = getQuestionById(questionId);
  if (!question) {
    return { ok: false, error: `Question #${questionId} introuvable (1 à ${state.questions.length}).` };
  }

  const choice = String(rawChoice || '').trim().toLowerCase();
  if (!['a', 'b', 'c', 'd'].includes(choice)) {
    return { ok: false, error: 'Réponse invalide. Utilisez a, b, c ou d (ex: reponse=b).' };
  }

  const actor = sanitizeActor(rawActor, source);
  const isCorrect = choice === question.correct;
  const bonus = Number(state.settings.quizBonus) || 100;
  const points = isCorrect ? bonus : 20;

  question.votes[choice] = (question.votes[choice] || 0) + 1;
  state.metrics.totalQuizAnswers += 1;

  let entry = state.leaderboard.find((p) => p.name.toLowerCase() === actor.toLowerCase());
  if (!entry) {
    entry = { name: actor, score: 0, correctAnswers: 0, attempts: 0, source };
    state.leaderboard.push(entry);
  }
  entry.score += points;
  entry.attempts += 1;
  if (isCorrect) entry.correctAnswers += 1;
  entry.source = source;

  state.leaderboard.sort((a, b) => b.score - a.score || b.correctAnswers - a.correctAnswers);

  state.activityLog.unshift({
    time: formatNowHHMM(),
    actor,
    action: `Quiz #${question.id} -> (${choice}) ${isCorrect ? 'Correct' : 'Raté'} +${points} pts`,
    source,
  });
  state.activityLog = state.activityLog.slice(0, 8);

  persistState();

  const rank = state.leaderboard.indexOf(entry) + 1;
  emitUpdate('quiz', { questionId: question.id, choice, isCorrect, actor, points, source });

  return {
    ok: true,
    question,
    choice,
    isCorrect,
    points,
    actor,
    entry,
    rank,
  };
}

function submitPollVote(rawVote, rawActor, source = 'terminal') {
  const v = String(rawVote || '').trim().toLowerCase();
  let normalized = '';
  if (['yes', 'oui', 'y', 'o', '1', 'pour'].includes(v)) normalized = 'yes';
  else if (['no', 'non', 'n', '0', 'contre'].includes(v)) normalized = 'no';

  if (!normalized) {
    return { ok: false, error: 'Vote invalide. Utilisez vote=yes ou vote=no (oui/non).' };
  }

  const actor = sanitizeActor(rawActor, source);
  state.poll[normalized] += 1;

  state.activityLog.unshift({
    time: formatNowHHMM(),
    actor,
    action: `Sondage -> (${normalized === 'yes' ? 'OUI' : 'NON'})`,
    source,
  });
  state.activityLog = state.activityLog.slice(0, 8);

  persistState();
  emitUpdate('poll', { vote: normalized, actor, source });
  return { ok: true, vote: normalized, actor, poll: getPoll() };
}

function getPoll() {
  const yes = state.poll.yes || 0;
  const no = state.poll.no || 0;
  const total = yes + no;
  return {
    question: state.poll.question,
    yes,
    no,
    total,
    yesPct: total > 0 ? Math.round((yes / total) * 100) : 0,
    noPct: total > 0 ? Math.round((no / total) * 100) : 0,
  };
}

function getThemeName() {
  return state.settings.theme || 'cyber';
}

function setTheme(name) {
  const key = String(name || '').toLowerCase().trim();
  const allowed = listThemeNames();
  if (!allowed.includes(key)) {
    return { ok: false, error: `Thème inconnu "${name}". Disponibles : ${allowed.join(', ')}` };
  }
  state.settings.theme = key;
  persistState();
  emitUpdate('theme', { theme: key });
  return { ok: true, theme: key };
}

function getActiveBroadcast() {
  if (!state.broadcast || !state.broadcast.message) return null;
  if (Date.now() > state.broadcast.expiresAt) {
    state.broadcast = null;
    persistState();
    return null;
  }
  return state.broadcast;
}

function setBroadcast(message, ttlSeconds = 30) {
  const clean = String(message || '').replace(/[\r\n\t\x1b]/g, ' ').trim().slice(0, 140);
  if (!clean) {
    return { ok: false, error: 'Message de diffusion vide.' };
  }
  const expiresAt = Date.now() + ttlSeconds * 1000;
  state.broadcast = {
    message: clean,
    createdAt: Date.now(),
    expiresAt,
  };
  state.activityLog.unshift({
    time: formatNowHHMM(),
    actor: 'Control-CLI',
    action: `Annonce : ${clean.slice(0, 32)}`,
    source: 'terminal',
  });
  state.activityLog = state.activityLog.slice(0, 8);
  persistState();
  emitUpdate('broadcast', { message: clean, expiresAt });
  return { ok: true, broadcast: state.broadcast };
}

function getSettings() {
  return { ...state.settings };
}

function setSetting(key, value) {
  const cleanKey = String(key || '').trim();
  if (!cleanKey) return { ok: false, error: 'Clé requise.' };

  if (cleanKey === 'theme') {
    return setTheme(value);
  }
  if (cleanKey === 'motd') {
    state.settings.motd = String(value || '').replace(/[\r\n\t\x1b]/g, ' ').trim().slice(0, 120);
  } else if (cleanKey === 'quizBonus') {
    const num = Number(value);
    if (!Number.isFinite(num) || num < 10 || num > 1000) {
      return { ok: false, error: 'quizBonus doit être un nombre entre 10 et 1000.' };
    }
    state.settings.quizBonus = Math.round(num);
  } else {
    return { ok: false, error: `Clé inconnue "${cleanKey}". Clés valides : theme, motd, quizBonus` };
  }

  persistState();
  emitUpdate('setting', { key: cleanKey, value: state.settings[cleanKey] });
  return { ok: true, key: cleanKey, value: state.settings[cleanKey], settings: getSettings() };
}

function getPublicSnapshot() {
  return {
    stats: getStatsSummary(),
    leaderboard: getLeaderboard(),
    questions: getQuestions(),
    poll: getPoll(),
    theme: getThemeName(),
    motd: state.settings.motd,
    broadcast: getActiveBroadcast(),
  };
}

function applaudTeam(rawTeam, source = 'terminal') {
  const team = sanitizeActor(rawTeam, source);
  let entry = state.leaderboard.find((p) => p.name.toLowerCase() === team.toLowerCase());
  const isNew = !entry;
  if (!entry) {
    entry = { name: team, score: 15, correctAnswers: 0, attempts: 0, source };
    state.leaderboard.push(entry);
  } else {
    entry.score += 15;
    entry.source = source;
  }

  state.leaderboard.sort((a, b) => b.score - a.score || b.correctAnswers - a.correctAnswers);

  state.activityLog.unshift({
    time: formatNowHHMM(),
    actor: team,
    action: isNew ? 'Équipe inscrite (+15 pts)' : 'Boost communauté (+15 pts)',
    source,
  });
  state.activityLog = state.activityLog.slice(0, 8);

  persistState();
  emitUpdate('classement', { team, score: entry.score, isNew, source });
  return { ok: true, entry, isNew };
}

function getStatsSummary() {
  const totalVotes = state.questions.reduce(
    (sum, q) => sum + Object.values(q.votes).reduce((a, b) => a + b, 0),
    0
  );
  const totalCorrectVotes = state.questions.reduce((sum, q) => sum + (q.votes[q.correct] || 0), 0);
  const accuracy = totalVotes > 0 ? Math.round((totalCorrectVotes / totalVotes) * 100) : 0;

  return {
    totalVotes,
    totalCorrectVotes,
    accuracy,
    questionCount: state.questions.length,
    teamCount: state.leaderboard.length,
    poll: getPoll(),
    theme: getThemeName(),
    motd: state.settings.motd,
    metrics: { ...state.metrics },
    questions: state.questions.map((q) => {
      const qTotal = Object.values(q.votes).reduce((a, b) => a + b, 0);
      const qCorrect = q.votes[q.correct] || 0;
      return {
        id: q.id,
        category: q.category,
        total: qTotal,
        correctVotes: qCorrect,
        rate: qTotal > 0 ? Math.round((qCorrect / qTotal) * 100) : 0,
        votes: { ...q.votes },
        correct: q.correct,
      };
    }),
    recentActivity: [...state.activityLog],
  };
}

function getLeaderboard() {
  return [...state.leaderboard];
}

function resetState() {
  state = cloneDefaultState();
  persistState();
  emitUpdate('reset', {});
  return state;
}

module.exports = {
  events,
  recordVisit,
  getQuestions,
  getQuestionById,
  submitQuizAnswer,
  submitPollVote,
  getPoll,
  applaudTeam,
  getStatsSummary,
  getLeaderboard,
  getThemeName,
  setTheme,
  getActiveBroadcast,
  setBroadcast,
  getSettings,
  setSetting,
  getPublicSnapshot,
  resetState,
};
