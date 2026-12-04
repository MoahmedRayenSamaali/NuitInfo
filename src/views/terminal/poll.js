const {
  ANSI,
  colorize,
  roleColor,
  box,
  bar,
  spread,
  wrapText,
  navBar,
} = require('../../ui');

function renderPoll(poll, baseUrl = 'https://votre-site', { feedback = null, themeName = 'cyber', useTruecolor = true } = {}) {
  const border = roleColor(themeName, 'border', useTruecolor);
  const primary = roleColor(themeName, 'primary', useTruecolor);
  const accent = roleColor(themeName, 'accent', useTruecolor);
  const success = roleColor(themeName, 'success', useTruecolor);
  const danger = roleColor(themeName, 'danger', useTruecolor);

  const lines = [];

  if (feedback) {
    if (!feedback.ok) {
      lines.push(
        box(
          [
            colorize(`✗ ${feedback.error}`, ANSI.bold + danger),
            `${colorize('Exemple :', accent)} ${colorize(`curl -sL -d "vote=yes" ${baseUrl}/poll`, ANSI.brightWhite)}`,
          ],
          { title: 'SONDAGE — ERREUR', borderColor: danger, titleColor: ANSI.bold + danger }
        ),
        ''
      );
    } else {
      const label = feedback.vote === 'yes' ? 'OUI (Pour)' : 'NON (Contre)';
      lines.push(
        box(
          [
            spread(
              colorize(`✓ Vote enregistré pour ${feedback.actor} : ${label}`, ANSI.bold + success),
              colorize(`[ TOTAL: ${poll.total} ]`, ANSI.bold + accent)
            ),
            colorize('Synchronisé en direct avec le navigateur via SSE.', ANSI.dim),
          ],
          { title: 'SONDAGE — MERCI !', borderColor: success, titleColor: ANSI.bold + success }
        ),
        ''
      );
    }
  }

  const qLines = wrapText(poll.question, 74).map((l) => colorize(l, ANSI.bold + ANSI.brightWhite));
  const yesRatio = poll.total > 0 ? poll.yes / poll.total : 0;
  const noRatio = poll.total > 0 ? poll.no / poll.total : 0;

  const pollBox = box(
    [
      ...qLines,
      '',
      `  ${colorize('OUI', ANSI.bold + success)}  ${bar(yesRatio, 38, success)}  ${String(poll.yesPct).padStart(3, ' ')}% (${poll.yes} votes)`,
      `  ${colorize('NON', ANSI.bold + danger)}  ${bar(noRatio, 38, danger)}  ${String(poll.noPct).padStart(3, ' ')}% (${poll.no} votes)`,
      '',
      spread(
        `${colorize('Total participations :', primary)} ${colorize(String(poll.total), ANSI.bold + ANSI.brightWhite)}`,
        colorize('Web + CLI synchronisés', ANSI.dim)
      ),
    ],
    {
      title: 'SONDAGE SOBRIÉTÉ (/poll)',
      borderColor: border,
      titleColor: ANSI.bold + accent,
    }
  );

  const actionBox = box(
    [
      `${colorize('Voter OUI :', ANSI.bold + success)} ${colorize(`curl -sL -d "vote=yes&pseudo=Jury" ${baseUrl}/poll`, ANSI.brightWhite)}`,
      `${colorize('Voter NON :', ANSI.bold + danger)} ${colorize(`curl -sL -d "vote=no&pseudo=Jury" ${baseUrl}/poll`, ANSI.brightWhite)}`,
    ],
    { title: 'PARTICIPER EN TERMINAL', borderColor: ANSI.brightBlack }
  );

  lines.push(
    pollBox,
    '',
    actionBox,
    '',
    navBar('/poll', '/stats', `curl -sL -d "vote=yes" ${baseUrl}/poll`),
    ''
  );

  return lines.join('\n');
}

module.exports = { renderPoll };
