/**
 * Progressive live sync for the Web UI:
 * Periodically polls /api/state so votes submitted via curl
 * appear automatically in open browser tabs.
 */
(function () {
  async function refreshLiveCounters() {
    const totalEl = document.querySelector('[data-live="totalVotes"]');
    const accEl = document.querySelector('[data-live="accuracy"]');
    const cliEl = document.querySelector('[data-live="terminalRequests"]');
    const webEl = document.querySelector('[data-live="webRequests"]');
    const actEl = document.querySelector('[data-live="activityList"]');

    if (!totalEl && !actEl) return;

    try {
      const res = await fetch('/api/state', { headers: { Accept: 'application/json' } });
      if (!res.ok) return;
      const data = await res.json();

      if (totalEl) totalEl.textContent = String(data.stats.totalVotes);
      if (accEl) accEl.textContent = `${data.stats.accuracy}%`;
      if (cliEl) cliEl.textContent = String(data.stats.metrics.terminalRequests);
      if (webEl) webEl.textContent = String(data.stats.metrics.webRequests);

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
    } catch {
      // Ignore transient network errors
    }
  }

  setInterval(refreshLiveCounters, 4000);
})();
