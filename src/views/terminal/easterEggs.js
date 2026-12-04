const {
  ANSI,
  getTheme,
  colorize,
  gradient,
  roleColor,
  box,
  center,
  spread,
  navBar,
} = require('../../ui');

function renderMatrix({ themeName = 'cyber', useTruecolor = true } = {}) {
  const success = roleColor(themeName, 'success', useTruecolor);
  const cols = [
    '01001110 01101001 01101111 01110010 01110100  /* WAKE UP, NEO... */',
    '10110001 00101101 11010010 01001100 10110101  /* THE MATRIX HAS YOU */',
    '01110100 01100101 01110010 01101101 01101001  /* FOLLOW THE WHITE CURL */',
    '11001010 01110110 01101001 01110100 01100101  /* KNOCK, KNOCK, JURY */',
  ].map((l) => colorize(center(l, 76), success));

  const artBox = box(
    [
      colorize(center('◆  SYSTEM OVERRIDE — /matrix  ◆', 76), ANSI.bold + ANSI.brightGreen),
      '',
      ...cols,
      '',
      colorize(center('« Il n’y a pas de navigateur... seulement du text/plain UTF-8. »', 76), ANSI.dim),
    ],
    { title: 'EASTER EGG // MATRIX', borderColor: ANSI.green, titleColor: ANSI.bold + ANSI.brightGreen }
  );

  return [artBox, '', navBar('/matrix', '/coffee', 'curl -sL --max-time 10 <URL>/credits'), ''].join('\n');
}

function renderCoffee({ themeName = 'cyber', useTruecolor = true } = {}) {
  const accent = roleColor(themeName, 'accent', useTruecolor);
  const border = roleColor(themeName, 'border', useTruecolor);

  const cup = [
    '        (  )   (   )  )       ',
    '         ) (   )  (  (        ',
    '         ( )  (    ) )        ',
    '         _____________        ',
    '        <_____________> ___   ',
    '        |             |/ _ \\  ',
    '        |  HTTP 418   | | | | ',
    '        |  NIORT 2026 | |_| | ',
    '        |_____________|\\___/  ',
    '        \\_____________/       ',
  ].map((l) => colorize(center(l, 76), ANSI.bold + accent));

  const coffeeBox = box(
    [
      ...cup,
      '',
      colorize(center('418 I\'m a teapot — Carburant officiel de la Nuit de l\'Info.', 76), ANSI.brightWhite),
    ],
    { title: 'EASTER EGG // HTTP 418 COFFEE', borderColor: border, titleColor: ANSI.bold + accent }
  );

  return [coffeeBox, '', navBar('/coffee', '/whoami'), ''].join('\n');
}

function renderWhoami(req, { themeName = 'cyber', useTruecolor = true } = {}) {
  const primary = roleColor(themeName, 'primary', useTruecolor);
  const success = roleColor(themeName, 'success', useTruecolor);
  const ua = req.get('user-agent') || '(aucun)';
  const accept = req.get('accept') || '(aucun)';
  const ip = req.ip || '127.0.0.1';

  const whoBox = box(
    [
      spread(colorize('Identité détectée :', primary), colorize('CLIENT TERMINAL (CLI)', ANSI.bold + success)),
      spread(colorize('User-Agent        :', primary), colorize(ua.slice(0, 50), ANSI.brightWhite)),
      spread(colorize('Accept            :', primary), colorize(accept.slice(0, 50), ANSI.white)),
      spread(colorize('Couleurs          :', primary), colorize(useTruecolor ? '24-bit Truecolor' : '256-color fallback', ANSI.brightYellow)),
      spread(colorize('Adresse IP        :', primary), colorize(ip, ANSI.dim)),
    ],
    { title: 'EASTER EGG // WHOAMI', borderColor: primary }
  );

  return [whoBox, '', navBar('/whoami', '/42'), ''].join('\n');
}

function render42({ themeName = 'cyber', useTruecolor = true } = {}) {
  const theme = getTheme(themeName);
  const border = roleColor(themeName, 'border', useTruecolor);
  const big42 = [
    '  _  _   ____  ',
    ' | || | |___ \\ ',
    ' | || |_  __) |',
    ' |__   _|/ __/ ',
    '    |_| |_____|',
  ].map((l) => gradient(center(l, 76), theme.logoFrom, theme.logoTo, { bold: true, useTruecolor }));

  const box42 = box(
    [
      ...big42,
      '',
      colorize(center('La réponse à la grande question sur la vie, l\'univers et HTTP.', 76), ANSI.brightWhite),
      colorize(center('Largeur idéale : 80 colonnes. Code statut idéal : 200 OK.', 76), ANSI.dim),
    ],
    { title: 'EASTER EGG // 42', borderColor: border }
  );

  return [box42, '', navBar('/42', '/credits'), ''].join('\n');
}

function renderCredits({ themeName = 'cyber', useTruecolor = true } = {}) {
  const theme = getTheme(themeName);
  const border = roleColor(themeName, 'border', useTruecolor);
  const accent = roleColor(themeName, 'accent', useTruecolor);
  const primary = roleColor(themeName, 'primary', useTruecolor);

  const art = [
    '  _______  ______          __  __   _   _ _____ ____  _____ _______ ',
    ' |__   __||  ____|   /\\   |  \\/  | | \\ | |_   _/ __ \\|  __ \\__   __|',
    '    | |   | |__     /  \\  | \\  / | |  \\| | | || |  | | |__) | | |   ',
    '    | |   |  __|   / /\\ \\ | |\\/| | | . ` | | || |  | |  _  /  | |   ',
    '    | |   | |____ / ____ \\| |  | | | |\\  |_| || |__| | | \\ \\  | |   ',
    '    |_|   |______/_/    \\_\\_|  |_| |_| \\_|_____\\____/|_|  \\_\\ |_|   ',
  ].map((l) => gradient(center(l, 76), theme.logoFrom, theme.logoTo, { bold: true, useTruecolor }));

  const creditsBox = box(
    [
      ...art,
      '',
      center(colorize('★  NUIT DE L\'INFO 2026 — DÉFI HUB NIORT TECH  ★', ANSI.bold + accent), 76),
      '',
      spread(colorize('Architecture & Backend :', primary), colorize('Node.js + Express + SSE + JSON', ANSI.white)),
      spread(colorize('Rendu Demoscene CLI    :', primary), colorize('24-bit Truecolor + 80 cols UTF-8', ANSI.white)),
      spread(colorize('Control Terminal       :', primary), colorize('./bin/ctl (REPL + watch + themes)', ANSI.white)),
      spread(colorize('Sujet National         :', primary), colorize('Sobriété & Accessibilité Numérique', ANSI.white)),
    ],
    { title: 'CRÉDITS CACHÉS // TEAM NIORTTECH', borderColor: border, titleColor: ANSI.bold + accent }
  );

  return [creditsBox, '', navBar('/credits', '/'), ''].join('\n');
}

module.exports = {
  renderMatrix,
  renderCoffee,
  renderWhoami,
  render42,
  renderCredits,
};
