const {
  ANSI,
  getTheme,
  colorize,
  gradient,
  roleColor,
  box,
  center,
  spread,
  padRight,
  bar,
  navBar,
  broadcastBanner,
} = require('../../ui');
const { renderHome } = require('./home');

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function writeChunk(res, text) {
  res.write(text);
  if (typeof res.flush === 'function') {
    res.flush();
  }
}

/**
 * Streams a short (~1.1s) line-based ANSI boot sequence on /intro,
 * where every newline-terminated line stays strictly <= 80 columns.
 */
async function streamIntroAnimation(res, stats, baseUrl = 'https://votre-site', { useTruecolor = true } = {}) {
  const themeName = stats.theme || 'cyber';
  const primary = roleColor(themeName, 'primary', useTruecolor);
  const accent = roleColor(themeName, 'accent', useTruecolor);
  const success = roleColor(themeName, 'success', useTruecolor);

  res.status(200);
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');

  const steps = [
    { tag: '[1/4]', pct: 0.25, label: 'Initialisation du noyau NiortTech...' },
    { tag: '[2/4]', pct: 0.50, label: 'Négociation HTTP (text/plain; utf-8)...' },
    { tag: '[3/4]', pct: 0.75, label: "Synchronisation de l'état Web / CLI..." },
    { tag: '[4/4]', pct: 1.00, label: 'Terminal calibré (80 colonnes UTF-8) prêt' },
  ];

  const headerLine = center(colorize('◆  DÉMARRAGE DE NIORT TERMINAL 2026  ◆', ANSI.bold + primary));
  writeChunk(res, `${colorize('─'.repeat(80), primary)}\n${headerLine}\n${colorize('─'.repeat(80), primary)}\n\n`);
  await sleep(140);

  for (const step of steps) {
    const isDone = step.pct === 1;
    const stepBar = bar(step.pct, 16, isDone ? success : primary);
    const pctText = `${Math.round(step.pct * 100)}%`.padStart(4, ' ');
    const status = isDone ? colorize('OK', ANSI.bold + success) : colorize('..', ANSI.dim);
    const line = `  ${colorize(step.tag, ANSI.bold + accent)} ${stepBar} ${colorize(pctText, ANSI.bold + ANSI.brightWhite)}  ${padRight(step.label, 42)} ${status}\n`;
    writeChunk(res, line);
    await sleep(220);
  }

  const summary = box(
    [
      colorize('✓ Système opérationnel — Bienvenue au Hub Niort Tech !', ANSI.bold + success),
      spread(
        `${colorize('Votes :', primary)} ${colorize(String(stats.totalVotes), ANSI.bold + ANSI.brightWhite)}  │  ${colorize('Réussite :', primary)} ${colorize(`${stats.accuracy}%`, ANSI.bold + success)}`,
        `${colorize('Équipes :', accent)} ${colorize(String(stats.teamCount), ANSI.bold + ANSI.brightWhite)}`
      ),
      `${colorize('Démarrer :', success)} ${colorize(`curl -sL --max-time 10 ${baseUrl}/quiz/2`, ANSI.brightWhite)}`,
    ],
    { title: 'STATUT SYSTÈME', borderColor: success }
  );

  writeChunk(res, `\n${summary}\n\n${navBar('/intro', '/quiz', `curl -sL --max-time 10 ${baseUrl}/`)}\n`);
  res.end();
}

/**
 * Full demoscene chunked animation for /?anim=1 and /live (< 4.5s):
 * starfield burst -> typewriter -> spinner + loading bar -> static home screen.
 */
async function streamDemosceneLive(res, stats, baseUrl = 'https://votre-site', { useTruecolor = true, broadcast = null } = {}) {
  const themeName = stats.theme || 'cyber';
  const theme = getTheme(themeName);
  const primary = roleColor(themeName, 'primary', useTruecolor);
  const secondary = roleColor(themeName, 'secondary', useTruecolor);
  const accent = roleColor(themeName, 'accent', useTruecolor);
  const success = roleColor(themeName, 'success', useTruecolor);

  res.status(200);
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('X-Accel-Buffering', 'no');

  // 1. Starfield burst (4 frames, ~560ms)
  const stars = ['.', '*', '+', '◆', '•'];
  for (let f = 0; f < 4; f += 1) {
    let frame = '\x1b[2J\x1b[H';
    frame += `${colorize(center('◆  HUB NIORT TECH // DEMOSCENE BOOT  ◆', 80), ANSI.bold + primary)}\n\n`;
    for (let r = 0; r < 6; r += 1) {
      let row = '';
      for (let c = 0; c < 76; c += 1) {
        const hit = ((r * 31 + c * 17 + f * 23) % 29) === 0;
        row += hit ? stars[(r + c + f) % stars.length] : ' ';
      }
      frame += `  ${colorize(row, (r + f) % 2 === 0 ? primary : secondary)}\n`;
    }
    writeChunk(res, frame);
    await sleep(140);
  }

  // 2. Typewriter effect (~750ms)
  const slogan = '>> INITIALISATION : SOBRIÉTÉ NUMÉRIQUE & TERMINAL 80 COLONNES <<';
  writeChunk(res, '\n  ');
  for (let i = 0; i < slogan.length; i += 4) {
    writeChunk(res, colorize(slogan.slice(i, i + 4), ANSI.bold + accent));
    await sleep(45);
  }
  writeChunk(res, '\n\n');

  // 3. Spinner + progressive loading bar (8 frames, ~1120ms)
  const spin = ['|', '/', '-', '\\'];
  const phases = [
    'Chargement des thèmes 24-bit...',
    'Connexion au store partagé Web/CLI...',
    'Activation du flux temps réel SSE...',
    'Calibrage 80 colonnes UTF-8 terminé !',
  ];
  for (let step = 1; step <= 8; step += 1) {
    const ratio = step / 8;
    const pct = String(Math.round(ratio * 100)).padStart(3, ' ');
    const sp = colorize(spin[step % spin.length], ANSI.bold + accent);
    const prog = bar(ratio, 26, step === 8 ? success : primary);
    const msg = phases[Math.min(phases.length - 1, Math.floor((step - 1) / 2))];
    const line = `\r  ${sp} ${prog} ${colorize(`${pct}%`, ANSI.bold + ANSI.brightWhite)}  ${padRight(msg, 39)}\x1b[K`;
    writeChunk(res, line);
    await sleep(140);
  }

  await sleep(220);

  // 4. Final clear + stunning static Home frame
  const staticHome = renderHome(stats, baseUrl, { useTruecolor });
  let finalOut = '\x1b[2J\x1b[H';
  if (broadcast) {
    const banner = broadcastBanner(broadcast, { themeName, useTruecolor });
    if (banner) {
      finalOut += `${banner}\n\n`;
    }
  }
  finalOut += `${gradient('★ ANIMATION TERMINÉE — BIENVENUE DANS NIORT TERMINAL 2026 ★', theme.titleFrom, theme.titleTo, { bold: true, useTruecolor })}\n`;
  finalOut += staticHome;

  writeChunk(res, finalOut);
  res.end();
}

module.exports = {
  streamIntroAnimation,
  streamDemosceneLive,
};
