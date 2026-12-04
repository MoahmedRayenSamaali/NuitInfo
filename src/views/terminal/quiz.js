const {
  ANSI,
  colorize,
  padRight,
  spread,
  roleColor,
  box,
  table,
  wrapText,
  bar,
  navBar,
} = require('../../ui');

function renderQuizList(questions, baseUrl = 'https://votre-site', { themeName = 'cyber', useTruecolor = true } = {}) {
  const border = roleColor(themeName, 'border', useTruecolor);
  const primary = roleColor(themeName, 'primary', useTruecolor);
  const secondary = roleColor(themeName, 'secondary', useTruecolor);
  const accent = roleColor(themeName, 'accent', useTruecolor);
  const success = roleColor(themeName, 'success', useTruecolor);

  const header = box(
    [
      colorize("QUIZ INTERACTIF — NUIT DE L'INFO 2026", ANSI.bold + accent),
      colorize('5 défis Web & CLI (+100 pts par bonne réponse, +20 pts de participation).', ANSI.white),
    ],
    { title: 'PARCOURS /quiz', borderColor: border, titleColor: ANSI.bold + accent }
  );

  const rows = questions.map((q) => {
    const total = Object.values(q.votes).reduce((a, b) => a + b, 0);
    const rate = total > 0 ? Math.round(((q.votes[q.correct] || 0) / total) * 100) : 0;
    return [
      `#${q.id}`,
      q.category,
      q.question,
      `${total} (${rate}%)`,
    ];
  });

  const listTable = table(
    [
      { header: 'ID', width: 3, color: ANSI.bold + primary },
      { header: 'THÈME', width: 24, color: secondary },
      { header: 'QUESTION', width: 29, color: ANSI.white },
      { header: 'VOTES', width: 11, align: 'right', color: success },
    ],
    rows,
    { borderColor: ANSI.brightBlack, headerColor: ANSI.bold + accent }
  );

  const helpBox = box(
    [
      `${colorize('Consulter :', ANSI.bold + primary)} ${colorize(`curl -sL --max-time 10 ${baseUrl}/quiz/2`, ANSI.brightWhite)}`,
      `${colorize('Répondre  :', ANSI.bold + success)} ${colorize(`curl -sL -d "answer=b&pseudo=Jury" ${baseUrl}/quiz/2`, ANSI.brightWhite)}`,
    ],
    { title: 'COMMENT JOUER EN TERMINAL', borderColor: ANSI.brightBlack }
  );

  return [
    header,
    '',
    listTable,
    '',
    helpBox,
    '',
    navBar('/quiz', '/quiz/1', `curl -sL --max-time 10 ${baseUrl}/quiz/1`),
    '',
  ].join('\n');
}

function renderQuizQuestion(question, baseUrl = 'https://votre-site', { themeName = 'cyber', useTruecolor = true } = {}) {
  const border = roleColor(themeName, 'border', useTruecolor);
  const primary = roleColor(themeName, 'primary', useTruecolor);
  const secondary = roleColor(themeName, 'secondary', useTruecolor);
  const accent = roleColor(themeName, 'accent', useTruecolor);
  const success = roleColor(themeName, 'success', useTruecolor);

  const total = Object.values(question.votes).reduce((a, b) => a + b, 0);
  const qLines = wrapText(question.question, 74).map((l) => colorize(l, ANSI.bold + ANSI.brightWhite));

  const optionLines = Object.entries(question.options)
    .map(([key, label]) => {
      const votes = question.votes[key] || 0;
      const ratio = total > 0 ? votes / total : 0;
      const pct = String(Math.round(ratio * 100)).padStart(3, ' ');
      const optBar = bar(ratio, 12, primary);
      const wrapped = wrapText(label, 43);
      const keyTag = colorize(`[${key.toUpperCase()}]`, ANSI.bold + accent);
      const countTag = colorize(String(`(${votes})`).padStart(4, ' '), ANSI.dim);
      const first = `  ${keyTag} ${padRight(wrapped[0], 43)} ${optBar} ${pct}% ${countTag}`;
      const rest = wrapped.slice(1).map((l) => `      ${l}`);
      return [first, ...rest];
    })
    .flat();

  const metaLine = spread(
    `${colorize('Thème :', secondary)} ${colorize(question.category, ANSI.white)}`,
    `${colorize('Votes enregistrés :', primary)} ${colorize(String(total), ANSI.bold + ANSI.brightWhite)}`
  );

  const questionBox = box(
    [
      metaLine,
      '',
      ...qLines,
      '',
      ...optionLines,
    ],
    { title: `QUESTION #${question.id} / 5`, borderColor: border, titleColor: ANSI.bold + accent }
  );

  const actionBox = box(
    [
      `${colorize('Voter :', ANSI.bold + success)} ${colorize(`curl -sL --max-time 10 -d "answer=b" ${baseUrl}/quiz/${question.id}`, ANSI.brightWhite)}`,
      colorize('Paramètres : answer=a|b|c|d (ou reponse=...) &pseudo=VotreNom', ANSI.dim),
    ],
    { title: 'INTERACTION TERMINAL', borderColor: success }
  );

  const nextPath = question.id < 5 ? `/quiz/${question.id + 1}` : '/stats';
  return [
    questionBox,
    '',
    actionBox,
    '',
    navBar(`/quiz/${question.id}`, nextPath, `curl -sL -d "answer=b&pseudo=Jury" ${baseUrl}/quiz/${question.id}`),
    '',
  ].join('\n');
}

function renderQuizFeedback(result, baseUrl = 'https://votre-site', { themeName = 'cyber', useTruecolor = true } = {}) {
  const primary = roleColor(themeName, 'primary', useTruecolor);
  const accent = roleColor(themeName, 'accent', useTruecolor);
  const success = roleColor(themeName, 'success', useTruecolor);
  const danger = roleColor(themeName, 'danger', useTruecolor);

  if (!result.ok) {
    const errBox = box(
      [
        colorize('✗ Échec de la soumission', ANSI.bold + danger),
        colorize(result.error, ANSI.white),
        `${colorize('Exemple :', accent)} ${colorize(`curl -sL -d "answer=b&pseudo=Jury" ${baseUrl}/quiz/2`, ANSI.brightWhite)}`,
      ],
      { title: 'ERREUR DE SOUMISSION', borderColor: danger, titleColor: ANSI.bold + danger }
    );
    return [errBox, '', navBar('/quiz', '/quiz/1', `curl -sL --max-time 10 ${baseUrl}/quiz`), ''].join('\n');
  }

  const { question, choice, isCorrect, points, actor, entry, rank } = result;
  const total = Object.values(question.votes).reduce((a, b) => a + b, 0);

  const verdictLeft = isCorrect
    ? colorize(`✓ BRAVO ${actor} ! Bonne réponse [${choice.toUpperCase()}]`, ANSI.bold + success)
    : colorize(`✗ DOMMAGE ${actor} ! Choix [${choice.toUpperCase()}] inexact`, ANSI.bold + danger);
  const verdictRight = isCorrect
    ? colorize(`[ +${points} PTS ]`, ANSI.bold + success)
    : colorize(`[ +${points} PTS BONUS ]`, ANSI.bold + accent);

  const scoreLeft =
    `${colorize('Score cumulé :', primary)} ${colorize(`${entry.score} pts`, ANSI.bold + accent)} ` +
    colorize(`(${entry.correctAnswers}/${entry.attempts} réussies)`, ANSI.dim);
  const scoreRight = rank
    ? `${colorize('Rang :', primary)} ${colorize(`#${rank}`, ANSI.bold + ANSI.brightWhite)}`
    : '';

  const verdictLines = [
    spread(verdictLeft, verdictRight),
    spread(scoreLeft, scoreRight),
  ];

  if (!isCorrect) {
    const expectedText = `Réponse attendue : [${question.correct.toUpperCase()}] ${question.options[question.correct]}`;
    const expectedLines = wrapText(expectedText, 74).map((l, idx) =>
      idx === 0
        ? colorize(l, ANSI.bold + success)
        : colorize(`  ${l}`, success)
    );
    verdictLines.push('');
    verdictLines.push(...expectedLines);
  }

  const verdictBox = box(verdictLines, {
    title: isCorrect ? `QUIZ #${question.id} — VALIDÉ` : `QUIZ #${question.id} — CORRIGÉ`,
    borderColor: isCorrect ? success : danger,
    titleColor: isCorrect ? ANSI.bold + success : ANSI.bold + danger,
  });

  const explainLines = wrapText(`Explication : ${question.explanation}`, 74).map((l) =>
    colorize(l, ANSI.white)
  );

  const voteLines = Object.entries(question.options).map(([k]) => {
    const count = question.votes[k] || 0;
    const ratio = total > 0 ? count / total : 0;
    const pct = String(Math.round(ratio * 100)).padStart(3, ' ');
    const mark =
      k === question.correct
        ? colorize('✓', ANSI.bold + success)
        : k === choice
          ? colorize('✗', ANSI.bold + danger)
          : ' ';
    const barColor =
      k === question.correct
        ? success
        : k === choice
          ? accent
          : ANSI.brightBlack;
    const youTag = k === choice ? colorize('  ◄ vous', ANSI.bold + primary) : '';
    const countLabel = String(count).padStart(2, ' ');
    const voteUnit = count <= 1 ? 'vote ' : 'votes';
    return `  ${mark} ${colorize(`[${k.toUpperCase()}]`, ANSI.bold + ANSI.white)} ${bar(ratio, 22, barColor)} ${pct}% (${countLabel} ${voteUnit})${youTag}`;
  });

  const detailBox = box(
    [
      ...explainLines,
      '',
      colorize(`Sondage actualisé (${total} votes enregistrés) :`, ANSI.bold + accent),
      ...voteLines,
    ],
    { title: 'EXPLICATION & ÉTAT PARTAGÉ', borderColor: primary }
  );

  const nextRoute = question.id < 5 ? `/quiz/${question.id + 1}` : '/classement';
  const nextLabel = question.id < 5 ? `Question #${question.id + 1} :` : 'Podium final :';

  const nextHint = box(
    [
      `${colorize(padRight(nextLabel, 14), ANSI.bold + success)} ${colorize(`curl -sL --max-time 10 ${baseUrl}${nextRoute}`, ANSI.brightWhite)}`,
      `${colorize('Stats live   :', primary)} ${colorize(`curl -sL --max-time 10 ${baseUrl}/stats`, ANSI.white)}`,
    ],
    { title: 'ÉTAPE SUIVANTE (SYNCHRONISÉE WEB / CLI)', borderColor: ANSI.brightBlack }
  );

  return [
    verdictBox,
    '',
    detailBox,
    '',
    nextHint,
    '',
    navBar('/quiz', nextRoute, `curl -sL --max-time 10 ${baseUrl}/classement`),
    '',
  ].join('\n');
}

module.exports = {
  renderQuizList,
  renderQuizQuestion,
  renderQuizFeedback,
};
