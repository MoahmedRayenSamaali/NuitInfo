const {
  ANSI,
  colorize,
  padLeft,
  spread,
  truncateVisible,
  roleColor,
  box,
  table,
  bar,
  sparkline,
  navBar,
} = require('../../ui');

function renderStats(stats, baseUrl = 'https://votre-site', { useTruecolor = true } = {}) {
  const themeName = stats.theme || 'cyber';
  const border = roleColor(themeName, 'border', useTruecolor);
  const primary = roleColor(themeName, 'primary', useTruecolor);
  const secondary = roleColor(themeName, 'secondary', useTruecolor);
  const accent = roleColor(themeName, 'accent', useTruecolor);
  const success = roleColor(themeName, 'success', useTruecolor);

  const accuracyBar = bar(stats.accuracy / 100, 10, success);
  const rates = stats.questions.map((q) => q.rate);
  const votesSpark = sparkline(stats.questions.map((q) => q.total), accent);
  const ratesSpark = sparkline(rates, success);

  const summaryBox = box(
    [
      spread(
        `${colorize('Réponses quiz :', primary)} ${colorize(String(stats.totalVotes), ANSI.bold + ANSI.brightWhite)}`,
        `${colorize('Réussite globale  :', primary)} ${accuracyBar} ${colorize(`${stats.accuracy}%`, ANSI.bold + success)}`
      ),
      spread(
        `${colorize('Requêtes CLI  :', success)} ${colorize(String(stats.metrics.terminalRequests), ANSI.bold + ANSI.brightWhite)}`,
        `${colorize('Requêtes Web      :', secondary)} ${colorize(String(stats.metrics.webRequests), ANSI.bold + ANSI.brightWhite)}`
      ),
      spread(
        `${colorize('Tendance votes:', accent)} ${votesSpark}  ${colorize('Réussite:', primary)} ${ratesSpark}`,
        `${colorize('Sondage OUI/NON   :', primary)} ${colorize(`${stats.poll.yes}/${stats.poll.no}`, ANSI.bold + ANSI.brightWhite)}`
      ),
    ],
    {
      title: 'STATISTIQUES PARTAGÉES (/stats)',
      borderColor: border,
      titleColor: ANSI.bold + accent,
    }
  );

  const qRows = stats.questions.map((q) => {
    const qBar = bar(q.rate / 100, 25, q.rate >= 60 ? success : accent);
    return [
      `#${q.id}`,
      q.category,
      `${q.total}`,
      `${qBar} ${padLeft(`${q.rate}%`, 4)}`,
    ];
  });

  const qTable = table(
    [
      { header: 'Q', width: 3, color: ANSI.bold + primary },
      { header: 'CATÉGORIE', width: 25, color: ANSI.white },
      { header: 'VOTES', width: 7, align: 'right', color: accent },
      { header: 'RÉUSSITE', width: 32 },
    ],
    qRows,
    { borderColor: ANSI.brightBlack, headerColor: ANSI.bold + accent }
  );

  const activityLines = stats.recentActivity.slice(0, 6).map((item) => {
    const tag =
      item.source === 'terminal'
        ? colorize('[CLI]', ANSI.bold + success)
        : colorize('[WEB]', ANSI.bold + secondary);
    const actor = colorize(truncateVisible(item.actor, 16).padEnd(16, ' '), primary);
    return `${colorize(item.time, ANSI.dim)} ${tag} ${actor} ${truncateVisible(item.action, 46)}`;
  });

  const activityBox = box(
    activityLines.length ? activityLines : [colorize('Aucune activité récente.', ANSI.dim)],
    { title: 'JOURNAL TEMPS RÉEL (WEB + TERMINAL)', borderColor: ANSI.brightBlack }
  );

  return [
    summaryBox,
    '',
    qTable,
    '',
    activityBox,
    '',
    navBar('/stats', '/classement', `curl -sL --max-time 10 ${baseUrl}/classement`),
    '',
  ].join('\n');
}

module.exports = { renderStats };
