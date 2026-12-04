const { escapeHtml, renderWebLayout } = require('./layout');

function renderActivityItems(recentActivity) {
  return recentActivity
    .slice(0, 6)
    .map(
      (item) => `
      <div class="activity-item">
        <span class="muted">${escapeHtml(item.time)}</span>
        <span class="pill ${item.source === 'terminal' ? 'pill-cli' : 'pill-web'}">${item.source === 'terminal' ? 'CLI' : 'WEB'}</span>
        <strong>${escapeHtml(item.actor)}</strong>
        <span>${escapeHtml(item.action)}</span>
      </div>`
    )
    .join('');
}

function renderWebHome(stats, baseUrl, ctx = {}) {
  const content = `
    <section class="hero">
      <span class="hero-tag">Nuit de l'Info 2026 • Hub Niort Tech • Sobriété Numérique</span>
      <h1>Niort Terminal 2026</h1>
      <p class="lead">
        Une seule application, deux visages : une interface web moderne avec flux SSE en direct
        et un véritable terminal 80 colonnes (24-bit Truecolor + UTF-8) servi automatiquement pour <code>curl</code>.
      </p>
      <div class="cmd-box">curl -sL --max-time 10 ${escapeHtml(baseUrl)}/</div>
      <div class="form-row">
        <a href="/quiz" class="btn">Lancer le Quiz</a>
        <a href="/poll" class="btn btn-secondary">Sondage Sobriété</a>
        <a href="/stats" class="btn btn-secondary">Voir les Stats</a>
        <a href="/?format=terminal" class="btn btn-secondary">Aperçu Terminal</a>
      </div>
    </section>

    <section class="grid">
      <div class="card">
        <div class="stat-value" data-live="totalVotes">${stats.totalVotes}</div>
        <div class="stat-label">Réponses enregistrées (Web + CLI)</div>
      </div>
      <div class="card">
        <div class="stat-value" data-live="accuracy">${stats.accuracy}%</div>
        <div class="stat-label">Taux de réussite global</div>
      </div>
      <div class="card">
        <div class="stat-value" data-live="terminalRequests">${stats.metrics.terminalRequests}</div>
        <div class="stat-label">Requêtes Terminal servies</div>
      </div>
      <div class="card">
        <div class="stat-value" data-live="webRequests">${stats.metrics.webRequests}</div>
        <div class="stat-label">Requêtes Web servies</div>
      </div>
    </section>

    <section class="card" style="margin-bottom: 1.5rem;">
      <h2>Sondage Sobriété : ${escapeHtml(stats.poll.question)}</h2>
      <p class="muted" data-live="pollSummary">OUI : ${stats.poll.yes} (${stats.poll.yesPct}%) • NON : ${stats.poll.no} (${stats.poll.noPct}%) — Total : ${stats.poll.total} votes</p>
    </section>

    <section class="card">
      <h2>Activité en direct (synchronisée via SSE avec curl)</h2>
      <div data-live="activityList">
        ${renderActivityItems(stats.recentActivity)}
      </div>
    </section>
  `;

  return renderWebLayout({ title: 'Accueil', activePath: '/', content, ...ctx });
}

function renderWebQuizList(questions, ctx = {}) {
  const cards = questions
    .map((q) => {
      const total = Object.values(q.votes).reduce((a, b) => a + b, 0);
      const rate = total > 0 ? Math.round(((q.votes[q.correct] || 0) / total) * 100) : 0;
      return `
        <article class="card quiz-item">
          <div>
            <span class="pill">${escapeHtml(q.category)}</span>
            <h2 style="margin-top: 0.45rem; margin-bottom: 0.25rem;">#${q.id} — ${escapeHtml(q.question)}</h2>
            <p class="muted">${total} votes enregistrés • ${rate}% de réussite</p>
          </div>
          <a href="/quiz/${q.id}" class="btn">Répondre</a>
        </article>
      `;
    })
    .join('');

  const content = `
    <section class="hero">
      <h1>Quiz Nuit de l'Info 2026</h1>
      <p class="lead">
        Répondez directement ici ou depuis votre terminal avec
        <code>curl -sL -d "reponse=b" &lt;URL&gt;/quiz/2</code>.
      </p>
    </section>
    <section class="quiz-list">${cards}</section>
  `;

  return renderWebLayout({ title: 'Quiz', activePath: '/quiz', content, ...ctx });
}

function renderWebQuizQuestion(question, feedback = null, baseUrl = '', ctx = {}) {
  const total = Object.values(question.votes).reduce((a, b) => a + b, 0);

  let feedbackHtml = '';
  if (feedback) {
    if (!feedback.ok) {
      feedbackHtml = `<div class="alert alert-bad"><strong>Erreur :</strong> ${escapeHtml(feedback.error)}</div>`;
    } else {
      feedbackHtml = `
        <div class="alert ${feedback.isCorrect ? 'alert-ok' : 'alert-bad'}">
          <strong>${feedback.isCorrect ? '✓ Bonne réponse !' : '✗ Réponse incorrecte'}</strong>
          (${escapeHtml(feedback.actor)} : +${feedback.points} pts) — ${escapeHtml(question.explanation)}
        </div>
      `;
    }
  }

  const optionsHtml = Object.entries(question.options)
    .map(([key, label]) => {
      const count = question.votes[key] || 0;
      const pct = total > 0 ? Math.round((count / total) * 100) : 0;
      return `
        <label class="option-label">
          <input type="radio" name="reponse" value="${key}" required />
          <div style="flex: 1;">
            <div><span class="option-key">[${key.toUpperCase()}]</span> ${escapeHtml(label)}</div>
            <div class="bar-track"><div class="bar-fill" style="width: ${pct}%"></div></div>
          </div>
          <span class="muted">${pct}% (${count})</span>
        </label>
      `;
    })
    .join('');

  const content = `
    ${feedbackHtml}
    <section class="card">
      <span class="pill">${escapeHtml(question.category)}</span>
      <h1 style="margin-top: 0.6rem;">Question #${question.id} / 5</h1>
      <p style="font-size: 1.15rem; margin-bottom: 1rem;">${escapeHtml(question.question)}</p>

      <form method="POST" action="/quiz/${question.id}">
        <div class="options">${optionsHtml}</div>
        <div class="form-row">
          <input type="text" name="pseudo" placeholder="Votre pseudo / équipe (optionnel)" maxlength="22" />
          <button type="submit" class="btn">Valider la réponse</button>
          <a href="/quiz" class="btn btn-secondary">Toutes les questions</a>
        </div>
      </form>

      <div class="cmd-box" style="margin-top: 1.5rem;">
        curl -sL --max-time 10 -d "reponse=${escapeHtml(question.correct)}" ${escapeHtml(baseUrl)}/quiz/${question.id}
      </div>
    </section>
  `;

  return renderWebLayout({ title: `Quiz #${question.id}`, activePath: '/quiz', content, ...ctx });
}

function renderWebStats(stats, ctx = {}) {
  const rows = stats.questions
    .map(
      (q) => `
      <div class="card">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <strong>Question #${q.id} — ${escapeHtml(q.category)}</strong>
          <span>${q.rate}% réussite (${q.total} votes)</span>
        </div>
        <div class="bar-track" style="margin-top: 0.6rem;">
          <div class="bar-fill" style="width: ${q.rate}%"></div>
        </div>
      </div>`
    )
    .join('');

  const content = `
    <section class="hero">
      <h1>Statistiques partagées</h1>
      <p class="lead">Ces compteurs agrègent en direct toutes les interactions navigateur et terminal (curl).</p>
    </section>

    <section class="grid">
      <div class="card"><div class="stat-value" data-live="totalVotes">${stats.totalVotes}</div><div class="stat-label">Total des votes</div></div>
      <div class="card"><div class="stat-value" data-live="accuracy">${stats.accuracy}%</div><div class="stat-label">Précision globale</div></div>
      <div class="card"><div class="stat-value" data-live="terminalRequests">${stats.metrics.terminalRequests}</div><div class="stat-label">Appels CLI / curl</div></div>
      <div class="card"><div class="stat-value" data-live="webRequests">${stats.metrics.webRequests}</div><div class="stat-label">Appels Navigateur</div></div>
    </section>

    <section class="quiz-list" style="margin-bottom: 1.5rem;">${rows}</section>

    <section class="card">
      <h2>Journal d'activité récente</h2>
      <div data-live="activityList">${renderActivityItems(stats.recentActivity)}</div>
    </section>
  `;

  return renderWebLayout({ title: 'Statistiques', activePath: '/stats', content, ...ctx });
}

function renderWebClassement(leaderboard, flash = '', ctx = {}) {
  const rows = leaderboard
    .map(
      (entry, idx) => `
      <tr>
        <td><strong>#${idx + 1}</strong></td>
        <td>${escapeHtml(entry.name)}</td>
        <td><strong>${entry.score} pts</strong></td>
        <td>${entry.correctAnswers}/${entry.attempts}</td>
        <td><span class="pill ${entry.source === 'terminal' ? 'pill-cli' : 'pill-web'}">${entry.source === 'terminal' ? 'CLI' : 'WEB'}</span></td>
      </tr>`
    )
    .join('');

  const flashHtml = flash ? `<div class="alert alert-ok">${escapeHtml(flash)}</div>` : '';

  const content = `
    ${flashHtml}
    <section class="hero">
      <h1>Classement Hub Niort Tech</h1>
      <p class="lead">Inscrivez votre équipe ou cumulez des points en répondant au quiz depuis le web ou curl.</p>
      <form method="POST" action="/classement" class="form-row">
        <input type="text" name="equipe" placeholder="Nom de votre équipe" required maxlength="22" />
        <button type="submit" class="btn">Inscrire / Booster (+15 pts)</button>
      </form>
    </section>

    <section class="card" style="overflow-x: auto;">
      <table>
        <thead>
          <tr>
            <th>Rang</th>
            <th>Équipe / Pseudo</th>
            <th>Score</th>
            <th>Quiz</th>
            <th>Canal</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </section>
  `;

  return renderWebLayout({ title: 'Classement', activePath: '/classement', content, ...ctx });
}

function renderWebPoll(poll, feedback = null, baseUrl = '', ctx = {}) {
  let feedbackHtml = '';
  if (feedback) {
    feedbackHtml = feedback.ok
      ? `<div class="alert alert-ok"><strong>✓ Merci ${escapeHtml(feedback.actor)} !</strong> Vote (${feedback.vote === 'yes' ? 'OUI' : 'NON'}) enregistré et diffusé en direct.</div>`
      : `<div class="alert alert-bad"><strong>Erreur :</strong> ${escapeHtml(feedback.error)}</div>`;
  }

  const content = `
    ${feedbackHtml}
    <section class="hero">
      <span class="hero-tag">Sondage Partagé Web &amp; CLI</span>
      <h1>Sondage Sobriété Numérique</h1>
      <p class="lead">${escapeHtml(poll.question)}</p>
      <form method="POST" action="/poll" class="form-row">
        <input type="text" name="pseudo" placeholder="Votre pseudo (optionnel)" maxlength="22" />
        <button type="submit" name="vote" value="yes" class="btn">Voter OUI</button>
        <button type="submit" name="vote" value="no" class="btn btn-secondary">Voter NON</button>
      </form>
      <div class="cmd-box" style="margin-top: 1.25rem;">curl -sL --max-time 10 -d "vote=yes" ${escapeHtml(baseUrl)}/poll</div>
    </section>

    <section class="grid">
      <div class="card">
        <div class="stat-value" data-live="pollYes">${poll.yes} (${poll.yesPct}%)</div>
        <div class="stat-label">Votes OUI</div>
        <div class="bar-track" style="margin-top: 0.75rem;"><div class="bar-fill" style="width: ${poll.yesPct}%"></div></div>
      </div>
      <div class="card">
        <div class="stat-value" data-live="pollNo">${poll.no} (${poll.noPct}%)</div>
        <div class="stat-label">Votes NON</div>
        <div class="bar-track" style="margin-top: 0.75rem;"><div class="bar-fill" style="width: ${poll.noPct}%"></div></div>
      </div>
    </section>
  `;

  return renderWebLayout({ title: 'Sondage', activePath: '/poll', content, ...ctx });
}

function renderWebInfo(baseUrl, ctx = {}) {
  const content = `
    <section class="hero">
      <h1>À propos, Sobriété &amp; Commandes Jury</h1>
      <p class="lead">
        Le middleware inspecte <code>Accept</code> et <code>User-Agent</code> : tout client CLI
        (<code>curl</code>, <code>wget</code>, HTTPie) reçoit automatiquement une vue
        <code>text/plain; charset=utf-8</code> ≤ 80 colonnes avec Truecolor 24-bit (fallback 256 couleurs).
      </p>
      <p class="lead">
        <strong>Pourquoi un terminal pour la sobriété numérique ?</strong> Une page texte pèse ~5 Ko
        contre plusieurs Mo côté web, ne demande ni JavaScript ni GPU, et reste accessible et scriptable.
      </p>
    </section>

    <section class="card">
      <h2>Commandes de test pour le jury</h2>
      <div class="cmd-box">curl -sL --max-time 10 ${escapeHtml(baseUrl)}/</div>
      <div class="cmd-box">curl -sL --max-time 10 "${escapeHtml(baseUrl)}/?anim=1"</div>
      <div class="cmd-box">curl -sL --max-time 10 ${escapeHtml(baseUrl)}/quiz/2</div>
      <div class="cmd-box">curl -sL --max-time 10 -d "answer=b&amp;pseudo=Jury" ${escapeHtml(baseUrl)}/quiz/2</div>
      <div class="cmd-box">curl -sL --max-time 10 -d "vote=yes" ${escapeHtml(baseUrl)}/poll</div>
      <div class="cmd-box">curl -sL --max-time 10 ${escapeHtml(baseUrl)}/stats</div>
      <div class="cmd-box">curl -sL --max-time 10 ${escapeHtml(baseUrl)}/classement</div>
      <div class="cmd-box">curl -sL --max-time 10 ${escapeHtml(baseUrl)}/help</div>
    </section>
  `;

  return renderWebLayout({ title: 'À propos', activePath: '/about', content, ...ctx });
}

module.exports = {
  renderWebHome,
  renderWebQuizList,
  renderWebQuizQuestion,
  renderWebStats,
  renderWebClassement,
  renderWebPoll,
  renderWebInfo,
};
