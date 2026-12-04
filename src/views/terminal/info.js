const {
  ANSI,
  colorize,
  roleColor,
  box,
  table,
  wrapText,
  spread,
  navBar,
} = require('../../ui');

function renderAbout(baseUrl = 'https://votre-site', { themeName = 'cyber', useTruecolor = true } = {}) {
  const border = roleColor(themeName, 'border', useTruecolor);
  const primary = roleColor(themeName, 'primary', useTruecolor);
  const accent = roleColor(themeName, 'accent', useTruecolor);
  const success = roleColor(themeName, 'success', useTruecolor);

  const aboutLines = wrapText(
    "Niort Terminal 2026 relève le défi « Donnez un terminal à votre application » du Hub Niort Tech pour la Nuit de l'Info 2026. Un même serveur Express détecte User-Agent et Accept pour servir un site web moderne aux navigateurs ou un terminal UTF-8 (≤ 80 colonnes) aux outils CLI.",
    74
  ).map((l) => colorize(l, ANSI.white));

  const whyLines = wrapText(
    "Pourquoi un terminal pour la sobriété numérique ? Une réponse texte pèse ~5 Ko (100x moins qu'une SPA), fonctionne sans JavaScript ni interface graphique, reste accessible aux lecteurs d'écran et scriptable via curl.",
    74
  ).map((l) => colorize(l, ANSI.brightWhite));

  const aboutBox = box(
    [
      colorize('Défi : Donnez un terminal à votre application (Hub Niort Tech)', ANSI.bold + primary),
      '',
      ...aboutLines,
      '',
      colorize('Lien avec le sujet national (Sobriété & Accessibilité) :', ANSI.bold + success),
      ...whyLines,
    ],
    { title: 'À PROPOS (/about)', borderColor: border, titleColor: ANSI.bold + accent }
  );

  const techBox = box(
    [
      `${colorize('• Détection client :', accent)} User-Agent (curl/CLI) + absence de text/html`,
      `${colorize('• Encodage & MIME  :', accent)} Content-Type: text/plain; charset=utf-8`,
      `${colorize('• Couleurs         :', accent)} Truecolor 24-bit avec fallback auto 256 couleurs`,
      `${colorize('• État partagé     :', accent)} JSON persistant + SSE temps réel (Web <-> CLI)`,
    ],
    { title: 'ARCHITECTURE TECHNIQUE', borderColor: ANSI.brightBlack }
  );

  const subjectFooter = spread(
    `${colorize('Sujet :', ANSI.dim)} ${colorize('https://www.nuitdelinfo.com', ANSI.underline + primary)}`,
    `${colorize('Équipe :', ANSI.dim)} ${colorize('Team NiortTech', ANSI.bold + accent)}`,
    80
  );

  return [
    aboutBox,
    '',
    techBox,
    '',
    subjectFooter,
    navBar('/about', '/help', `curl -sL --max-time 10 ${baseUrl}/help`),
    '',
  ].join('\n');
}

function renderHelp(baseUrl = 'https://votre-site', { themeName = 'cyber', useTruecolor = true } = {}) {
  const border = roleColor(themeName, 'border', useTruecolor);
  const primary = roleColor(themeName, 'primary', useTruecolor);
  const accent = roleColor(themeName, 'accent', useTruecolor);
  const success = roleColor(themeName, 'success', useTruecolor);

  const routesTable = table(
    [
      { header: 'ROUTE', width: 15, color: ANSI.bold + primary },
      { header: 'MÉTHODE', width: 7, color: accent },
      { header: 'EXEMPLE CURL', width: 48, color: ANSI.white },
    ],
    [
      ['/', 'GET', `curl -sL ${baseUrl}/`],
      ['/?anim=1', 'GET', `curl -sL "${baseUrl}/?anim=1"`],
      ['/quiz', 'GET', `curl -sL ${baseUrl}/quiz`],
      ['/quiz/:id', 'POST', `curl -sL -d "answer=b" ${baseUrl}/quiz/2`],
      ['/poll', 'POST', `curl -sL -d "vote=yes" ${baseUrl}/poll`],
      ['/stats', 'GET', `curl -sL ${baseUrl}/stats`],
      ['/classement', 'POST', `curl -sL -d "equipe=Niort" ${baseUrl}/classement`],
      ['/about', 'GET', `curl -sL ${baseUrl}/about`],
      ['/live', 'GET', `curl -sL ${baseUrl}/live`],
    ],
    { borderColor: ANSI.brightBlack, headerColor: ANSI.bold + accent }
  );

  const extrasBox = box(
    [
      `${colorize('Options :', ANSI.bold + success)} ?format=terminal|html  •  ?color=256|truecolor  •  ?anim=1`,
      `${colorize('Secrets :', ANSI.bold + accent)} /matrix  •  /coffee  •  /whoami  •  /42  •  /credits`,
    ],
    { title: 'AIDE & EASTER EGGS (/help)', borderColor: border, titleColor: ANSI.bold + primary }
  );

  return [
    extrasBox,
    '',
    routesTable,
    '',
    navBar('/help', '/', `curl -sL --max-time 10 ${baseUrl}/credits`),
    '',
  ].join('\n');
}

module.exports = {
  renderInfo: renderAbout,
  renderAbout,
  renderHelp,
};
