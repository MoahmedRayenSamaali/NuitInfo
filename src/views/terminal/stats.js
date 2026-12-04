const {
  ANSI,
  colorize,
  padRight,
  box,
  table,
  progressBar,
  footerNav,
} = require('../../utils/ansi');

function renderStats(stats) {
  const summaryBox = box(
    [
      `${colorize('Total réponses quiz :', ANSI.brightCyan)} ${padRight(colorize(String(stats.totalVotes), ANSI.bold + ANSI.brightWhite), 10)} ` +
        `${colorize('Taux de réussite :', ANSI.brightCyan)} ${colorize(stats.accuracy + '%', ANSI.bold + ANSI.brightGreen)}`,
      `${colorize('Requêtes Terminal   :', ANSI.brightYellow)} ${padRight(colorize(String(stats.metrics.terminalRequests), ANSI.bold + ANSI.brightWhite), 10)} ` +
        `${colorize('Requêtes Web     :', ANSI.brightMagenta)} ${colorize(String(stats.metrics.webRequests), ANSI.bold + ANSI.brightWhite)}`,
    ],
    { title: 'STATISTIQUES PARTAGÉES (/stats)', borderColor: ANSI.cyan }
  );

  const qRows = stats.questions.map((q) => {
    const bar = progressBar(q.rate / 100, 14, q.rate >= 60 ? ANSI.brightGreen : ANSI.brightYellow);
    return [
      `#${q.id}`,
      q.category.slice(0, 20),
      `${q.total}`,
      `${bar} ${String(q.rate).padStart(3, ' ')}%`,
    ];
  });

  const qTable = table(
    [
      { header: 'Q', width: 3, color: ANSI.bold + ANSI.brightCyan },
      { header: 'CATÉGORIE', width: 20, color: ANSI.white },
      { header: 'VOTES', width: 6, align: 'right', color: ANSI.brightYellow },
      { header: 'RÉUSSITE', width: 21 },
    ],
    qRows
  );

  const activityLines = stats.recentActivity.slice(0, 6).map((item) => {
    const tag =
      item.source === 'terminal'
        ? colorize('[CLI]', ANSI.bold + ANSI.brightGreen)
        : colorize('[WEB]', ANSI.bold + ANSI.brightMagenta);
    const actor = colorize(item.actor.slice(0, 16).padEnd(16, ' '), ANSI.brightCyan);
    return `${colorize(item.time, ANSI.dim)} ${tag} ${actor} ${item.action.slice(0, 38)}`;
  });

  const activityBox = box(
    activityLines.length ? activityLines : [colorize('Aucune activité récente.', ANSI.dim)],
    { title: 'JOURNAL TEMPS RÉEL (WEB + TERMINAL)', borderColor: ANSI.brightBlack }
  );

  return [summaryBox, '', qTable, '', activityBox, '', footerNav('/stats'), ''].join('\n');
}

module.exports = { renderStats };
