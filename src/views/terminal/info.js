const { ANSI, colorize, box, wrapText, footerNav } = require('../../utils/ansi');

function renderInfo(baseUrl = 'https://votre-site') {
  const aboutLines = wrapText(
    "Niort Terminal 2026 relève le défi « Donnez un terminal à votre application » du Hub Niort Tech pour la Nuit de l'Info 2026. Un même serveur Node.js + Express détecte automatiquement si le client est un navigateur web ou un outil CLI (curl, wget, HTTPie) via les en-têtes Accept et User-Agent.",
    74
  ).map((l) => colorize(l, ANSI.white));

  const aboutBox = box(
    [
      colorize('Défi : Donnez un terminal à votre application (Hub Niort Tech)', ANSI.bold + ANSI.brightCyan),
      '',
      ...aboutLines,
    ],
    { title: 'À PROPOS (/info)', borderColor: ANSI.cyan }
  );

  const techBox = box(
    [
      `${colorize('• Détection client :', ANSI.brightYellow)} User-Agent (curl/CLI) + absence de text/html`,
      `${colorize('• Encodage & MIME  :', ANSI.brightYellow)} Content-Type: text/plain; charset=utf-8`,
      `${colorize('• Largeur stricte  :', ANSI.brightYellow)} ≤ 80 colonnes visibles, UTF-8 + couleurs ANSI`,
      `${colorize('• État partagé     :', ANSI.brightYellow)} Store synchronisé (Web HTML <-> Terminal curl)`,
    ],
    { title: 'ARCHITECTURE TECHNIQUE', borderColor: ANSI.magenta }
  );

  const cheatBox = box(
    [
      colorize('Commandes de test Jury :', ANSI.bold + ANSI.brightGreen),
      `1. Accueil : ${colorize(`curl -sL --max-time 10 ${baseUrl}/`, ANSI.brightWhite)}`,
      `2. Quiz    : ${colorize(`curl -sL --max-time 10 ${baseUrl}/quiz`, ANSI.brightWhite)}`,
      `3. Stats   : ${colorize(`curl -sL --max-time 10 ${baseUrl}/stats`, ANSI.brightWhite)}`,
      `4. Podium  : ${colorize(`curl -sL --max-time 10 ${baseUrl}/classement`, ANSI.brightWhite)}`,
      `5. Voter   : ${colorize(`curl -sL -d "reponse=b" ${baseUrl}/quiz/2`, ANSI.brightWhite)}`,
      `6. Intro   : ${colorize(`curl -sL --max-time 10 ${baseUrl}/intro`, ANSI.brightWhite)}`,
    ],
    { title: 'MÉMO CURL', borderColor: ANSI.green }
  );

  return [aboutBox, '', techBox, '', cheatBox, '', footerNav('/info'), ''].join('\n');
}

module.exports = { renderInfo };
