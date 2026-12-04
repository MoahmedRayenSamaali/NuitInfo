const {
  ANSI,
  colorize,
  box,
  table,
  wrapText,
  progressBar,
  footerNav,
} = require('../../utils/ansi');

function renderQuizList(questions) {
  const header = box(
    [
      colorize('QUIZ INTERACTIF — NUIT DE L\'INFO 2026', ANSI.bold + ANSI.brightYellow),
      colorize('Répondez depuis le terminal ou le web : les scores fusionnent en direct.', ANSI.white),
    ],
    { title: 'PARCOURS /quiz', borderColor: ANSI.yellow }
  );

  const rows = questions.map((q) => {
    const total = Object.values(q.votes).reduce((a, b) => a + b, 0);
    const rate = total > 0 ? Math.round(((q.votes[q.correct] || 0) / total) * 100) : 0;
    const shortQ = q.question.length > 35 ? `${q.question.slice(0, 34)}…` : q.question;
    return [
      `#${q.id}`,
      q.category.slice(0, 17),
      shortQ,
      `${total} (${rate}%)`,
    ];
  });

  const listTable = table(
    [
      { header: 'ID', width: 3, color: ANSI.bold + ANSI.brightCyan },
      { header: 'THÈME', width: 17, color: ANSI.brightMagenta },
      { header: 'QUESTION', width: 35, color: ANSI.white },
      { header: 'VOTES', width: 11, align: 'right', color: ANSI.brightGreen },
    ],
    rows
  );

  const helpBox = box(
    [
      `${colorize('Lire une question :', ANSI.bold + ANSI.cyan)} curl -sL <URL>/quiz/2`,
      `${colorize('Envoyer réponse   :', ANSI.bold + ANSI.green)} curl -sL -d "reponse=b&pseudo=Jury" <URL>/quiz/2`,
    ],
    { title: 'COMMENT JOUER EN TERMINAL', borderColor: ANSI.brightBlack }
  );

  return [header, '', listTable, '', helpBox, '', footerNav('/quiz'), ''].join('\n');
}

function renderQuizQuestion(question, baseUrl = 'https://votre-site') {
  const total = Object.values(question.votes).reduce((a, b) => a + b, 0);
  const qLines = wrapText(question.question, 74).map((l) => colorize(l, ANSI.bold + ANSI.brightWhite));

  const optionLines = Object.entries(question.options).map(([key, label]) => {
    const votes = question.votes[key] || 0;
    const ratio = total > 0 ? votes / total : 0;
    const pct = String(Math.round(ratio * 100)).padStart(3, ' ');
    const bar = progressBar(ratio, 12, ANSI.cyan);
    const wrapped = wrapText(`[${key}] ${label}`, 52);
    const first = `${colorize(`[${key.toUpperCase()}]`, ANSI.bold + ANSI.brightYellow)} ${wrapped[0].slice(4).padEnd(47, ' ')} ${bar} ${pct}%`;
    const rest = wrapped.slice(1).map((l) => `    ${l}`);
    return [first, ...rest];
  }).flat();

  const questionBox = box(
    [
      `${colorize('Catégorie:', ANSI.brightMagenta)} ${question.category}   ${colorize('Total votes:', ANSI.brightCyan)} ${total}`,
      '',
      ...qLines,
      '',
      ...optionLines,
    ],
    { title: `QUESTION #${question.id} / 5`, borderColor: ANSI.cyan }
  );

  const actionBox = box(
    [
      colorize('Soumettre votre réponse par POST :', ANSI.bold + ANSI.brightGreen),
      colorize(`curl -sL --max-time 10 -d "reponse=b" ${baseUrl}/quiz/${question.id}`, ANSI.brightWhite),
      colorize(`Optionnel : ajoutez &pseudo=VotreNom pour apparaître dans /classement`, ANSI.dim),
    ],
    { title: 'INTERACTION', borderColor: ANSI.green }
  );

  return [questionBox, '', actionBox, '', footerNav('/quiz'), ''].join('\n');
}

function renderQuizFeedback(result) {
  if (!result.ok) {
    const errBox = box(
      [
        colorize('✗ Échec de la soumission', ANSI.bold + ANSI.brightRed),
        colorize(result.error, ANSI.white),
        colorize('Exemple valide : curl -sL -d "reponse=b" <URL>/quiz/2', ANSI.brightYellow),
      ],
      { title: 'ERREUR', borderColor: ANSI.red }
    );
    return [errBox, '', footerNav('/quiz'), ''].join('\n');
  }

  const { question, choice, isCorrect, points, actor, entry } = result;
  const total = Object.values(question.votes).reduce((a, b) => a + b, 0);

  const statusLine = isCorrect
    ? colorize(`✓ BRAVO ${actor} ! Réponse (${choice.toUpperCase()}) correcte (+${points} pts)`, ANSI.bold + ANSI.brightGreen)
    : colorize(`✗ Dommage ${actor} ! (${choice.toUpperCase()}) n'est pas exacte (+${points} pts participation)`, ANSI.bold + ANSI.brightRed);

  const explainLines = wrapText(`Explication : ${question.explanation}`, 74).map((l) =>
    colorize(l, ANSI.white)
  );

  const voteLines = Object.entries(question.options).map(([k]) => {
    const count = question.votes[k] || 0;
    const ratio = total > 0 ? count / total : 0;
    const pct = String(Math.round(ratio * 100)).padStart(3, ' ');
    const mark = k === question.correct ? colorize('✓', ANSI.brightGreen) : ' ';
    const barColor = k === question.correct ? ANSI.brightGreen : ANSI.brightBlack;
    return `  ${mark} [${k.toUpperCase()}] ${progressBar(ratio, 24, barColor)} ${pct}% (${count} votes)`;
  });

  const feedbackBox = box(
    [
      statusLine,
      `${colorize('Réponse attendue :', ANSI.brightCyan)} [${question.correct.toUpperCase()}] ${question.options[question.correct]}`,
      '',
      ...explainLines,
      '',
      colorize(`Répartition mise à jour (${total} votes au total) :`, ANSI.bold + ANSI.brightYellow),
      ...voteLines,
      '',
      `${colorize('Score total de', ANSI.dim)} ${colorize(actor, ANSI.bold + ANSI.brightCyan)}: ${colorize(entry.score + ' pts', ANSI.bold + ANSI.brightYellow)} (${entry.correctAnswers}/${entry.attempts} réussies)`,
    ],
    {
      title: `RÉSULTAT QUIZ #${question.id} (ÉTAT PARTAGÉ MIS À JOUR)`,
      borderColor: isCorrect ? ANSI.green : ANSI.yellow,
    }
  );

  const nextHint = box(
    [
      colorize('Vérifiez l\'impact en direct sur les deux interfaces :', ANSI.brightCyan),
      `• Terminal : ${colorize('curl -sL <URL>/stats', ANSI.brightGreen)}  ou  ${colorize('curl -sL <URL>/classement', ANSI.brightGreen)}`,
      `• Web      : rechargez la page dans votre navigateur !`,
    ],
    { title: 'SYNCHRONISATION WEB / TERMINAL', borderColor: ANSI.brightBlack }
  );

  return [feedbackBox, '', nextHint, '', footerNav('/quiz'), ''].join('\n');
}

module.exports = {
  renderQuizList,
  renderQuizQuestion,
  renderQuizFeedback,
};
