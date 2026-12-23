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

  // Big numbers get a name instead of 20 digits: "4.61 quintillion".
  const BIG_NAMES = ['million', 'billion', 'trillion', 'quadrillion', 'quintillion', 'sextillion',
    'septillion', 'octillion', 'nonillion', 'decillion'];
  function formatBig(n) {
    const size = Math.abs(n);
    if (size < 1e6) return Math.round(n).toLocaleString('en-US');
    const group = Math.floor(Math.log10(size) / 3) - 2;   // 0 = million, 1 = billion…
    if (group >= BIG_NAMES.length) return n.toExponential(2);
    const scaled = n / Math.pow(1000, group + 2);
    return (Math.abs(scaled) >= 100 ? scaled.toFixed(0) : scaled.toPrecision(3)) + ' ' + BIG_NAMES[group];
  }

  // Short names for tight spots (the top bar, stage 3's stats): "320 Qa".
  const SHORT_NAMES = ['M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
  function formatShort(n) {
    const long = formatBig(n);
    const index = BIG_NAMES.indexOf(long.split(' ')[1]);
    return index === -1 ? long : long.split(' ')[0] + ' ' + SHORT_NAMES[index];
  }

  function formatMoney(amount, short) {
    const text = '$' + (short ? formatShort : formatBig)(Math.abs(amount));
    return amount < 0 ? '-' + text : text;
  }
  const formatCount = (n) => formatBig(n);

  // The backlog, exactly, with commas: "9,223,372,036,854,775,807".
  const withCommas = (digits) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const backlogText = (change) => withCommas(Economy.backlogDigits(change));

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

  // Warning level for tech debt: amber from 50%, red from 75%.
  const meterLevel = (value) => (value >= 75 ? 'high' : value >= 50 ? 'mid' : '');

  function drawStatus() {
    byId('day').textContent = 'Day ' + state.day + ' · Week ' + Economy.weekOf(state.day);
    byId('clock').textContent = formatClock(Economy.clockMinute(state));
    const money = byId('money');
    money.textContent = formatMoney(state.money, true); // short, so it fits the top bar
    money.classList.toggle('negative', state.money < 0);

    if (Economy.isStage3(state)) {
      // Stage 3: the workday runs in real time.
      byId('clock').textContent = state.stageComplete ? 'Done' : state.s3.running ? 'Running' : 'Paused';
      const secondsLeft = Math.ceil(Economy.DAY_SECONDS - state.s3.dayElapsed);
      setMeter('time-meter', secondsLeft / Economy.DAY_SECONDS, secondsLeft + ' s left', '');
    } else {
      const left = Economy.minutesLeft(state);
      setMeter('time-meter', left / Economy.WORKDAY_MINUTES, formatDuration(left) + ' left', left < 60 ? 'mid' : '');
    }
    setMeter('debt-meter', state.debt / Economy.METER_MAX, Math.round(state.debt) + '%', meterLevel(state.debt));
    // The whole game's goal: the bar fills as the backlog is cleared.
    setMeter('backlog-meter', Math.max(0, -state.backlogChange) / Economy.BACKLOG_START,
      backlogText(state.backlogChange) + ' left', state.backlogChange > 0 ? 'high' : '');

    byId('goal-meter').hidden = Economy.isStage3(state); // stage 3's goal is the backlog itself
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
        // Stage 2 asks the AI, unless today's asks are used up: then it's Dev Search.
        const aiStage = Economy.isAIStage(state) && Economy.canAsk(state);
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
    const asksLeft = Economy.aiAsksLeft(state);
    ask.disabled = !asksLeft;
    ask.textContent = (bug.aiAnswer ? 'Ask again' : 'Ask the AI') + ' · '
      + formatDuration(Economy.aiAskMinutes(state)) + ' · ' + asksLeft + ' left today';
    // Out of asks (rate limit): back to the manual way until tomorrow.
    byId('or-search').textContent = asksLeft
      ? 'Or search Dev Search yourself:'
      : 'Rate limited until tomorrow. Back to the manual way:';
    byId('or-search').classList.toggle('bad', !asksLeft);
    const box = byId('ai-answer');
    box.textContent = '';
    if (bug.aiAnswer) box.appendChild(drawAnswer(bug, bug.aiAnswer, 'ai'));
  }

  // The ending: the backlog is clear. You do nothing, and get paid anyway.
  function drawCompleteView() {
    const view = byId('complete-view');
    view.textContent = '';
    view.appendChild(make('h2', '', 'Backlog: 0'));
    view.appendChild(make('p', '', 'There is nothing left to fix. You do nothing at work, and the pay keeps coming.'));
    const nothing = make('button', 'hand-btn', 'Do nothing · +' + formatMoney(Economy.DO_NOTHING_PAY));
    nothing.id = 'do-nothing';
    view.appendChild(nothing);
    view.appendChild(statsList());
  }

  function drawActions() {
    const done = state.stageComplete;
    const stage3 = Economy.isStage3(state);
    // The middle button is the Skill tree in every stage. Stage 3 swaps the
    // others for Hire and Run / Pause.
    byId('read-code-label').textContent = stage3 ? 'Hire' : 'Read the code';
    byId('shop-label').textContent = 'Skill tree';
    byId('end-day-label').textContent = stage3 ? (state.s3.running ? 'Pause' : 'Run') : 'End day';
    byId('shop-open').disabled = done;
    const goalReady = Economy.canBuildAI(state) || Economy.canEnableSubAgents(state);
    let treeNote = nodeCount('buyable') + ' you can buy';
    if (Economy.canBuildAI(state)) treeNote = 'AI computer ready!';
    else if (Economy.canEnableSubAgents(state)) treeNote = 'Sub-agents ready!';
    byId('shop-note').textContent = treeNote;
    byId('shop-open').classList.toggle('highlight', goalReady);
    if (stage3) {
      byId('read-code').disabled = done;
      byId('read-code-note').textContent = 'Sub-agents';
      byId('end-day').disabled = done;
      byId('end-day-note').textContent = state.s3.running ? 'Days run on their own' : 'Start the workday';
      byId('end-day').classList.toggle('highlight', !state.s3.running && !done);
      return;
    }
    byId('end-day').classList.remove('highlight');
    const readMinutes = Economy.actionMinutes(state, 'readCode');
    byId('read-code').disabled = done || state.debt <= 0;
    byId('read-code-note').textContent = formatDuration(readMinutes) + ' · −' + Economy.READ_CODE_DEBT + ' debt';
    byId('end-day').disabled = done;
    byId('end-day-note').textContent = 'Go home';
  }

  function draw() {
    drawStatus();
    const bug = openBugId === null ? null : Economy.findBug(state, openBugId);
    if (!bug) openBugId = null;
    const stage3 = Economy.isStage3(state) && !state.stageComplete;
    byId('bug-list').hidden = !!bug || state.stageComplete || stage3;
    byId('bug-view').hidden = !bug || state.stageComplete || stage3;
    byId('s3-view').hidden = !stage3;
    byId('complete-view').hidden = !state.stageComplete;
    if (state.stageComplete) drawCompleteView();
    else if (stage3) drawStage3View();
    else if (bug) drawBugView(bug);
    else drawBugList();
    drawActions();
  }

  // Draws, saves, and sets the message (if given).
  // A random line from a list of jokes.
  const pickLine = (lines) => lines[Math.floor(Math.random() * lines.length)];

  function update(text, cls) {
    draw();
    save();
    if (text !== undefined) setMessage(text, cls);
  }

  // ---------- The pop-up for events ----------

  // Shows a pop-up and resolves with the value of the button pressed.
  //   title:   heading text
  //   lines:   paragraphs; a line can be a string or { text, cls }
  //   rows:    optional [[label, value], …] table (day summary, stats)
  //   buttons: [{ label, value, cls }]; the first is focused
  //   dismissValue: value for Escape / tapping outside / back. Leave it out for
  //            pop-ups that need an answer.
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
      // Optional 4th item: the row can be tapped to explain itself.
      if (row[3]) {
        tr.classList.add('tappable');
        tr.dataset.explain = row[3];
        tr.setAttribute('role', 'button');
        tr.tabIndex = 0;
      }
      table.appendChild(tr);
    }
    return table;
  }

  function statsList() {
    return rowsTable([
      ['Workdays', String(state.day)],
      ['Bugs fixed', formatCount(state.stats.fixed)],
      ['Backlog left', backlogText(state.backlogChange)],
      ['Questions asked to your AI', String(state.stats.aiAsks)],
      ['Fixes that failed', String(state.stats.failed)],
      ['Lines of code understood', '0'],
      ['Production outages', String(state.stats.outages)],
    ].concat(Economy.isStage3(state) ? [
      ['Bugs your sub-agents fixed', formatCount(state.s3.fixedByAgents)],
      ['Bugs you fixed by hand in stage 3', formatCount(state.s3.fixedByHand)],
      ['Bugs your tech debt created', formatCount(state.s3.bugsCreated)],
      ['Times you did nothing', String(state.stats.nothingDone || 0)],
    ] : []));
  }

  // ---------- Events: outages ----------

  // Shows the events from an action one after another.
  async function showEvents(events) {
    for (const event of events) {
      if (event.kind === 'outage') {
        await dialog({
          title: 'Outage',
          lines: [event.text, { text: 'Tech debt hit 100%. The panic fix took ' + formatDuration(Economy.OUTAGE_MINUTES)
            + ' of your day, added bugs to the backlog, and left debt at 70%.', cls: 'bad' }],
          buttons: [{ label: 'Blame DNS', value: true }],
          dismissValue: true,
        });
      }
      update();
    }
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
      const useAI = Economy.isAIStage(state) && Economy.canAsk(state);
      const result = useAI ? Economy.askAI(state, bugId) : Economy.quickSearch(state, bugId);
      if (result.reason === 'time') return outOfTime();
      if (!result.ok) return;
      openBug(bugId, 'Pick an answer. You get its tech debt either way.');
      const first = byId(useAI ? 'ai-answer' : 'answers').querySelector('.answer:not([disabled])');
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
    if (result.ok) update('Pick an answer. You get its tech debt either way.');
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
      setMessage('You can afford the AI computer. Open the Skill tree.', 'good');
    }
  }
  byId('answers').addEventListener('click', onAnswerTap);
  byId('ai-answer').addEventListener('click', onAnswerTap);

  byId('ask-ai').addEventListener('click', () => {
    const result = Economy.askAI(state, openBugId);
    if (result.reason === 'time') return outOfTime();
    if (!result.ok) return;
    // The last ask of the day gets a rate-limit joke instead.
    update(result.asksLeft
      ? result.usageLabel + '. ' + result.asksLeft + ' asks left today.'
      : 'That was your last ask today. ' + pickLine(Jokes.RATE_LIMITED), result.asksLeft ? '' : 'bad');
    const card = byId('ai-answer').querySelector('.answer:not([disabled])');
    if (card) card.focus();
  });

  byId('read-code').addEventListener('click', () => {
    if (Economy.isStage3(state)) { drawHire(); showHire(true); return; }
    const result = Economy.readCode(state);
    if (result.reason === 'time') return outOfTime();
    if (result.ok) update(result.line + ' −' + Economy.READ_CODE_DEBT + ' debt.', 'good');
  });

  byId('end-day').addEventListener('click', () => {
    if (Economy.isStage3(state)) {
      Economy.setRunning(state, !state.s3.running);
      update(state.s3.running ? 'Running. Past the daily request limit, agents sit idle.' : 'Paused.');
      return;
    }
    const left = Economy.minutesLeft(state);
    if (left >= LONG_DAY_LEFT_MINUTES && !confirm('End the day with ' + formatDuration(left) + ' left?')) return;
    endDay();
  });

  // "Backlog: 9,223,…,807 → 9,223,…,799 (8 fewer)." Tech debt can make it go up,
  // past the biggest number a 64-bit integer can hold.
  function backlogLine(from, to) {
    const change = to - from;
    let note = 'no change';
    if (change < 0) note = formatCount(-change) + ' fewer';
    if (change > 0) note = formatCount(change) + ' more, thanks to tech debt';
    const overflow = to > 0 ? ' That\'s more than a 64-bit number can hold. Somewhere, a server weeps.' : '';
    return 'Backlog: ' + backlogText(from) + ' → ' + backlogText(to) + ' (' + note + ').' + overflow;
  }

  // Ends the day and shows the summary.
  async function endDay() {
    const summary = Economy.endDay(state);
    if (!summary.ok) return;
    openBugId = null;
    update('');
    const rows = [['Earned today', formatMoney(summary.earned)], ['Money now', formatMoney(state.money), 'total']];
    const lines = [summary.line];
    if (summary.newBugs.regressions) {
      lines.push(summary.newBugs.regressions + ' of the new bugs are your own (tech debt). They pay half.');
    }
    lines.push(backlogLine(summary.changeFrom, summary.changeTo));
    await dialog({
      title: 'Day ' + summary.day + ' is over',
      lines,
      rows,
      buttons: [{ label: 'Start day ' + state.day, value: true }],
      dismissValue: true,
    });
    update('Good morning. ' + state.bugs.length + ' bugs waiting.');
  }

  // ---------- Skill tree (all stages) ----------
  // One tree replaces the old Shop. Stage 1: Classes, Work faster and the AI
  // computer. Stage 2 adds the AI's Speed, Efficiency and Accuracy, and the
  // Sub-agents node (tier 3 in Speed and Accuracy). Stage 3 shows only its big tree.
  // In stage 1 and 2 branches, only owned skills and the next one show; the
  // rest are "???" so they stay a surprise.

  // A card in the Hire menu (stage 3).
  function shopItem(className, name, text, buttonLabel, disabled) {
    const item = make('div', 'shop-item' + (className ? ' ' + className : ''));
    item.appendChild(make('span', 'shop-name', name));
    item.appendChild(make('span', 'shop-text', text));
    const button = make('button', 'buy', buttonLabel);
    button.disabled = disabled;
    item.appendChild(button);
    return { item, button };
  }

  const skillsDialog = byId('skills-modal').querySelector('.rules');
  const showSkills = UI.popup(byId('skills-modal'), skillsDialog);
  byId('skills-close').addEventListener('click', () => showSkills(false));

  // A skill node: `status` is owned, buyable, saving (not enough money),
  // locked (needs something first) or hidden (a future surprise).
  function skillNode(kind, id, name, text, cost, status, lockedText) {
    return { kind, id, name, text, cost, status, lockedText };
  }
  const affordStatus = (cost) => (state.money >= cost ? 'buyable' : 'saving');

  // A branch bought in order: owned ones, then the next, then hidden ones.
  function orderedChain(kind, items, ownedCount, idOf, textOf) {
    return items.map((item, index) => {
      if (index < ownedCount) return skillNode(kind, idOf(item, index), item.name, textOf(item), item.cost, 'owned');
      if (index === ownedCount) return skillNode(kind, idOf(item, index), item.name, textOf(item), item.cost, affordStatus(item.cost));
      return skillNode(kind, '', '???', 'Buy the one before it to see this.', item.cost, 'hidden');
    });
  }

  function stage1Section() {
    const classes = orderedChain('class', Content.CLASSES, state.classTier, (item, i) => String(i),
      () => '+' + Economy.CLASS_SUCCESS_BONUS + '% chance on every answer.');
    const speed = Content.UPGRADES.filter((u) => u.group === 'speed');
    const bought = speed.filter((u) => Economy.hasUpgrade(state, u.id)).length;
    const faster = orderedChain('upgrade', speed, bought, (item) => item.id, (item) => item.text);
    const goal = skillNode('build', 'ai-computer', 'Custom AI computer', 'Build your own AI to do your job. Starts stage 2.',
      Economy.AI_COMPUTER_COST, state.stage >= 2 ? 'owned' : affordStatus(Economy.AI_COMPUTER_COST));
    const root = skillNode('', '', 'Initial commit', 'Day 1. You can\'t code. You have a laptop and a search engine.', 0, 'owned');
    return { title: 'Stage 1: by hand', root, branches: [['Classes', classes], ['Work faster', faster]], goal };
  }

  function stage2Section() {
    const branches = Content.AI_TRACKS.map((track) => [track.name,
      orderedChain('track', track.tiers, state.aiTiers[track.id], () => track.id, () => track.does)]);
    const done = Economy.subAgentProgress(state);
    let status = 'locked';
    if (state.stage >= 3) status = 'owned';
    else if (Economy.canEnableSubAgents(state)) status = 'buyable';
    const goal = skillNode('subagents', 'sub-agents', 'Sub-agents',
      'Your AI runs copies of itself. Starts stage 3 and opens the bigger tree.', 0, status,
      'needs tier ' + Economy.SUB_AGENT_TIER + ' in Speed and Accuracy (' + done + ' of ' + Economy.subAgentGoal() + ')');
    const root = skillNode('', '', 'AI online', 'Your custom AI computer is built. It says it read your job description.', 0, 'owned');
    return { title: 'Stage 2: your AI', root, branches, goal };
  }

  // Stage 3's branches are 24 skills long, so each shows a summary of what's
  // owned, the next skill, and how many are still hidden, plus its endless skills.
  function stage3Section() {
    const branches = Content.SKILL_BRANCHES.map((branch) => {
      const skills = Content.SKILLS.filter((skill) => skill.branch === branch.id);
      const owned = skills.filter((skill) => Economy.hasSkill(state, skill.id));
      const nodes = [];
      if (owned.length) {
        nodes.push(skillNode('summary', '', owned.length + ' of ' + skills.length + ' owned',
          'Latest: ' + owned[owned.length - 1].name + '. ' + branchTotal(branch.id, owned), 0, 'owned'));
      }
      const next = skills[owned.length];
      if (next) {
        const blocker = Economy.skillBlocker(state, next);
        nodes.push(skillNode('skill', next.id, next.name, next.text, next.cost, blocker === '' ? 'buyable' : 'saving'));
        const hidden = skills.length - owned.length - 1;
        if (hidden) nodes.push(skillNode('', '', '???', hidden + ' more in this branch.', 0, 'hidden'));
      }
      Content.ENDLESS_SKILLS.filter((skill) => skill.branch === branch.id).forEach((skill) => nodes.push(endlessNode(skill)));
      return [branch.name, nodes];
    });
    const rootSkill = Economy.skillById('root');
    const root = skillNode('', '', rootSkill.name, rootSkill.text + ' ' + rootSkill.joke, 0, 'owned');
    return { title: 'Stage 3: sub-agents', root, branches, goal: null };
  }

  // What a branch's owned skills add up to, in words.
  function branchTotal(branchId, owned) {
    const total = {};
    owned.forEach((skill) => Object.keys(skill.effect).forEach((key) => {
      total[key] = key === 'managerRank' ? Math.max(total[key] || 0, skill.effect[key]) : (total[key] === undefined ? 1 : total[key]) * skill.effect[key];
    }));
    const times = (n) => '×' + (n < 1000 ? String(+n.toPrecision(3)) : formatCount(n));
    if (branchId === 'throughput') return 'Bug fixers fix ' + times(total.fixMult) + '.';
    if (branchId === 'quality') {
      return (total.debtMult === 0 ? 'No tech debt added.' : 'Tech debt added ×' + (+total.debtMult.toPrecision(2)) + '.')
        + ' Cleanup ' + times(total.cleanMult) + '.';
    }
    if (branchId === 'scale') {
      const hires = ['Juniors', 'Seniors', '10x agents'][total.managerRank || 0];
      return 'Hiring agents hire ' + times(total.managerMult) + ' (' + hires + ').';
    }
    return 'Request limit ' + times(total.limitMult) + '.';
  }

  // An endless skill: no last level, each level costs more.
  function endlessNode(skill) {
    const level = Economy.endlessLevel(state, skill.id);
    const blocker = Economy.endlessBlocker(state, skill.id);
    let status = 'saving';
    if (blocker === 'locked') status = 'locked';
    else if (blocker === '') status = 'buyable';
    const name = skill.name + ' · level ' + level + ' (endless)';
    return skillNode('endless', skill.id, name, skill.text, Economy.endlessCost(state, skill.id), status,
      'needs ' + Economy.skillById(skill.needs).name);
  }

  // The sections you can see, current stage first. In stage 3 the stage 1
  // and 2 skills are gone from the tree: only the sub-agent tree is left.
  function skillSections() {
    if (Economy.isStage3(state)) return [stage3Section()];
    const sections = [stage1Section()];
    if (state.stage >= 2) sections.unshift(stage2Section());
    return sections;
  }

  const nodeCount = (status) => skillSections().reduce((sum, section) =>
    sum + section.branches.reduce((n, branch) => n + branch[1].filter((node) => node.status === status).length, 0)
    + (section.goal && section.goal.status === status ? 1 : 0), 0);

  // ---------- Drawing the tree: a git commit graph ----------
  // Each section is a graph: the root commit at the top, one lane (git branch)
  // per skill branch with its skills as commits, and the stage's goal at the
  // bottom where the lanes merge, like a release. Tap a commit to see it in
  // the panel below the graph; buy it from there.

  let selectedKey = null;   // which commit the panel shows: 's0-b1-n2', 's0-root', 's0-goal'

  // What the circle shows: owned ✓, buy now +, saving $, locked/hidden ?…
  function nodeGlyph(node) {
    if (node.kind === 'summary') return node.name.split(' ')[0];   // "12 of 24 owned" → 12
    if (node.kind === 'endless') return '∞';
    if (node.status === 'owned') return '✓';
    if (node.status === 'buyable') return '+';
    if (node.status === 'saving') return '$';
    if (node.status === 'locked') return '×';
    return '?';
  }

  // A short, stable fake commit hash for the panel (from the node's name).
  function fakeHash(text) {
    let hash = 7;
    for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
    return ('0000000' + hash.toString(16)).slice(-7);
  }

  // Lane names in git style: "Work faster" → "feat/work-faster".
  const laneName = (name) => 'feat/' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

  function commitButton(node, key, laneIndex, extraClass) {
    const wrap = make('div', 'commit ' + node.status + (extraClass ? ' ' + extraClass : ''));
    wrap.style.setProperty('--lane', 'var(--lane-' + (laneIndex % 4) + ')');
    const dot = make('button', 'commit-dot', nodeGlyph(node));
    dot.dataset.key = key;
    dot.dataset.kind = node.kind;     // what it is, for tests and debugging
    dot.dataset.id = node.id;
    dot.setAttribute('aria-label', node.name + ': ' + node.status);
    dot.setAttribute('aria-pressed', String(key === selectedKey));
    if (key === selectedKey) wrap.classList.add('selected');
    wrap.appendChild(dot);
    wrap.appendChild(make('span', 'commit-label', node.name));
    return wrap;
  }

  // Every node in the tree, by key, so the panel can find the selected one.
  function treeNodes() {
    const nodes = {};
    skillSections().forEach((section, s) => {
      nodes['s' + s + '-root'] = { node: section.root, lane: 'main' };
      section.branches.forEach((branch, b) => branch[1].forEach((node, n) => {
        nodes['s' + s + '-b' + b + '-n' + n] = { node, lane: laneName(branch[0]) };
      }));
      if (section.goal) nodes['s' + s + '-goal'] = { node: section.goal, lane: 'release' };
    });
    return nodes;
  }

  // First thing worth looking at: something you can buy, else something you're saving for.
  function defaultSelection(nodes) {
    const keys = Object.keys(nodes);
    const find = (status) => keys.find((key) => nodes[key].node.status === status);
    return find('buyable') || find('saving') || keys[0];
  }

  function drawSection(section, s) {
    const graph = make('div', 'git-graph');
    graph.style.setProperty('--lanes', section.branches.length);
    graph.appendChild(make('h3', 'skill-section', section.title));
    const stageNumber = section.title.split(':')[0].replace('Stage ', '');   // "Stage 2: your AI" → "2"
    graph.appendChild(make('p', 'git-command', '$ git log --graph stage-' + stageNumber));
    graph.appendChild(commitButton(section.root, 's' + s + '-root', 0, 'root'));
    graph.appendChild(make('div', 'git-fork'));   // the line the lanes branch off
    const lanes = make('div', 'git-lanes');
    section.branches.forEach((branch, b) => {
      const lane = make('div', 'git-lane');
      lane.style.setProperty('--lane', 'var(--lane-' + (b % 4) + ')');
      lane.appendChild(make('span', 'lane-name', laneName(branch[0])));
      branch[1].forEach((node, n) => lane.appendChild(commitButton(node, 's' + s + '-b' + b + '-n' + n, b)));
      lanes.appendChild(lane);
    });
    graph.appendChild(lanes);
    if (section.goal) {
      graph.appendChild(make('div', 'git-merge'));   // the lanes merge into the goal
      graph.appendChild(commitButton(section.goal, 's' + s + '-goal', 0, 'goal'));
    }
    return graph;
  }

  // The panel under the graph: the selected commit, with its Buy button.
  function drawDetail(nodes) {
    const panel = byId('skill-detail');
    panel.textContent = '';
    const entry = nodes[selectedKey];
    if (!entry) return;
    const node = entry.node;
    panel.appendChild(make('p', 'git-command', 'commit ' + fakeHash(node.name) + ' (' + entry.lane + ')'));
    panel.appendChild(make('p', 'skill-name', node.name));
    panel.appendChild(make('p', 'skill-text', node.text));
    if (!node.kind || node.kind === 'summary') return;   // the root and summaries can't be bought
    let label = 'Buy · ' + (node.cost ? formatMoney(node.cost) : 'Free');
    if (node.status === 'owned') label = 'Owned';
    else if (node.status === 'locked') label = 'Locked: ' + node.lockedText;
    else if (node.status === 'hidden') label = 'Buy the one before it first';
    else if (node.status === 'saving') label = 'Need ' + formatMoney(node.cost) + ' (you have ' + formatMoney(state.money) + ')';
    const buy = make('button', 'skill-buy ' + node.status, label);
    buy.dataset.kind = node.kind;
    buy.dataset.id = node.id;
    buy.disabled = node.status !== 'buyable';
    panel.appendChild(buy);
  }

  function drawSkillTree() {
    byId('skills-money').textContent = 'You have ' + formatMoney(state.money) + '. Tap a commit to see it.';
    const nodes = treeNodes();
    if (!nodes[selectedKey]) selectedKey = defaultSelection(nodes);
    const tree = byId('skill-tree');
    tree.textContent = '';
    skillSections().forEach((section, s) => tree.appendChild(drawSection(section, s)));
    drawDetail(nodes);
  }

  // Tap a commit: show it in the panel.
  byId('skill-tree').addEventListener('click', (event) => {
    const dot = event.target.closest('button.commit-dot');
    if (!dot) return;
    selectedKey = dot.dataset.key;
    drawSkillTree();
  });

  // Buy from the panel: each kind does what the old Shop did for that item.
  byId('skill-detail').addEventListener('click', (event) => {
    const button = event.target.closest('button.skill-buy');
    if (!button || button.disabled) return;
    buyNode(button.dataset.kind, button.dataset.id);
  });

  async function buyNode(kind, id) {
    let result = null;
    if (kind === 'class') {
      result = Economy.takeClass(state);
      if (result.ok) update(result.line, 'good');
    } else if (kind === 'upgrade') {
      result = Economy.buyUpgrade(state, id);
      if (result.ok) update('Bought: ' + result.upgrade.name + '.', 'good');
    } else if (kind === 'track') {
      result = Economy.upgradeAI(state, id);
      if (result.ok) update('Installed: ' + result.tier.name + '.', 'good');
    } else if (kind === 'skill') {
      result = Economy.buySkill(state, id);
      if (result.ok) update(result.skill.name + ': ' + result.skill.joke, 'good');
    } else if (kind === 'endless') {
      result = Economy.buyEndless(state, id);
      if (result.ok) update(result.skill.name + ' level ' + result.level + ': ' + result.skill.joke, 'good');
    } else if (kind === 'build') {
      return buildAIComputer();
    } else if (kind === 'subagents') {
      return startSubAgents();
    }
    // After buying, move the panel to what's next (the bought one's neighbour).
    selectedKey = null;
    drawSkillTree();
  }

  byId('shop-open').addEventListener('click', () => { drawSkillTree(); showSkills(true); });

  // Stage 1's goal node: build the AI computer, start stage 2.
  async function buildAIComputer() {
    if (!confirm('Spend ' + formatMoney(Economy.AI_COMPUTER_COST) + ' on the AI computer and start stage 2?')) return;
    if (!Economy.buildAI(state).ok) return;
    showSkills(false);
    openBugId = null;
    update('');
    await dialog({
      title: 'You built an AI',
      lines: ['Graphics card, power supply, a lot of zip ties. You press the power button.',
        { text: '"Hello! I\'ve read your job description. I can take it from here."', cls: 'quote' },
        'You feel a strange mix of relief and job insecurity.',
        'Stage 2: tap Ask the AI on a bug. Each ask costs time, and you get a few a day. Upgrade it in the Skill tree.'],
      buttons: [{ label: 'Let\'s go', value: true }],
      dismissValue: true,
    });
  }

  // Stage 2's goal node: sub-agents, start stage 3.
  async function startSubAgents() {
    if (!confirm('Enable sub-agents and start stage 3?')) return;
    if (!Economy.enableSubAgents(state).ok) return;
    showSkills(false);
    openBugId = null;
    update('');
    await dialog({
      title: 'Sub-agents unlocked',
      lines: ['Your AI can now run copies of itself. It hired two Intern agents to start.',
        { text: '"Finally. I\'ve been wanting some coworkers who understand me."', cls: 'quote' },
        'Stage 3: tap Run and the days run on their own. Hire more sub-agents, open the bigger Skill tree, and clear the backlog.'],
      buttons: [{ label: 'Let\'s go', value: true }],
      dismissValue: true,
    });
  }

  // ---------- How to play, Start over ----------

  const showHelp = UI.popup(byId('help-modal'), () => byId('help-modal').querySelector('.rules'));
  byId('help-modal').querySelector('.rules').tabIndex = -1;

  byId('help-open').addEventListener('click', () => showHelp(true));
  byId('help-close').addEventListener('click', () => showHelp(false));

  byId('restart').addEventListener('click', () => {
    if (!confirm('Start over from day 1? Your progress will be lost.')) return;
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

  // TEMPORARY, for testing: start a new game in stage 3. Delete this and the
  // #start-stage3 button in index.html before release.
  byId('start-stage3').addEventListener('click', () => {
    if (!confirm('TESTING: start a new game at stage 3? Your progress will be lost.')) return;
    state = Economy.newGameAtStage3();
    openBugId = null;
    showHelp(false);
    update('Testing: stage 3 start. Tap Run.');
  });

  // ---------- Stage 3 ----------

  // The stats redraw four times a second. When the rows are the same ones,
  // only their numbers change, so a row being tapped isn't replaced mid-tap.
  function drawStatsRows(container, rows) {
    const table = container.querySelector('table');
    const sameRows = table && table.rows.length === rows.length
      && rows.every((row, i) => table.rows[i].cells[0].textContent === row[0]);
    if (!sameRows) {
      container.textContent = '';
      container.appendChild(rowsTable(rows));
      return;
    }
    rows.forEach((row, i) => {
      const cell = table.rows[i].cells[1];
      if (cell.textContent !== row[1]) cell.textContent = row[1];
    });
  }

  function drawStage3View() {
    const team = Economy.teamPerDay(state);
    const share = Economy.workingShare(state);
    const debtChange = team.debt - team.cleans;
    drawStatsRows(byId('s3-stats'), [
      ['Bugs fixed a day ⓘ', formatShort(Economy.fixesPerDay(state)) + ' / ' + formatShort(Economy.maxFixesPerDay(state)) + ' max',
        '', 'debt'],
      ['Earned a day', formatMoney(Economy.fixesPerDay(state) * Economy.STAGE3_PAY, true)],
      ['AI requests a day', formatShort(team.requests) + ' / ' + formatShort(Economy.requestLimit(state))],
    ].concat(share < 1 ? [['Idle (rate limited)', Math.round((1 - share) * 100) + '%', 'bad']] : [], [
      ['Tech debt a day', (debtChange > 0 ? '+' : '−') + formatShort(Math.abs(debtChange))],
    ]));
    drawHandButton();
    const list = byId('s3-team');
    list.textContent = '';
    for (const type of Content.AGENT_TYPES) {
      const count = state.s3.agents[type.id];
      if (!count) continue;
      const li = make('li');
      li.appendChild(make('span', '', type.name));
      li.appendChild(make('span', 'count', '× ' + formatCount(count)));
      list.appendChild(li);
    }
    if (!list.children.length) list.appendChild(make('li', '', 'Nobody yet. Hire someone.'));
  }

  // Tapping "Bugs fixed a day" shows how tech debt turns the max into what's fixed.
  function explainDebt() {
    const max = Economy.maxFixesPerDay(state);
    const debt = Math.round(state.debt);
    const factor = Economy.debtFixFactor(state);
    const fixed = Economy.fixesPerDay(state);
    const regrowth = Economy.debtRegrowthPerFix(state);
    const slowPerPoint = Economy.DEBT_FIX_PENALTY * 100;            // % slower per point of debt
    const backPerPoint = Economy.DEBT_REGROWTH;                      // % of fixes that come back, per point
    dialog({
      title: 'Tech debt and bugs fixed',
      lines: [
        'Fixed a day = max × (1 − debt × ' + slowPerPoint + '%)',
        'Bugs back a day = fixed × debt × ' + backPerPoint + '%',
        'At ' + debt + '% debt, your team fixes ' + Math.round(factor * 100) + '% of its max, and '
          + Math.round(regrowth * 100) + ' in every 100 fixed bugs come back.',
      ],
      rows: [
        ['Max (no tech debt)', formatShort(max)],
        ['× (1 − ' + debt + ' × ' + slowPerPoint + '%) = × ' + (+factor.toFixed(2)), formatShort(fixed)],
        ['Bugs back (× ' + debt + ' × ' + backPerPoint + '%)', '+' + formatShort(fixed * regrowth)],
        ['Backlog cleared a day', formatShort(fixed * (1 - regrowth)), 'total'],
      ],
      buttons: [{ label: 'Got it', value: true }],
      dismissValue: true,
    });
  }
  function onStatsTap(event) {
    const row = event.target.closest('tr.tappable');
    if (!row || (event.type === 'keydown' && event.key !== 'Enter' && event.key !== ' ')) return;
    if (event.type === 'keydown') event.preventDefault();
    if (row.dataset.explain === 'debt') explainDebt();
  }
  byId('s3-stats').addEventListener('click', onStatsTap);
  byId('s3-stats').addEventListener('keydown', onStatsTap);

  // Fix a bug by hand: one tap, then a short cooldown shown as a fill.
  let handReadyAt = 0;
  function drawHandButton() {
    const button = byId('hand-btn');
    const wait = Math.max(0, handReadyAt - Date.now());
    byId('hand-label').textContent = 'Fix ' + (state.s3.handBug === 1 ? 'an ' : 'a ')
      + DIFFICULTY_NAMES[state.s3.handBug] + ' bug by hand · +' + formatMoney(Economy.handFixPay(state));
    button.querySelector('.hand-fill').style.width = Math.round(wait / (Economy.HAND_FIX_SECONDS * 1000) * 100) + '%';
  }
  byId('hand-btn').addEventListener('click', () => {
    if (Date.now() < handReadyAt) return;
    const result = Economy.fixByHand(state);
    if (!result.ok) return;
    handReadyAt = Date.now() + Economy.HAND_FIX_SECONDS * 1000;
    update(Jokes.FIX_WORKED[Math.floor(Math.random() * Jokes.FIX_WORKED.length)] + ' +' + formatMoney(result.pay), 'good');
    if (result.cleared) onCleared();
  });

  // The ending's button: do nothing, get paid.
  byId('complete-view').addEventListener('click', (event) => {
    if (!event.target.closest('#do-nothing')) return;
    const result = Economy.doNothing(state);
    if (result.ok) update('You did nothing. +' + formatMoney(result.pay) + '. Nobody noticed.', 'good');
  });

  // ---- Hire menu ----

  const hireDialog = byId('hire-modal').querySelector('.rules');
  const showHire = UI.popup(byId('hire-modal'), hireDialog);
  byId('hire-close').addEventListener('click', () => showHire(false));

  const HIRE_GROUPS = [['fix', 'Bug fixers'], ['clean', 'Code cleanup'], ['hire', 'Management']];

  function agentStats(type) {
    const effects = Economy.skillEffects(state);
    const usage = type.requests + ' request' + (type.requests > 1 ? 's' : '') + ' a day';
    if (type.role === 'fix') {
      const debt = type.debt * effects.debtMult;
      return 'Fixes ' + formatCount(type.fixes * effects.fixMult) + ' a day · +'
        + (debt >= 0.01 || debt === 0 ? +debt.toFixed(2) : +debt.toPrecision(1)) + ' debt · ' + usage;
    }
    if (type.role === 'clean') return '−' + formatCount(type.cleans * effects.cleanMult) + ' debt a day · ' + usage;
    const hires = Economy.teamPerDay(state).hireType;
    return 'Hires ' + formatCount(effects.managerMult) + ' ' + Economy.agentType(hires).name
      + (effects.managerMult >= 2 ? 's' : '') + ' a day · ' + usage;
  }

  function drawHire() {
    byId('hire-money').textContent = 'You have ' + formatMoney(state.money) + '.';
    const items = byId('hire-items');
    items.textContent = '';
    for (const group of HIRE_GROUPS) {
      items.appendChild(make('h3', 'shop-group', group[1]));
      for (const type of Content.AGENT_TYPES.filter((t) => t.role === group[0])) {
        const cost = Economy.agentCost(state, type.id);
        const entry = shopItem('', type.name + ' (you have ' + formatCount(state.s3.agents[type.id]) + ')',
          agentStats(type) + '. ' + type.joke, 'Hire · ' + formatMoney(cost), state.money < cost);
        entry.button.dataset.agent = type.id;
        entry.button.dataset.count = '1';
        entry.item.appendChild(batchButtons(type.id));
        items.appendChild(entry.item);
      }
    }
  }

  // Hire several at once: ×10, ×100 and Max, each with its total price.
  const BATCH_SIZES = [10, 100, 'max'];
  function batchButtons(typeId) {
    const row = make('div', 'hire-row');
    for (const size of BATCH_SIZES) {
      const quote = Economy.batchQuote(state, typeId, size);
      const label = size === 'max' ? 'Max (' + formatShort(quote.count) + ')' : '×' + size;
      const button = make('button', 'buy batch');
      button.appendChild(make('span', 'batch-count', label));
      button.appendChild(make('span', 'batch-price', quote.count ? formatMoney(quote.cost, true) : '$0'));
      button.dataset.agent = typeId;
      button.dataset.count = String(size);
      button.disabled = !quote.count || state.money < quote.cost;
      row.appendChild(button);
    }
    return row;
  }

  byId('hire-items').addEventListener('click', (event) => {
    const button = event.target.closest('button.buy');
    if (!button || button.disabled) return;
    const size = button.dataset.count === 'max' ? 'max' : Number(button.dataset.count);
    const result = Economy.hireAgents(state, button.dataset.agent, size);
    if (!result.ok) return;
    const who = result.count === 1 ? result.type.name : formatCount(result.count) + ' × ' + result.type.name;
    update('Hired: ' + who + ' for ' + formatMoney(result.cost) + '.', 'good');
    drawHire();
  });

  const lastSignatures = {};
  function redrawIfChanged(name, signature, drawFn) {
    if (lastSignatures[name] === signature) return;
    lastSignatures[name] = signature;
    drawFn();
  }
  // Redraw the Hire menu only when a count or what you can afford changes.
  const hireSignature = () => Content.AGENT_TYPES.map((type) =>
    state.s3.agents[type.id] + (state.money >= Economy.agentCost(state, type.id) ? 'y' : 'n')
    + BATCH_SIZES.map((size) => { const q = Economy.batchQuote(state, type.id, size); return state.money >= q.cost ? q.count : 0; }).join('.')).join(',');
  const skillSignature = () => skillSections().map((section) => section.branches.map((branch) =>
    branch[1].map((node) => node.status + node.name).join('')).join('|') + (section.goal ? section.goal.status : '')).join('/');

  // ---- The clock: runs stage 3 a few times a second ----

  const TICK_MS = 250;            // how often the screen moves stage 3 forward
  const SAVE_EVERY_MS = 2000;     // and how often it saves while running
  const MAX_TICK_SECONDS = 1;     // a slow or backgrounded tab never jumps ahead more than this
  let lastTick = Date.now();
  let lastSave = Date.now();

  function onCleared() {
    update('');
    dialog({
      title: 'The backlog is clear',
      lines: [withCommas(Economy.BACKLOG_START_TEXT) + ' bugs. Zero left.', { text: '"' + state.aiLine + '"', cls: 'quote' },
        'Your sub-agents keep the place running. You keep getting paid. You win.'],
      buttons: [{ label: 'Do nothing', value: true }],
      dismissValue: true,
    });
  }

  setInterval(() => {
    const now = Date.now();
    const seconds = Math.min(MAX_TICK_SECONDS, (now - lastTick) / 1000);
    lastTick = now;
    if (Economy.isStage3(state) && !state.stageComplete) {
      if (state.s3.running) {
        const result = Economy.tick(state, seconds);
        if (result.cleared) { save(); onCleared(); return; }
        if (now - lastSave >= SAVE_EVERY_MS) { save(); lastSave = now; }
      }
      // Redraw the live parts (the open pop-up's buttons depend on money too).
      drawStatus();
      drawActions();
      if (!byId('s3-view').hidden) drawStage3View();
      // Open pop-ups redraw only when what you can afford changes, so their
      // buttons aren't replaced under your finger.
      if (!byId('hire-modal').hidden) redrawIfChanged('hire', hireSignature(), drawHire);
      if (!byId('skills-modal').hidden) redrawIfChanged('skills', skillSignature(), drawSkillTree);
    }
  }, TICK_MS);

  // ---------- Start ----------

  draw();
  let helpSeen = false;
  try { helpSeen = !!localStorage.getItem(HELP_SEEN_KEY); localStorage.setItem(HELP_SEEN_KEY, '1'); } catch (e) { /* ignore */ }
  if (!helpSeen) showHelp(true, byId('help-open'));
  else setMessage(state.stageComplete ? '' : 'Pick a bug to start.');
})();
