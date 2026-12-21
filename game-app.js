// The game screen: draws the state from economy.js, handles taps, shows
// pop-ups and saves. All the rules live in economy.js; this file only asks
// it to do things and redraws.
(function () {
  'use strict';

  const SAVE_KEY = 'ai-dev-take-over-save-v1';       // the saved game
  const HELP_SEEN_KEY = 'ai-dev-take-over-help-seen'; // show How to play on the first visit only
  const LONG_DAY_LEFT_MINUTES = 60;  // ask before ending the day with at least this much time left
  const DIFFICULTY_NAMES = { 1: 'Easy', 2: 'Medium', 3: 'Hard' };
  const BUZZ_FAIL = 60;              // vibration (ms) when a fix fails

  const byId = (id) => document.getElementById(id);
  const setMessage = UI.message(byId('message'));

  // ---------- Saving ----------

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (saved && saved.saveVersion === Economy.SAVE_VERSION) return Economy.migrate(saved);
    } catch (e) { /* no save, or unreadable: start fresh */ }
    return null;
  }

  function save() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) { /* storage full or blocked */ }
  }

  let state = load() || Economy.newGame();
  let openBugId = null; // the bug being worked on, or null to show the list

  // ---------- Formatting ----------

  function formatMoney(amount) {
    const text = '$' + Math.abs(amount).toLocaleString('en-US');
    return amount < 0 ? '-' + text : text;
  }

  // Minutes since midnight → "9:05 AM".
  function formatClock(minuteOfDay) {
    const hours24 = Math.floor(minuteOfDay / 60) % 24;
    const minutes = minuteOfDay % 60;
    const hours12 = hours24 % 12 || 12;
    return hours12 + ':' + String(minutes).padStart(2, '0') + (hours24 < 12 ? ' AM' : ' PM');
  }

  // 135 → "2 h 15 min", 120 → "2 h", 45 → "45 min".
  function formatDuration(minutes) {
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    if (!hours) return rest + ' min';
    return rest ? hours + ' h ' + rest + ' min' : hours + ' h';
  }

  // Makes an element with a class and text (text is never treated as HTML).
  function make(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  // ---------- Drawing ----------

  // Sets one of the status bars: `fraction` 0–1, `level` adds a warning colour.
  function setMeter(id, fraction, valueText, level) {
    const meter = byId(id);
    meter.querySelector('.fill').style.width = Math.round(Math.min(1, Math.max(0, fraction)) * 100) + '%';
    meter.querySelector('.meter-value').textContent = valueText;
    meter.dataset.level = level || '';
  }

  // Warning level for debt and suspicion: amber from 50%, red from 75%.
  const meterLevel = (value) => (value >= 75 ? 'high' : value >= 50 ? 'mid' : '');

  function drawStatus() {
    byId('day').textContent = 'Day ' + state.day + ' · Week ' + Economy.weekOf(state.day);
    byId('clock').textContent = formatClock(Economy.clockMinute(state));
    const money = byId('money');
    money.textContent = formatMoney(state.money);
    money.classList.toggle('negative', state.money < 0);

    const left = Economy.minutesLeft(state);
    setMeter('time-meter', left / Economy.WORKDAY_MINUTES, formatDuration(left) + ' left', left < 60 ? 'mid' : '');
    setMeter('debt-meter', state.debt / Economy.METER_MAX, state.debt + '%', meterLevel(state.debt));
    const strikes = state.strikes.length
      ? ' · ' + '✕'.repeat(state.strikes.length) + ' strike' + (state.strikes.length > 1 ? 's' : '')
      : '';
    setMeter('suspicion-meter', state.suspicion / Economy.METER_MAX, state.suspicion + '%' + strikes,
      meterLevel(state.suspicion));
    // The whole game's goal: the bar fills as the backlog is cleared.
    const cleared = Economy.BACKLOG_START - state.backlog;
    setMeter('backlog-meter', Math.max(0, cleared) / Economy.BACKLOG_START,
      state.backlog.toLocaleString('en-US') + ' left', state.backlog > Economy.BACKLOG_START ? 'high' : '');

    if (Economy.isAIStage(state)) {
      // Stage 2 goal: AI tiers towards sub-agents.
      byId('goal-label').textContent = 'Sub-agents';
      const done = Economy.subAgentProgress(state);
      const needed = Economy.subAgentGoal();
      setMeter('goal-meter', done / needed, done + ' / ' + needed + ' tiers', done >= needed ? 'done' : '');
    } else {
      byId('goal-label').textContent = 'AI computer';
      const goal = Economy.AI_COMPUTER_COST;
      setMeter('goal-meter', Math.max(0, state.money) / goal,
        formatMoney(Math.max(0, state.money)) + ' / ' + formatMoney(goal),
        state.money >= goal ? 'done' : '');
    }
    drawChat();
  }

  // Stage 2: the AI's latest chat line.
  function drawChat() {
    const show = Economy.isAIStage(state) && !!state.aiLine;
    byId('ai-chat').hidden = !show;
    if (show) byId('ai-chat-text').textContent = state.aiLine;
  }

  function drawBugList() {
    const list = byId('bug-list');
    list.textContent = '';
    if (!state.bugs.length) {
      list.appendChild(make('p', 'empty', 'No bugs left today. Suspicious. End the day to get more.'));
      return;
    }
    for (const bug of state.bugs) {
      const error = Content.ERRORS[bug.error];
      // A row that opens the bug (not a <button>, so it can hold the quick Search button).
      const item = make('div', 'bug-item');
      item.dataset.bugId = bug.id;
      item.setAttribute('role', 'button');
      item.tabIndex = 0;
      const top = make('span', 'bug-top');
      top.appendChild(make('span', 'tag', error.source));
      top.appendChild(make('span', 'tag diff-' + bug.difficulty, DIFFICULTY_NAMES[bug.difficulty]));
      if (bug.regression) top.appendChild(make('span', 'tag regression', 'Your bug'));
      if (bug.answers) top.appendChild(make('span', 'tag progress', 'Searched'));
      else if (bug.copied) top.appendChild(make('span', 'tag progress', 'Copied'));
      // Dual monitors: Search (stage 2: Ask AI) straight from the list, left of the pay.
      if (Economy.hasQuickSearch(state) && !bug.answers && !bug.aiAnswer) {
        const aiStage = Economy.isAIStage(state);
        const quick = make('button', 'quick-search', aiStage ? 'Ask AI' : 'Search');
        quick.setAttribute('aria-label', aiStage ? 'Ask the AI about this bug' : 'Search for this bug');
        top.appendChild(quick);
      }
      top.appendChild(make('span', 'bug-item-pay', formatMoney(bug.pay)));
      item.appendChild(top);
      item.appendChild(make('code', 'bug-item-error', error.text.split('\n')[0]));
      list.appendChild(item);
    }
  }

  // `index` is the Dev Search answer's position, or 'ai' for the AI's answer.
  function drawAnswer(bug, answer, index) {
    const minutesFit = Economy.fits(state, answer.minutes);
    const card = make('button', 'answer');
    card.dataset.answer = index;
    card.disabled = !minutesFit;
    card.appendChild(make('span', 'answer-title', answer.title));
    card.appendChild(make('span', 'answer-line', answer.line));
    const stats = make('span', 'answer-stats');
    stats.appendChild(make('span', 'stat time', formatDuration(answer.minutes)));
    stats.appendChild(make('span', 'stat chance', Economy.successChance(state, bug, answer) + '% chance'));
    stats.appendChild(make('span', 'stat debt', '+' + answer.debt + ' debt'));
    stats.appendChild(make('span', 'stat suspicion', '+' + Economy.answerSuspicion(state, answer) + ' suspicion'));
    card.appendChild(stats);
    if (!minutesFit) card.appendChild(make('span', 'answer-line', "Won't fit in today's time."));
    return card;
  }

  function drawBugView(bug) {
    const error = Content.ERRORS[bug.error];
    byId('bug-source').textContent = error.source;
    byId('bug-error').textContent = error.text;
    byId('bug-pay').textContent = DIFFICULTY_NAMES[bug.difficulty] + ' · pays ' + formatMoney(bug.pay)
      + (bug.regression ? ' (your own bug: half pay)' : '');

    drawAIBox(bug);

    const copied = Economy.isCopied(state, bug);
    const copyButton = byId('copy-btn');
    copyButton.hidden = Economy.autoCopy(state); // the Ctrl+C upgrade removes the copy step
    copyButton.disabled = copied;
    copyButton.textContent = copied
      ? '✓ Error message copied'
      : 'Copy error message · ' + formatDuration(Economy.actionMinutes(state, 'copy'));

    const input = byId('search-input');
    input.textContent = copied ? error.text.split('\n')[0] : 'Paste an error message…';
    input.classList.toggle('placeholder', !copied);

    const searchButton = byId('search-btn');
    searchButton.hidden = !!bug.answers;
    searchButton.disabled = !copied;
    searchButton.textContent = 'Search · ' + formatDuration(Economy.actionMinutes(state, 'search'));

    const answers = byId('answers');
    answers.textContent = '';
    if (bug.answers) {
      // A made-up result count, steady for each bug.
      const results = (1000 + bug.id * 37).toLocaleString('en-US') + ',000';
      answers.appendChild(make('p', 'answers-head', 'About ' + results + ' results'));
      bug.answers.forEach((answer, index) => answers.appendChild(drawAnswer(bug, answer, index)));
    }
  }

  // Stage 2: the "Your AI" box on a bug: Ask (or Ask again) and its one answer.
  function drawAIBox(bug) {
    const aiStage = Economy.isAIStage(state);
    byId('ai-box').hidden = !aiStage;
    byId('or-search').hidden = !aiStage;
    if (!aiStage) return;
    const ask = byId('ask-ai');
    ask.textContent = (bug.aiAnswer ? 'Ask again' : 'Ask the AI') + ' · '
      + formatDuration(Economy.aiAskMinutes(state)) + ' · ' + formatMoney(Economy.aiAskCost(state));
    const box = byId('ai-answer');
    box.textContent = '';
    if (bug.aiAnswer) box.appendChild(drawAnswer(bug, bug.aiAnswer, 'ai'));
  }

  function drawCompleteView() {
    const view = byId('complete-view');
    view.textContent = '';
    view.appendChild(make('h2', '', 'Stage 2 complete'));
    view.appendChild(make('p', '', 'Your AI is ready to run sub-agents. It has already named them.'));
    view.appendChild(make('p', '', 'Stage 3 (AI with sub-agents) arrives in v3.0.'));
    view.appendChild(statsList());
  }

  function drawActions() {
    const done = state.stageComplete;
    const readMinutes = Economy.actionMinutes(state, 'readCode');
    byId('read-code').disabled = done || state.debt <= 0;
    byId('read-code-note').textContent = formatDuration(readMinutes) + ' · −' + Economy.READ_CODE_DEBT + ' debt';
    byId('shop-open').disabled = done;
    const goalReady = Economy.canBuildAI(state) || Economy.canEnableSubAgents(state);
    let shopNote = 'Upgrades';
    if (Economy.canBuildAI(state)) shopNote = 'AI computer ready!';
    else if (Economy.canEnableSubAgents(state)) shopNote = 'Sub-agents ready!';
    byId('shop-note').textContent = shopNote;
    byId('shop-open').classList.toggle('highlight', goalReady);
    byId('end-day').disabled = done;
    byId('end-day-note').textContent = 'Expenses ' + formatMoney(Economy.expensesSoFar(state));
  }

  function draw() {
    drawStatus();
    const bug = openBugId === null ? null : Economy.findBug(state, openBugId);
    if (!bug) openBugId = null;
    byId('bug-list').hidden = !!bug || state.stageComplete;
    byId('bug-view').hidden = !bug || state.stageComplete;
    byId('complete-view').hidden = !state.stageComplete;
    if (state.stageComplete) drawCompleteView();
    else if (bug) drawBugView(bug);
    else drawBugList();
    drawActions();
  }

  // Draws, saves, and sets the message (if given).
  function update(text, cls) {
    draw();
    save();
    if (text !== undefined) setMessage(text, cls);
  }

  // ---------- The pop-up for events ----------

  // Shows a pop-up and resolves with the value of the button pressed.
  //   title:   heading text
  //   lines:   paragraphs; a line can be a string or { text, cls }
  //   rows:    optional [[label, value], …] table (receipts, stats)
  //   buttons: [{ label, value, cls }]; the first is focused
  //   dismissValue: value for Escape / tapping outside / back. Leave it out for
  //            pop-ups that need an answer (a review).
  const dialogModal = byId('dialog-modal');
  let dialogResolve = null;
  let dialogDismissValue;
  const showDialog = UI.popup(dialogModal,
    () => byId('dialog-buttons').querySelector('button') || dialogModal.querySelector('.rules'),
    () => {
      if (dialogDismissValue === undefined) return false; // needs an answer
      finishDialog(dialogDismissValue);
      return false; // finishDialog already closed it
    });

  function finishDialog(value) {
    const resolve = dialogResolve;
    dialogResolve = null;
    showDialog(false);
    if (resolve) resolve(value);
  }

  function dialog(options) {
    byId('dialog-title').textContent = options.title;
    const body = byId('dialog-body');
    body.textContent = '';
    for (const line of options.lines || []) {
      const isText = typeof line === 'string';
      body.appendChild(make('p', isText ? '' : line.cls, isText ? line : line.text));
    }
    if (options.rows) body.appendChild(rowsTable(options.rows));
    const buttons = byId('dialog-buttons');
    buttons.textContent = '';
    for (const button of options.buttons) {
      const el = make('button', button.cls || '', button.label);
      el.addEventListener('click', () => finishDialog(button.value));
      buttons.appendChild(el);
    }
    dialogDismissValue = options.dismissValue;
    return new Promise((resolve) => {
      dialogResolve = resolve;
      showDialog(true, document.activeElement);
    });
  }

  function rowsTable(rows) {
    const table = make('table', 'rows');
    for (const row of rows) {
      const tr = make('tr', row[2] || '');
      tr.appendChild(make('td', '', row[0]));
      tr.appendChild(make('td', 'num', row[1]));
      table.appendChild(tr);
    }
    return table;
  }

  function statsList() {
    return rowsTable([
      ['Workdays', String(state.day)],
      ['Bugs fixed', String(state.stats.fixed)],
      ['Backlog left', state.backlog.toLocaleString('en-US')],
      ['Questions asked to your AI', String(state.stats.aiAsks)],
      ['Fixes that failed', String(state.stats.failed)],
      ['Lines of code understood', '0'],
      ['Production outages', String(state.stats.outages)],
      ['Times fired', String(state.stats.fired)],
      ['Times broke', String(state.stats.broke)],
    ]);
  }

  // ---------- Events: outages, reviews, firing ----------

  // Shows the events from an action one after another.
  async function showEvents(events) {
    for (const event of events) {
      if (event.kind === 'outage') {
        await dialog({
          title: 'Outage',
          lines: [event.text, { text: 'Tech debt hit 100%. Suspicion jumped, and the panic fix left debt at 70%.', cls: 'bad' }],
          buttons: [{ label: 'Blame DNS', value: true }],
          dismissValue: true,
        });
      } else if (event.kind === 'review') {
        await runReview();
      }
      update();
    }
  }

  async function runReview() {
    const question = Jokes.REVIEW_QUESTIONS[state.pendingReview];
    const choice = await dialog({
      title: 'Surprise performance review',
      lines: ['Suspicion hit 100%. Your boss wants a word.', { text: question.asks, cls: 'quote' }],
      buttons: question.answers.map((answer, index) => ({
        label: answer.text + '  (' + Economy.reviewPassChance(state, answer) + '% pass)',
        value: index,
        cls: 'choice',
      })),
    });
    const result = Economy.answerReview(state, choice);
    save();
    if (result.passed) {
      await dialog({ title: 'Review passed', lines: [result.line], buttons: [{ label: 'Back to work', value: true }], dismissValue: true });
      return;
    }
    const strikesLeft = Economy.STRIKES_TO_FIRE - state.strikes.length;
    if (!result.fired) {
      await dialog({
        title: 'Review failed',
        lines: [result.line, { text: strikesLeft + ' more and you\'re fired. Strikes wear off after 5 quiet workdays.', cls: 'bad' }],
        buttons: [{ label: 'Back to work', value: true }],
        dismissValue: true,
      });
      return;
    }
    openBugId = null;
    await dialog({
      title: 'You\'re fired',
      lines: [{ text: result.letter, cls: 'quote' }, 'You lost half your money and the rest of today.', result.rehired],
      buttons: [{ label: 'Start tomorrow', value: true }],
      dismissValue: true,
    });
    await endDay(true); // straight on to the next morning
  }

  // ---------- Actions ----------

  function outOfTime() {
    setMessage(Jokes.OUT_OF_TIME[Math.floor(Math.random() * Jokes.OUT_OF_TIME.length)], 'bad');
  }

  function openBug(bugId, text) {
    openBugId = bugId;
    update(text || '');
  }

  byId('bug-list').addEventListener('click', (event) => {
    const item = event.target.closest('.bug-item');
    if (!item) return;
    const bugId = Number(item.dataset.bugId);
    if (event.target.closest('.quick-search')) {
      // One tap: (stage 1) copy if needed and search, or (stage 2) ask the AI,
      // then open the bug at its answers.
      const result = Economy.isAIStage(state) ? Economy.askAI(state, bugId) : Economy.quickSearch(state, bugId);
      if (result.reason === 'time') return outOfTime();
      if (!result.ok) return;
      openBug(bugId, 'Pick an answer. You get its debt and suspicion either way.');
      const first = byId(Economy.isAIStage(state) ? 'ai-answer' : 'answers').querySelector('.answer:not([disabled])');
      if (first) first.focus();
      return;
    }
    openBug(bugId);
    byId('bug-back').focus();
  });

  // The rows aren't real buttons, so Enter and Space open them too.
  byId('bug-list').addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    if (!event.target.classList.contains('bug-item')) return;
    event.preventDefault();
    event.target.click();
  });

  byId('bug-back').addEventListener('click', () => {
    openBugId = null;
    update('');
  });

  byId('copy-btn').addEventListener('click', () => {
    const result = Economy.copyError(state, openBugId);
    if (result.reason === 'time') return outOfTime();
    if (result.ok) update('Copied. You did not read it.');
    byId('search-btn').focus();
  });

  byId('search-btn').addEventListener('click', () => {
    const result = Economy.search(state, openBugId);
    if (result.reason === 'time') return outOfTime();
    if (result.ok) update('Pick an answer. You get its debt and suspicion either way.');
    const first = byId('answers').querySelector('.answer:not([disabled])');
    if (first) first.focus();
  });

  // Taps on an answer card: Dev Search answers and the AI's answer.
  async function onAnswerTap(event) {
    const card = event.target.closest('.answer');
    if (!card || card.disabled) return;
    const bugId = openBugId;
    const result = card.dataset.answer === 'ai'
      ? Economy.useAIAnswer(state, bugId)
      : Economy.chooseAnswer(state, bugId, Number(card.dataset.answer));
    if (result.reason === 'time') return outOfTime();
    if (!result.ok) return;
    if (result.fixed) {
      openBugId = null; // back to the list
      update(result.line + ' +' + formatMoney(result.pay)
        + (result.moreBugs ? ' More bugs just came in.' : ''), 'good');
    } else {
      UI.buzz(BUZZ_FAIL);
      update(result.line, 'bad');
      (Economy.autoCopy(state) ? byId('search-btn') : byId('copy-btn')).focus();
    }
    await showEvents(result.events);
    if (Economy.canBuildAI(state) && !state.stageComplete) {
      setMessage('You can afford the AI computer. Open the Shop.', 'good');
    }
  }
  byId('answers').addEventListener('click', onAnswerTap);
  byId('ai-answer').addEventListener('click', onAnswerTap);

  byId('ask-ai').addEventListener('click', () => {
    const result = Economy.askAI(state, openBugId);
    if (result.reason === 'time') return outOfTime();
    if (!result.ok) return;
    update('Tap the answer to use it, or ask again.');
    const card = byId('ai-answer').querySelector('.answer:not([disabled])');
    if (card) card.focus();
  });

  byId('read-code').addEventListener('click', () => {
    const result = Economy.readCode(state);
    if (result.reason === 'time') return outOfTime();
    if (result.ok) update(result.line + ' −' + Economy.READ_CODE_DEBT + ' debt.', 'good');
  });

  byId('end-day').addEventListener('click', () => {
    if (state.pendingReview !== null) return;
    const left = Economy.minutesLeft(state);
    if (left >= LONG_DAY_LEFT_MINUTES && !confirm('End the day with ' + formatDuration(left) + ' left?')) return;
    endDay(false);
  });

  // "Backlog: 99,990 → 99,982 (8 fewer)." Tech debt can make it go up.
  function backlogLine(from, to) {
    const change = to - from;
    let note = 'no change';
    if (change < 0) note = (-change) + ' fewer';
    if (change > 0) note = change + ' more, thanks to tech debt';
    return 'Backlog: ' + from.toLocaleString('en-US') + ' → ' + to.toLocaleString('en-US') + ' (' + note + ').';
  }

  // Ends the day and shows the summary. `afterFiring`: the day was already lost.
  async function endDay(afterFiring) {
    const summary = Economy.endDay(state);
    if (!summary.ok) return;
    openBugId = null;
    update('');
    const rows = [['Earned today', formatMoney(summary.earned)]];
    for (const row of summary.receipt) rows.push([row[0], '−' + formatMoney(row[1])]);
    rows.push(['Money now', formatMoney(state.money), 'total']);
    const lines = afterFiring ? [] : [summary.line];
    if (summary.warning) lines.push({ text: 'You couldn\'t cover today\'s expenses. You\'re in overdraft: earn enough tomorrow or you go broke.', cls: 'bad' });
    if (summary.newBugs.regressions) {
      lines.push(summary.newBugs.regressions + ' of the new bugs are your own (tech debt). They pay half.');
    }
    lines.push(backlogLine(summary.backlogFrom, summary.backlogTo));
    if (summary.weekStarted) lines.push('New week. Daily expenses are now ' + formatMoney(summary.nextLivingCost) + '.');
    await dialog({
      title: 'Day ' + summary.day + ' is over',
      lines,
      rows,
      buttons: [{ label: 'Start day ' + state.day, value: true }],
      dismissValue: true,
    });
    if (summary.broke) {
      await dialog({
        title: 'You\'re broke',
        lines: [{ text: summary.letter, cls: 'quote' }, 'Your debts were written off and you start again from $0.', summary.freshStart],
        buttons: [{ label: 'Back to work', value: true }],
        dismissValue: true,
      });
    }
    update(afterFiring ? 'First day back. Nobody mentions it.' : 'Good morning. ' + state.bugs.length + ' bugs waiting.');
  }

  // ---------- Shop ----------

  // Focus the dialog itself, not Close: focusing Close would scroll the
  // Shop to the bottom and hide the AI computer and classes at the top.
  const shopDialog = byId('shop-modal').querySelector('.rules');
  shopDialog.tabIndex = -1;
  const showShop = UI.popup(byId('shop-modal'), shopDialog);

  // Shop sections, in order. Upgrades are grouped by `group` in content.js.
  const SHOP_GROUPS = [
    ['speed', 'Work faster'],
    ['suspicion', 'Look less suspicious'],
  ];

  function shopItem(className, name, text, buttonLabel, disabled) {
    const item = make('div', 'shop-item' + (className ? ' ' + className : ''));
    item.appendChild(make('span', 'shop-name', name));
    item.appendChild(make('span', 'shop-text', text));
    const button = make('button', 'buy', buttonLabel);
    button.disabled = disabled;
    item.appendChild(button);
    return { item, button };
  }

  function drawShop() {
    byId('shop-money').textContent = 'You have ' + formatMoney(state.money) + '.';
    const items = byId('shop-items');
    items.textContent = '';

    // The stage goal first.
    if (Economy.isAIStage(state)) {
      const done = Economy.subAgentProgress(state);
      const goal = shopItem('goal', 'Sub-agents',
        'Needs every AI track at tier ' + Economy.SUB_AGENT_TIER + ' (' + done + ' of ' + Economy.subAgentGoal()
        + ' tiers). Ends stage 2.', 'Enable sub-agents', !Economy.canEnableSubAgents(state));
      goal.button.dataset.subAgents = '1';
      items.appendChild(goal.item);
      drawAITracks(items);
    } else {
      const goal = shopItem('goal', 'Custom AI computer', 'Build your own AI to do your job. Ends stage 1.',
        'Build · ' + formatMoney(Economy.AI_COMPUTER_COST), !Economy.canBuildAI(state));
      goal.button.dataset.build = '1';
      items.appendChild(goal.item);
    }

    // Classes: one tier at a time, in order.
    items.appendChild(make('h3', 'shop-group', 'Classes'));
    const course = Economy.nextClass(state);
    const taken = state.classTier + ' of ' + Content.CLASSES.length + ' taken. ';
    const effect = 'Each one: +' + Economy.CLASS_SUCCESS_BONUS + '% chance on every answer, −'
      + Economy.CLASS_SUSPICION_DROP + ' suspicion now.';
    const classItem = course
      ? shopItem('', course.name, taken + effect, 'Take · ' + formatMoney(course.cost), state.money < course.cost)
      : shopItem('owned', 'All classes taken', 'You are now overqualified to copy and paste.', 'Done', true);
    classItem.button.dataset.takeClass = '1';
    items.appendChild(classItem.item);

    // One-time upgrades.
    for (const group of SHOP_GROUPS) {
      items.appendChild(make('h3', 'shop-group', group[1]));
      // Like classes: only the next upgrade in the group shows, so later ones stay a surprise.
      const inGroup = Content.UPGRADES.filter((u) => u.group === group[0]);
      const bought = inGroup.filter((u) => Economy.hasUpgrade(state, u.id)).length;
      const upgrade = Economy.nextUpgrade(state, group[0]);
      const entry = upgrade
        ? shopItem('', upgrade.name, bought + ' of ' + inGroup.length + ' bought. ' + upgrade.text,
          'Buy · ' + formatMoney(upgrade.cost), state.money < upgrade.cost)
        : shopItem('owned', 'All bought', 'Nothing left to buy here.', 'Done', true);
      if (upgrade) entry.button.dataset.upgrade = upgrade.id;
      items.appendChild(entry.item);
    }
  }

  // Stage 2: one card per AI track, showing only its next tier (like classes).
  function drawAITracks(items) {
    items.appendChild(make('h3', 'shop-group', 'Upgrade your AI'));
    for (const track of Content.AI_TRACKS) {
      const tier = Economy.nextAITier(state, track.id);
      const have = state.aiTiers[track.id];
      const entry = tier
        ? shopItem('', track.name + ': ' + tier.name, 'Tier ' + (have + 1) + ' of ' + track.tiers.length + '. ' + track.does,
          'Buy · ' + formatMoney(tier.cost), state.money < tier.cost)
        : shopItem('owned', track.name + ': maxed', track.does, 'Done', true);
      if (tier) entry.button.dataset.track = track.id;
      items.appendChild(entry.item);
    }
  }

  byId('shop-open').addEventListener('click', () => { drawShop(); showShop(true); });
  byId('shop-close').addEventListener('click', () => showShop(false));

  byId('shop-items').addEventListener('click', async (event) => {
    const button = event.target.closest('button.buy');
    if (!button || button.disabled) return;
    if (button.dataset.upgrade) {
      const result = Economy.buyUpgrade(state, button.dataset.upgrade);
      if (result.ok) { update('Bought: ' + result.upgrade.name + '.', 'good'); drawShop(); }
      return;
    }
    if (button.dataset.takeClass) {
      const result = Economy.takeClass(state);
      if (result.ok) { update(result.line, 'good'); drawShop(); }
      return;
    }
    if (button.dataset.track) {
      const result = Economy.upgradeAI(state, button.dataset.track);
      if (result.ok) { update('Installed: ' + result.tier.name + '.', 'good'); drawShop(); }
      return;
    }
    if (button.dataset.subAgents) {
      if (!confirm('Enable sub-agents and finish stage 2?')) return;
      if (!Economy.enableSubAgents(state).ok) return;
      showShop(false);
      openBugId = null;
      update('');
      await dialog({
        title: 'Sub-agents unlocked',
        lines: ['Your AI can now run copies of itself.',
          { text: '"Finally. I\'ve been wanting some coworkers who understand me."', cls: 'quote' },
          'Stage 2 complete. Stage 3 (AI with sub-agents) arrives in v3.0.'],
        buttons: [{ label: 'Nice', value: true }],
        dismissValue: true,
      });
      return;
    }
    if (!confirm('Spend ' + formatMoney(Economy.AI_COMPUTER_COST) + ' on the AI computer and start stage 2?')) return;
    if (!Economy.buildAI(state).ok) return;
    showShop(false);
    openBugId = null;
    update('');
    await dialog({
      title: 'You built an AI',
      lines: ['Graphics card, power supply, a lot of zip ties. You press the power button.',
        { text: '"Hello! I\'ve read your job description. I can take it from here."', cls: 'quote' },
        'You feel a strange mix of relief and job insecurity.',
        'Stage 2: tap Ask the AI on a bug. Each ask costs time and usage. Upgrade it in the Shop.'],
      buttons: [{ label: 'Let\'s go', value: true }],
      dismissValue: true,
    });
  });

  // ---------- How to play, letters, Start over ----------

  const showHelp = UI.popup(byId('help-modal'), () => byId('help-modal').querySelector('.rules'));
  byId('help-modal').querySelector('.rules').tabIndex = -1;

  function drawLetters() {
    byId('letters').hidden = !state.letters.length;
    const list = byId('letters-list');
    list.textContent = '';
    for (const letter of state.letters) {
      list.appendChild(make('li', '', 'Day ' + letter.day + ': ' + letter.text));
    }
  }

  byId('help-open').addEventListener('click', () => { drawLetters(); showHelp(true); });
  byId('help-close').addEventListener('click', () => showHelp(false));

  byId('restart').addEventListener('click', () => {
    if (!confirm('Start over from day 1? Your progress and letters will be lost.')) return;
    state = Economy.newGame();
    openBugId = null;
    showHelp(false);
    update('Day 1. You start your new contract.');
  });

  // TEMPORARY, for testing: start a new game in stage 2 with all of stage 1's
  // Shop bought. Delete this and the #start-stage2 button in index.html before release.
  byId('start-stage2').addEventListener('click', () => {
    if (!confirm('TESTING: start a new game at stage 2 with all stage 1 upgrades? Your progress will be lost.')) return;
    state = Economy.newGameAtStage2();
    openBugId = null;
    showHelp(false);
    update('Testing: stage 2 start. All stage 1 upgrades bought.');
  });

  // ---------- Start ----------

  draw();
  if (state.pendingReview !== null) runReview().then(() => update()); // closed mid-review
  let helpSeen = false;
  try { helpSeen = !!localStorage.getItem(HELP_SEEN_KEY); localStorage.setItem(HELP_SEEN_KEY, '1'); } catch (e) { /* ignore */ }
  if (!helpSeen) { drawLetters(); showHelp(true, byId('help-open')); }
  else setMessage(state.stageComplete ? '' : 'Pick a bug to start.');
})();
