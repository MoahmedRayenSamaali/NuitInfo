const { getTheme } = require('../../ui/themes');

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderWebLayout({ title, activePath, content, themeName = 'cyber', broadcast = null }) {
  const theme = getTheme(themeName);
  const w = theme.web;
  const themeStyle = `--cyan: ${w.cyan}; --emerald: ${w.emerald}; --amber: ${w.amber}; --violet: ${w.violet}; --bg-a1: ${w.bgAccent1}; --bg-a2: ${w.bgAccent2};`;

  const navItems = [
    { href: '/', label: 'Accueil' },
    { href: '/quiz', label: 'Quiz' },
    { href: '/poll', label: 'Sondage' },
    { href: '/stats', label: 'Stats' },
    { href: '/classement', label: 'Classement' },
    { href: '/about', label: 'À propos' },
  ];

  const navHtml = navItems
    .map(
      (item) =>
        `<a href="${item.href}" class="${activePath === item.href ? 'active' : ''}">${escapeHtml(item.label)}</a>`
    )
    .join('');

  const broadcastHtml = broadcast && broadcast.message
    ? `<div class="broadcast-banner" data-live="broadcastBanner"><strong>[DIFFUSION LIVE]</strong> ${escapeHtml(broadcast.message)}</div>`
    : `<div class="broadcast-banner hidden" data-live="broadcastBanner"></div>`;

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)} — Niort Terminal 2026</title>
  <link rel="stylesheet" href="/styles.css" />
</head>
<body style="${themeStyle}">
  <div class="container">
    ${broadcastHtml}
    <header class="topbar">
      <a href="/" class="brand">
        <span class="brand-badge">&gt;_</span>
        <span>
          <span class="brand-title">Niort Terminal 2026</span>
          <span class="brand-sub">Nuit de l'Info • Hub Niort Tech</span>
        </span>
      </a>
      <nav class="nav" aria-label="Navigation principale">
        ${navHtml}
      </nav>
    </header>

    <main>
      ${content}
    </main>

    <footer class="footer">
      <span>État synchronisé en direct (SSE) • <a href="https://www.nuitdelinfo.com" target="_blank" rel="noreferrer" style="color: var(--cyan);">Sujet National</a> • Team NiortTech</span>
      <span><a href="${escapeHtml(activePath)}?format=terminal" style="color: var(--cyan);">Voir cette page en mode terminal</a></span>
    </footer>
  </div>
  <script src="/app.js"></script>
</body>
</html>`;
}

module.exports = {
  escapeHtml,
  renderWebLayout,
};
