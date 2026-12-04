/**
 * Real-time Web UI sync using Server-Sent Events (/api/events)
 * with graceful polling fallback so curl & Control Terminal actions
 * appear immediately in open browser tabs without refreshing.
 */
(function () {
  const THEME_STYLES = {
    cyber: {
      cyan: '#38bdf8',
      emerald: '#34d399',
      amber: '#fbbf24',
      violet: '#c084fc',
      a1: 'rgba(56, 189, 248, 0.14)',
      a2: 'rgba(192, 132, 252, 0.12)',
    },
    emerald: {
      cyan: '#2dd4bf',
      emerald: '#34d399',
      amber: '#fde047',
      violet: '#6ee7b7',
      a1: 'rgba(52, 211, 153, 0.16)',
      a2: 'rgba(45, 212, 191, 0.12)',
    },
    amber: {
      cyan: '#fbbf24',
      emerald: '#a3e635',
      amber: '#fb923c',
      violet: '#fde047',
      a1: 'rgba(251, 191, 36, 0.14)',
      a2: 'rgba(249, 115, 22, 0.12)',
    },
    rose: {
      cyan: '#f472b6',
      emerald: '#34d399',
      amber: '#38bdf8',
      violet: '#a78bfa',
      a1: 'rgba(244, 114, 182, 0.15)',
      a2: 'rgba(139, 92, 246, 0.14)',
    },
  };

  function applyTheme(themeName) {
    const t = THEME_STYLES[themeName];
    if (!t || !document.body) return;
    document.body.style.setProperty('--cyan', t.cyan);
    document.body.style.setProperty('--emerald', t.emerald);
    document.body.style.setProperty('--amber', t.amber);
    document.body.style.setProperty('--violet', t.violet);
    document.body.style.setProperty('--bg-a1', t.a1);
    document.body.style.setProperty('--bg-a2', t.a2);
  }

  function applySnapshot(data) {
    if (!data || !data.stats) return;

    if (data.theme) applyTheme(data.theme);

    const bannerEl = document.querySelector('[data-live="broadcastBanner"]');
    if (bannerEl) {
      if (data.broadcast && data.broadcast.message) {
        bannerEl.classList.remove('hidden');
        bannerEl.replaceChildren();
        const tag = document.createElement('strong');
        tag.textContent = '[DIFFUSION LIVE] ';
        bannerEl.append(tag, document.createTextNode(data.broadcast.message));
      } else {
        bannerEl.classList.add('hidden');
      }
    }

    const totalEl = document.querySelector('[data-live="totalVotes"]');
    const accEl = document.querySelector('[data-live="accuracy"]');
    const cliEl = document.querySelector('[data-live="terminalRequests"]');
    const webEl = document.querySelector('[data-live="webRequests"]');
    const pollSumEl = document.querySelector('[data-live="pollSummary"]');
    const pollYesEl = document.querySelector('[data-live="pollYes"]');
    const pollNoEl = document.querySelector('[data-live="pollNo"]');
    const actEl = document.querySelector('[data-live="activityList"]');

    if (totalEl) totalEl.textContent = String(data.stats.totalVotes);
    if (accEl) accEl.textContent = `${data.stats.accuracy}%`;
    if (cliEl) cliEl.textContent = String(data.stats.metrics.terminalRequests);
    if (webEl) webEl.textContent = String(data.stats.metrics.webRequests);

    const poll = data.poll || data.stats.poll;
    if (poll) {
      if (pollSumEl) {
        pollSumEl.textContent = `OUI : ${poll.yes} (${poll.yesPct}%) • NON : ${poll.no} (${poll.noPct}%) — Total : ${poll.total} votes`;
      }
      if (pollYesEl) pollYesEl.textContent = `${poll.yes} (${poll.yesPct}%)`;
      if (pollNoEl) pollNoEl.textContent = `${poll.no} (${poll.noPct}%)`;
    }

    if (actEl && Array.isArray(data.stats.recentActivity)) {
      actEl.replaceChildren();
      for (const item of data.stats.recentActivity.slice(0, 6)) {
        const row = document.createElement('div');
        row.className = 'activity-item';

        const time = document.createElement('span');
        time.className = 'muted';
        time.textContent = item.time;

        const badge = document.createElement('span');
        badge.className = item.source === 'terminal' ? 'pill pill-cli' : 'pill pill-web';
        badge.textContent = item.source === 'terminal' ? 'CLI' : 'WEB';

        const actor = document.createElement('strong');
        actor.textContent = item.actor;

        const action = document.createElement('span');
        action.textContent = item.action;

        row.append(time, badge, actor, action);
        actEl.appendChild(row);
      }
    }
  }

  async function refreshPolling() {
    try {
      const res = await fetch('/api/state', { headers: { Accept: 'application/json' } });
      if (!res.ok) return;
      const data = await res.json();
      applySnapshot(data);
    } catch {
      // Ignore transient network errors
    }
  }

  if (typeof window.EventSource === 'function') {
    const es = new EventSource('/api/events');
    es.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        if (payload && payload.snapshot) {
          applySnapshot(payload.snapshot);
        }
      } catch {
        // Ignore malformed SSE frames
      }
    };
    es.onerror = () => {
      // Also keep gentle fallback polling if SSE drops
    };
  }

  setInterval(refreshPolling, 5000);
})();
