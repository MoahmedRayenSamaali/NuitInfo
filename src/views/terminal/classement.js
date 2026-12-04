const {
  ANSI,
  colorize,
  roleColor,
  box,
  table,
  navBar,
} = require('../../ui');

function renderClassement(leaderboard, flashMessage = '', baseUrl = 'https://votre-site', { themeName = 'cyber', useTruecolor = true } = {}) {
  const border = roleColor(themeName, 'border', useTruecolor);
  const primary = roleColor(themeName, 'primary', useTruecolor);
  const secondary = roleColor(themeName, 'secondary', useTruecolor);
  const accent = roleColor(themeName, 'accent', useTruecolor);
  const success = roleColor(themeName, 'success', useTruecolor);

  const headerLines = [
    colorize('CLASSEMENT OFFICIEL — HUB NIORT TECH', ANSI.bold + accent),
    colorize('Quiz : +100 pts / bonne réponse (+20 pts bonus) • Boost : +15 pts.', ANSI.white),
  ];
  if (flashMessage) {
    headerLines.push('');
    headerLines.push(colorize(`✓ ${flashMessage}`, ANSI.bold + success));
  }

  const header = box(headerLines, {
    title: 'PODIUM (/classement)',
    borderColor: border,
    titleColor: ANSI.bold + accent,
  });

  const ranks = ['★ #1', '★ #2', '★ #3'];
  const rows = leaderboard.slice(0, 12).map((entry, idx) => {
    const rank = idx < 3 ? ranks[idx] : `  #${idx + 1}`;
    const canal =
      entry.source === 'terminal'
        ? colorize('[CLI]', ANSI.bold + success)
        : colorize('[WEB]', ANSI.bold + secondary);
    const rateText =
      entry.attempts > 0
        ? `${entry.correctAnswers}/${entry.attempts} (${Math.round((entry.correctAnswers / entry.attempts) * 100)}%)`
        : '0/0 ( — )';
    return [
      rank,
      entry.name,
      `${entry.score} pts`,
      rateText,
      canal,
    ];
  });

  const boardTable = table(
    [
      { header: 'RANG', width: 7, color: ANSI.bold + accent },
      { header: 'ÉQUIPE / PSEUDO', width: 24, color: ANSI.bold + primary },
      { header: 'SCORE', width: 12, align: 'right', color: success },
      { header: 'QUIZ', width: 14, align: 'right', color: ANSI.white },
      { header: 'CANAL', width: 7 },
    ],
    rows,
    { borderColor: ANSI.brightBlack, headerColor: ANSI.bold + accent }
  );

  const actionBox = box(
    [
      colorize('Inscrire ou encourager une équipe (+15 pts) via curl :', primary),
      colorize(`curl -sL -d "equipe=TeamNiort" ${baseUrl}/classement`, success),
    ],
    { title: 'INTERACTION RAPIDE', borderColor: ANSI.brightBlack }
  );

  return [
    header,
    '',
    boardTable,
    '',
    actionBox,
    '',
    navBar('/classement', '/poll', `curl -sL -d "equipe=TeamNiort" ${baseUrl}/classement`),
    '',
  ].join('\n');
}

module.exports = { renderClassement };
