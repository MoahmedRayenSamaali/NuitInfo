const { ANSI, colorize, box, progressBar, footerNav } = require('../../utils/ansi');

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Streams a short (< 1.5s) ANSI animation over HTTP chunked encoding,
 * strictly under 80 columns and well below curl's --max-time 10 limit.
 */
async function streamIntroAnimation(res, stats) {
  res.status(200);
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');

  const steps = [
    { pct: 0.2, label: 'Initialisation du noyau NiortTech...' },
    { pct: 0.45, label: 'Négociation HTTP text/plain; charset=utf-8...' },
    { pct: 0.7, label: 'Synchronisation de l\'état partagé Web/CLI...' },
    { pct: 1.0, label: 'Terminal prêt (80 colonnes calibrées) !' },
  ];

  res.write(colorize('⚡ DÉMARRAGE DE NIORT TERMINAL 2026\n\n', ANSI.bold + ANSI.brightCyan));

  for (const step of steps) {
    const bar = progressBar(step.pct, 24, step.pct === 1 ? ANSI.brightGreen : ANSI.cyan);
    const pctText = `${Math.round(step.pct * 100)}%`.padStart(4, ' ');
    const line = `  ${bar} ${colorize(pctText, ANSI.bold + ANSI.brightYellow)}  ${colorize(step.label, ANSI.white)}\n`;
    res.write(line);
    await sleep(220);
  }

  const summary = box(
    [
      colorize('Système opérationnel — Bienvenue au Hub Niort Tech !', ANSI.bold + ANSI.brightGreen),
      `${colorize('Votes actifs :', ANSI.cyan)} ${stats.totalVotes}  |  ${colorize('Équipes :', ANSI.cyan)} ${stats.teamCount}  |  ${colorize('Réussite :', ANSI.cyan)} ${stats.accuracy}%`,
      `Lancez : ${colorize('curl -sL --max-time 10 <URL>/quiz/2', ANSI.brightYellow)}`,
    ],
    { title: 'STATUT SYSTÈME', borderColor: ANSI.green }
  );

  res.write(`\n${summary}\n\n${footerNav('/intro')}\n`);
  res.end();
}

module.exports = { streamIntroAnimation };
