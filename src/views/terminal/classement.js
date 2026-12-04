const { ANSI, colorize, box, table, footerNav } = require('../../utils/ansi');

function renderClassement(leaderboard, flashMessage = '') {
  const headerLines = [
    colorize('CLASSEMENT OFFICIEL — HUB NIORT TECH', ANSI.bold + ANSI.brightYellow),
    colorize('Chaque bonne réponse au quiz rapporte +100 pts (participation +20 pts).', ANSI.white),
  ];
  if (flashMessage) {
    headerLines.push('');
    headerLines.push(colorize(`★ ${flashMessage}`, ANSI.bold + ANSI.brightGreen));
  }

  const header = box(headerLines, { title: 'PODIUM (/classement)', borderColor: ANSI.yellow });

  const ranks = ['★ #1', '★ #2', '★ #3'];
  const rows = leaderboard.slice(0, 12).map((entry, idx) => {
    const rank = idx < 3 ? ranks[idx] : `  #${idx + 1}`;
    const canal = entry.source === 'terminal' ? 'CLI' : 'WEB';
    return [
      rank,
      entry.name.slice(0, 20),
      `${entry.score} pts`,
      `${entry.correctAnswers}/${entry.attempts}`,
      canal,
    ];
  });

  const boardTable = table(
    [
      { header: 'RANG', width: 7, color: ANSI.bold + ANSI.brightYellow },
      { header: 'ÉQUIPE / PSEUDO', width: 20, color: ANSI.bold + ANSI.brightCyan },
      { header: 'SCORE', width: 10, align: 'right', color: ANSI.brightGreen },
      { header: 'QUIZ', width: 7, align: 'right', color: ANSI.white },
      { header: 'CANAL', width: 5, color: ANSI.brightMagenta },
    ],
    rows
  );

  const actionBox = box(
    [
      colorize('Inscrire ou encourager une équipe (+15 pts) via curl :', ANSI.brightCyan),
      colorize('curl -sL --max-time 10 -d "equipe=TeamNiort" <URL>/classement', ANSI.brightGreen),
    ],
    { title: 'INTERACTION RAPIDE', borderColor: ANSI.brightBlack }
  );

  return [header, '', boardTable, '', actionBox, '', footerNav('/classement'), ''].join('\n');
}

module.exports = { renderClassement };
