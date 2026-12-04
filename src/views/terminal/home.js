const { ANSI, colorize, box, table, footerNav, center } = require('../../utils/ansi');

function renderHome(stats, baseUrl = 'https://votre-site') {
  const banner = [
    colorize(' _   _ ___ ___  ____ _____   _____ _____ ____  __  __ ___ _   _    _    _     ', ANSI.bold + ANSI.brightCyan),
    colorize('| \\ | |_ _/ _ \\|  _ \\_   _| |_   _| ____|  _ \\|  \\/  |_ _| \\ | |  / \\  | |    ', ANSI.bold + ANSI.brightCyan),
    colorize('|  \\| || | | | | |_) || |     | | |  _| | |_) | |\\/| || ||  \\| | / _ \\ | |    ', ANSI.bold + ANSI.cyan),
    colorize('| |\\  || | |_| |  _ < | |     | | | |___|  _ <| |  | || || |\\  |/ ___ \\| |___ ', ANSI.bold + ANSI.blue),
    colorize('|_| \\_|___\\___/|_| \\_\\|_|     |_| |_____|_| \\_\\_|  |_|___|_| \\_/_/   \\_\\_____|', ANSI.bold + ANSI.brightBlue),
    center(colorize('★  NUIT DE L\'INFO 2026 — HUB NIORT TECH  ★', ANSI.bold + ANSI.brightYellow)),
  ].join('\n');

  // Strict 3-line description as required by Accueil criteria
  const descriptionBox = box(
    [
      colorize('Application interactive dédiée à la Nuit de l\'Info 2026 (Hub Niort Tech).', ANSI.brightWhite),
      colorize('Explorez le quiz technique, les stats en direct et le classement partagé', ANSI.white),
      colorize('entre navigateur web et terminal CLI via négociation HTTP transparente.', ANSI.white),
    ],
    { title: 'NIORT TERMINAL 2026', borderColor: ANSI.cyan }
  );

  const routesTable = table(
    [
      { header: 'ROUTE', width: 15, color: ANSI.bold + ANSI.brightGreen },
      { header: 'MÉTHODE', width: 8, color: ANSI.brightYellow },
      { header: 'DESCRIPTION', width: 47, color: ANSI.white },
    ],
    [
      ['/quiz', 'GET', 'Liste des 5 défis du quiz & scores en cours'],
      ['/quiz/:id', 'GET', 'Afficher la question #id (ex: /quiz/2)'],
      ['/quiz/:id', 'POST', 'Voter (-d "reponse=b&pseudo=Jury")'],
      ['/stats', 'GET', 'Statistiques live partagées (Web + Terminal)'],
      ['/classement', 'GET', 'Podium des équipes & activité récente'],
      ['/classement', 'POST', 'Inscrire/booster équipe (-d "equipe=Nom")'],
      ['/info', 'GET', 'Architecture, défi Niort Tech & mémo curl'],
      ['/intro', 'GET', 'Courte séquence animée ANSI (< 2 secondes)'],
    ]
  );

  const quickStats = box(
    [
      `${colorize('Réponses enregistrées:', ANSI.brightCyan)} ${colorize(String(stats.totalVotes), ANSI.bold + ANSI.brightWhite)}   ` +
        `${colorize('Réussite globale:', ANSI.brightCyan)} ${colorize(stats.accuracy + '%', ANSI.bold + ANSI.brightGreen)}   ` +
        `${colorize('Équipes:', ANSI.brightCyan)} ${colorize(String(stats.teamCount), ANSI.bold + ANSI.brightYellow)}`,
      `${colorize('POST :', ANSI.dim)} ${colorize(`curl -sL --max-time 10 -d "reponse=b" ${baseUrl}/quiz/2`, ANSI.brightGreen)}`,
    ],
    { title: 'ÉTAT PARTAGÉ EN DIRECT', borderColor: ANSI.brightBlack }
  );

  return [banner, '', descriptionBox, '', routesTable, '', quickStats, '', footerNav('/'), ''].join('\n');
}

module.exports = { renderHome };
