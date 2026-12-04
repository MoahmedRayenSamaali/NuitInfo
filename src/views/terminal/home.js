const {
  ANSI,
  getTheme,
  colorize,
  gradient,
  roleColor,
  box,
  padRight,
  center,
  spread,
  navBar,
} = require('../../ui');

function renderHome(stats, baseUrl = 'https://votre-site', { useTruecolor = true } = {}) {
  const themeName = stats.theme || 'cyber';
  const theme = getTheme(themeName);
  const border = roleColor(themeName, 'border', useTruecolor);
  const primary = roleColor(themeName, 'primary', useTruecolor);
  const secondary = roleColor(themeName, 'secondary', useTruecolor);
  const accent = roleColor(themeName, 'accent', useTruecolor);
  const success = roleColor(themeName, 'success', useTruecolor);

  const logoLines = [
    ' _   _ ___ ___  ___ _____   _____ ___ ___ __  __ ___ _  _   _   _    ',
    '| \\ | |_ _/ _ \\| _ \\_   _| |_   _| __| _ \\  \\/  |_ _| \\| | /_\\ | |   ',
    '|  \\| || | (_) |   / | |     | | | _||   / |\\/| || || .` |/ _ \\| |__ ',
    '|_| \\_|___\\___/|_|_\\ |_|     |_| |___|_|_\\_|  |_|___|_|\\_/_/ \\_\\____|',
  ].map((line) => gradient(center(line, 76), theme.logoFrom, theme.logoTo, { bold: true, useTruecolor }));

  const subtitle = center(
    `${colorize('◆', ANSI.bold + accent)}  ${gradient("NUIT DE L'INFO 2026  •  HUB NIORT TECH  •  WEB & CLI", theme.titleFrom, theme.titleTo, { bold: true, useTruecolor })}  ${colorize('◆', ANSI.bold + accent)}`,
    76
  );

  const bannerBox = box([...logoLines, '', subtitle], { borderColor: border });

  // Strict 3-line description + 1-line sobriety link
  const descriptionBox = box(
    [
      colorize('Plateforme interactive Web & CLI conçue pour le Hub Niort Tech (Nuit 2026).', ANSI.brightWhite),
      colorize('Participez au quiz et au sondage, suivez les stats live et grimpez au', ANSI.white),
      colorize('classement partagé en temps réel entre navigateur et terminal curl.', ANSI.white),
    ],
    {
      title: 'NIORT TERMINAL 2026',
      borderColor: primary,
      titleColor: ANSI.bold + accent,
    }
  );

  const cmdRows = [
    [`curl -sL ${baseUrl}/quiz`, 'Quiz (5 défis)'],
    [`curl -sL ${baseUrl}/quiz/2`, 'Lire question #2'],
    [`curl -sL -d "answer=b" ${baseUrl}/quiz/2`, 'Répondre (+100 pts)'],
    [`curl -sL ${baseUrl}/poll`, 'Sondage sobriété'],
    [`curl -sL -d "vote=yes" ${baseUrl}/poll`, 'Voter au sondage'],
    [`curl -sL ${baseUrl}/stats`, 'Stats & sparkline'],
    [`curl -sL ${baseUrl}/classement`, 'Podium des équipes'],
    [`curl -sL -d "equipe=Nom" ${baseUrl}/classement`, 'Inscrire équipe'],
    [`curl -sL ${baseUrl}/about`, 'Sujet & sobriété'],
    [`curl -sL "${baseUrl}/?anim=1"`, 'Intro animée (<6s)'],
    [`curl -sL ${baseUrl}/help`, 'Aide & Easter eggs'],
  ].map(([cmd, desc]) =>
    spread(colorize(cmd, ANSI.brightWhite), colorize(`• ${desc}`, secondary))
  );

  const commandsBox = box(cmdRows, {
    title: 'COMMANDES PRÊTES À COPIER (CURL)',
    borderColor: border,
    titleColor: ANSI.bold + primary,
  });

  const leftMetrics =
    `${colorize('Votes :', primary)} ${colorize(String(stats.totalVotes), ANSI.bold + ANSI.brightWhite)}  ${colorize('│', ANSI.brightBlack)}  ` +
    `${colorize('Réussite :', primary)} ${colorize(`${stats.accuracy}%`, ANSI.bold + success)}  ${colorize('│', ANSI.brightBlack)}  ` +
    `${colorize('Équipes :', primary)} ${colorize(String(stats.teamCount), ANSI.bold + accent)}`;
  const rightMetrics =
    `${colorize('CLI :', success)} ${colorize(String(stats.metrics.terminalRequests), ANSI.bold + ANSI.brightWhite)}  ` +
    `${colorize('Web :', secondary)} ${colorize(String(stats.metrics.webRequests), ANSI.bold + ANSI.brightWhite)}`;

  const statusBox = box(
    [
      spread(leftMetrics, rightMetrics),
      `${colorize('Sobriété :', ANSI.bold + success)} ${colorize('~5 Ko en terminal vs plusieurs Mo web, accessible sans JS ni GPU.', ANSI.white)}`,
    ],
    {
      title: `ÉTAT PARTAGÉ EN DIRECT (THÈME: ${themeName.toUpperCase()})`,
      borderColor: ANSI.brightBlack,
      titleColor: ANSI.bold + primary,
    }
  );

  const subjectFooter = spread(
    `${colorize('Sujet :', ANSI.dim)} ${colorize('https://www.nuitdelinfo.com', ANSI.underline + primary)}`,
    `${colorize('Équipe :', ANSI.dim)} ${colorize('Team NiortTech (Hub Niort Tech)', ANSI.bold + accent)}`,
    80
  );

  return [
    bannerBox,
    '',
    descriptionBox,
    '',
    commandsBox,
    '',
    statusBox,
    '',
    subjectFooter,
    navBar('/', '/quiz', `curl -sL --max-time 10 ${baseUrl}/quiz/2`),
    '',
  ].join('\n');
}

module.exports = { renderHome };
