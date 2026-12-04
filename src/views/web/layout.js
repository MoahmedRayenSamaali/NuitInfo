function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderWebLayout({ title, activePath, content }) {
  const navItems = [
    { href: '/', label: 'Accueil' },
    { href: '/quiz', label: 'Quiz' },
    { href: '/stats', label: 'Stats' },
    { href: '/classement', label: 'Classement' },
    { href: '/info', label: 'Info & curl' },
  ];

  const navHtml = navItems
    .map(
      (item) =>
        `<a href="${item.href}" class="${activePath === item.href ? 'active' : ''}">${escapeHtml(item.label)}</a>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)} — Niort Terminal 2026</title>
  <link rel="stylesheet" href="/styles.css" />
</head>
<body>
  <div class="container">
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
      <span>État synchronisé en direct entre Navigateur Web &amp; Terminal (curl)</span>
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
