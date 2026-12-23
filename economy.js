// Game rules for stage 1 (Pre-AI: bugs, Dev Search, the workday clock, money,
// tech debt) and
// stage 2 (AI: asking your own AI, a few asks a day, and its upgrade tracks) and
// stage 3 (sub-agents: hiring, the skill tree, workdays that run on their own).
// There are no daily expenses: money is only spent on what you buy or use.
// You can't lose: playing badly only makes the game take longer.
// No page (DOM) code, so it loads in Node with require() for testing:
//   node -e "const E=require('./economy.js'); console.log(E.newGame())"
// Functions that change the game take the state object and change it in
// place; the UI saves it afterwards. Random choices use `rand` (a function
// returning 0 to <1, Math.random by default) so tests can repeat a game.
(function (root, factory) {
  const isNode = typeof module === 'object' && module.exports;
  const content = isNode ? require('./content.js') : root.Content;
  const jokes = isNode ? require('./jokes.js') : root.Jokes;
  const api = factory(content, jokes);
  if (isNode) module.exports = api;
  else root.Economy = api;
})(typeof self !== 'undefined' ? self : this, function (Content, Jokes) {
  'use strict';

  // ---------- Tuning (all placeholder numbers, to be set by playtesting) ----------

  const SAVE_VERSION = 2;            // bump if the saved state's shape changes (2: v1.1 rebalance + classes)

  const DAY_START_MINUTE = 9 * 60;   // the workday starts at 9:00 AM
  const WORKDAY_MINUTES = 8 * 60;    // ...and lasts 8 hours (to 5:00 PM)
  const DAYS_PER_WEEK = 5;           // harder bugs get more common once per work week

  const OPEN_BUGS_TARGET = 12;       // each morning, the list is topped up to this
  const MAX_OPEN_BUGS = 16;          // ...plus regressions from tech debt, up to this
  const MIDDAY_BUGS = 4;             // if the list runs out during the day, this many more arrive
  const DEBT_PER_REGRESSION = 25;    // each 25% debt adds one regression each morning
  const REGRESSION_PAY_SHARE = 0.5;  // fixing your own bugs pays half

  // Pay per bug by difficulty (1 easy, 2 medium, 3 hard).
  const BUG_PAY = { 1: 80, 2: 140, 3: 220 };
  // Chance of each difficulty, by work week (weeks after the last use the last row).
  const DIFFICULTY_WEIGHTS_BY_WEEK = [
    [80, 20, 0],
    [60, 35, 5],
    [45, 40, 15],
    [35, 40, 25],
    [25, 40, 35],
  ];

  const ANSWERS_PER_SEARCH = 3;
  const DEBT_SUCCESS_PENALTY = 0.4;       // shown chance = base - debt × this...
  // ...minus this by difficulty (1 Easy, 2 Medium, 3 Hard), in %.
  const DIFFICULTY_SUCCESS_PENALTY = { 1: 0, 2: 10, 3: 25 };
  const SUCCESS_MIN = 5;                  // the shown chance never goes outside 5–95%
  const SUCCESS_MAX = 99;

  const METER_MAX = 100;                  // tech debt is 0–100%
  const READ_CODE_DEBT = 30;              // Read the code lowers debt by this much
  const OUTAGE_MINUTES = 60;              // a 100% debt outage costs this much of your day...
  const DEBT_AFTER_OUTAGE = 70;           // ...and the panic fix leaves debt here

  const COWORKER_HELPS_PER_DAY = 2;       // "Ask a coworker" answers stop after this many uses a day


  const CLASS_SUCCESS_BONUS = 5;          // each class tier taken adds this to every answer's chance

  const AI_COMPUTER_COST = 1500;          // stage 1 goal: build a custom AI computer

  // The whole game's goal: clear the backlog. Stages 1 and 2 barely dent it;
  // stage 3's sub-agents clear the rest.
  // The backlog starts at the largest number a 64-bit integer can hold.
  // JavaScript numbers are exact only up to Number.MAX_SAFE_INTEGER (about
  // 9.007e15), so the state keeps the backlog as a change from the start
  // (backlogChange: bugs created − bugs fixed), which stays exact for a long
  // time, and backlogDigits writes it out exactly with whole-number parts.
  const BACKLOG_START_TEXT = '9223372036854775807';
  const BACKLOG_START = 9223372036854775807; // as a JavaScript number (rounded): for maths only
  const BACKLOG_HIGH = 9223372036;           // BACKLOG_START_TEXT split into two exact parts:
  const BACKLOG_LOW = 854775807;             // HIGH × 1e9 + LOW
  const BILLION = 1e9;
  const BUGS_PER_DEBT_POINT = 0.1;        // each point of tech debt added creates this many bugs...
  const OUTAGE_BUGS = 50;                 // ...and an outage creates this many

  // ---------- Stage 2 tuning ----------
  const AI_ASK_MINUTES = 10;              // asking the AI about a bug (before Speed tiers)
  const AI_ASKS_PER_DAY = 6;              // rate limit: AI asks a day (before Efficiency tiers)
  const SPEED_CUT_PER_TIER = 0.12;        // each Speed tier: AI minutes × (1 − this)
  const ASKS_PER_EFFICIENCY_TIER = 2;     // each Efficiency tier: this many more asks a day
  const ACCURACY_SUCCESS_PER_TIER = 4;    // each Accuracy tier: +this % on AI answers...
  const ACCURACY_DEBT_CUT_PER_TIER = 0.12; // ...and their debt × (1 − this)
  const SUB_AGENT_TIER = 3;               // stage 2 goal: Speed and Accuracy at this tier (their last)
  const MOOD_CONFIDENT_TIERS = 3;         // AI mood by total tiers bought: confident from this...
  const MOOD_COCKY_TIERS = 7;             // ...cocky from this

  // ---------- Stage 3 tuning ----------
  const DAY_SECONDS = 20;                 // a stage 3 workday lasts this many real seconds
  const STAGE3_PAY = 5;                  // pay per bug a sub-agent fixes
  const REQUEST_LIMIT = 10;              // the team's AI requests a day (rate limit, before skills)
  const HAND_FIX_SECONDS = 1.5;           // time between hand fixes (the button's cooldown)
  const DO_NOTHING_PAY = 250;             // after the ending, each "Do nothing" tap pays this
  const AI_CHAT_CHANCE_PER_DAY = 0.35;    // chance the AI comments at the end of a stage 3 day
  const STARTER_INTERNS = 2;              // free Intern agents when stage 3 starts
  const HIRE_COST_GROWTH = 1.15;          // each extra agent of a type costs this much more
  const DEBT_FIX_PENALTY = 0.004;         // fix rate × (1 − debt × this): −40% at 100% debt
  const DEBT_REGROWTH = 0.4;              // each fixed bug creates (debt / 100) × this new bugs

  // ---------- Small helpers ----------

  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const randInt = (rand, low, high) => low + Math.floor(rand() * (high - low + 1));
  const pick = (rand, list) => list[Math.floor(rand() * list.length)];

  // Picks an index from a list of weights, e.g. [80, 20, 0].
  function weightedIndex(rand, weights) {
    const total = weights.reduce((sum, w) => sum + w, 0);
    let roll = rand() * total;
    for (let i = 0; i < weights.length; i++) {
      roll -= weights[i];
      if (roll < 0) return i;
    }
    return weights.length - 1;
  }

  const findBug = (state, bugId) => state.bugs.find((bug) => bug.id === bugId);
  const weekOf = (day) => Math.floor((day - 1) / DAYS_PER_WEEK) + 1;

  // ---------- Upgrades ----------

  function hasUpgrade(state, upgradeId) {
    return state.upgrades.indexOf(upgradeId) !== -1;
  }

  // The combined effect of every upgrade owned, e.g. { searchMinutes: 5 }.
  function upgradeEffects(state) {
    const effects = {};
    for (const upgrade of Content.UPGRADES) {
      if (!hasUpgrade(state, upgrade.id)) continue;
      for (const key of Object.keys(upgrade.effect)) {
        effects[key] = upgrade.effect[key];
      }
    }
    return effects;
  }

  // Upgrades in each group are bought in the order they are listed in
  // content.js. Returns the upgrade that must be owned first, or null.
  function upgradeNeeded(state, upgrade) {
    const group = Content.UPGRADES.filter((u) => u.group === upgrade.group);
    const before = group[group.indexOf(upgrade) - 1];
    return before && !hasUpgrade(state, before.id) ? before : null;
  }

  // The next upgrade to buy in a group, or null when the group is done.
  // Like classes, only this one is shown in the Shop.
  function nextUpgrade(state, group) {
    return Content.UPGRADES.find((u) => u.group === group && !hasUpgrade(state, u.id)) || null;
  }

  function buyUpgrade(state, upgradeId) {
    const upgrade = Content.UPGRADES.find((u) => u.id === upgradeId);
    if (!upgrade || hasUpgrade(state, upgradeId)) return { ok: false, reason: 'owned' };
    if (upgradeNeeded(state, upgrade)) return { ok: false, reason: 'order' };
    if (state.money < upgrade.cost) return { ok: false, reason: 'money' };
    state.money -= upgrade.cost;
    state.upgrades.push(upgradeId);
    return { ok: true, upgrade };
  }

  // ---------- Classes ----------

  // The next class tier to take, or null when all are taken.
  function nextClass(state) {
    return state.classTier < Content.CLASSES.length ? Content.CLASSES[state.classTier] : null;
  }

  function takeClass(state, rand) {
    rand = rand || Math.random;
    const course = nextClass(state);
    if (!course || blocked(state)) return { ok: false };
    if (state.money < course.cost) return { ok: false, reason: 'money' };
    state.money -= course.cost;
    const line = Jokes.CLASS_TAKEN[state.classTier] || pick(rand, Jokes.CLASS_TAKEN);
    state.classTier++;
    return { ok: true, course, line };
  }

  // ---------- Time ----------

  // How long one of your own actions takes now, in minutes.
  function actionMinutes(state, action) {
    const effects = upgradeEffects(state);
    const upgraded = effects[action + 'Minutes'];
    return upgraded !== undefined ? upgraded : Content.ACTION_MINUTES[action];
  }

  const minutesLeft = (state) => WORKDAY_MINUTES - state.minute;
  const fits = (state, minutes) => minutes <= minutesLeft(state);

  // The time of day as minutes since midnight (for showing the clock).
  const clockMinute = (state) => DAY_START_MINUTE + state.minute;

  // Every action is blocked once the stage's goal is done (waiting for the next version).
  function blocked(state) {
    return state.stageComplete ? 'complete' : '';
  }

  // Spends time on an action. Returns false (and spends nothing) if it doesn't fit.
  function spend(state, minutes) {
    if (!fits(state, minutes)) return false;
    state.minute += minutes;
    return true;
  }

  // ---------- Bugs ----------

  // Easy, Medium or Hard (1–3), by this week's chances.
  function rollDifficulty(state, rand) {
    const week = weekOf(state.day);
    const weights = DIFFICULTY_WEIGHTS_BY_WEEK[Math.min(week, DIFFICULTY_WEIGHTS_BY_WEEK.length) - 1];
    return weightedIndex(rand, weights) + 1;
  }

  function makeBug(state, rand, regression) {
    const difficulty = rollDifficulty(state, rand);
    const fullPay = BUG_PAY[difficulty];
    return {
      id: state.nextBugId++,
      error: pickError(state, rand), // index into Content.ERRORS
      difficulty,
      regression: !!regression,
      pay: regression ? Math.round(fullPay * REGRESSION_PAY_SHARE) : fullPay,
      copied: false,   // has the error message been copied?
      answers: null,   // Dev Search answers, once searched
      aiAnswer: null,  // the AI's answer, once asked (stage 2)
    };
  }

  // A random error message, avoiding ones already in the list (messages repeat
  // over the game, just not side by side).
  function pickError(state, rand) {
    const inList = state.bugs.map((bug) => bug.error);
    const free = [];
    for (let i = 0; i < Content.ERRORS.length; i++) if (inList.indexOf(i) === -1) free.push(i);
    return free.length ? pick(rand, free) : Math.floor(rand() * Content.ERRORS.length);
  }

  // Morning: regressions from tech debt first, then top up the list.
  function refillBugs(state, rand) {
    const regressions = Math.floor(state.debt / DEBT_PER_REGRESSION);
    let added = 0;
    for (let i = 0; i < regressions && state.bugs.length < MAX_OPEN_BUGS; i++) {
      state.bugs.push(makeBug(state, rand, true));
      added++;
    }
    while (state.bugs.length < OPEN_BUGS_TARGET) {
      state.bugs.push(makeBug(state, rand, false));
      added++;
    }
    return { added, regressions: Math.min(regressions, added) };
  }

  // ---------- New game ----------

  function newGame(rand) {
    rand = rand || Math.random;
    const state = {
      saveVersion: SAVE_VERSION,
      day: 1,
      minute: 0,            // minutes of today's workday used so far
      money: 0,
      debt: 0,              // tech debt, 0–100
      coworkerHelpsToday: 0, // "Ask a coworker" answers used today
      aiAsksToday: 0,       // AI asks used today (stage 2's rate limit)
      bugs: [],
      nextBugId: 1,
      upgrades: [],
      classTier: 0,         // class tiers taken (see Content.CLASSES)
      stage: 1,             // 1 = Pre-AI, 2 = AI
      backlogChange: 0,     // bugs created − bugs fixed (backlog = BACKLOG_START + this)
      changeAtDayStart: 0,  // for the end-of-day summary
      aiTiers: { speed: 0, efficiency: 0, accuracy: 0 }, // stage 2 upgrade tracks
      aiLine: '',           // the AI's latest chat line
      earnedToday: 0,
      stageComplete: false,
      stats: { fixed: 0, failed: 0, searches: 0, outages: 0, aiAsks: 0 },
    };
    refillBugs(state, rand);
    return state;
  }

  // TEMPORARY, for testing: a new game that starts in stage 2 with everything
  // from stage 1's Shop already bought. Used by the "Start at stage 2" button.
  function newGameAtStage2(rand) {
    const state = newGame(rand);
    state.stage = 2;
    state.classTier = Content.CLASSES.length;
    state.upgrades = Content.UPGRADES.map((upgrade) => upgrade.id);
    aiSays(state, 'built', rand);
    return state;
  }

  // TEMPORARY, for testing: a new game that starts in stage 3 (stage 1's Shop
  // and every AI track at tier 3). Used by the "Start at stage 3" button.
  function newGameAtStage3(rand) {
    const state = newGameAtStage2(rand);
    Content.AI_TRACKS.forEach((track) => { state.aiTiers[track.id] = SUB_AGENT_TIER; });
    startStage3(state, rand);
    return state;
  }

  // Brings an older save up to date by filling in anything it is missing.
  // v1.x saves that had finished stage 1 carry on into stage 2.
  function migrate(state) {
    if (!state.stage) {
      state.stage = state.stageComplete ? 2 : 1;
      if (state.stage === 2) state.stageComplete = false;
    }
    if (!state.aiTiers) state.aiTiers = { speed: 0, efficiency: 0, accuracy: 0 };
    // v3.1 cut the AI tracks to 3 tiers: older saves past that keep the top tier.
    Content.AI_TRACKS.forEach((track) => {
      state.aiTiers[track.id] = Math.min(state.aiTiers[track.id] || 0, track.tiers.length);
    });
    if (!state.aiLine) state.aiLine = '';
    if (!state.stats.aiAsks) state.stats.aiAsks = 0;
    if (!state.classTier) state.classTier = 0;
    if (state.backlogChange === undefined) {
      // Older saves had a 100,000-bug backlog: keep how far it moved.
      const OLD_START = 100000;
      state.backlogChange = state.backlog === undefined ? -state.stats.fixed : state.backlog - OLD_START;
      state.changeAtDayStart = state.backlogChange;
      delete state.backlog;
      delete state.backlogAtDayStart;
    }
    if (!state.coworkerHelpsToday) state.coworkerHelpsToday = 0;
    // v3.0: saves that had finished stage 2 carry on into stage 3.
    if (state.stage === 2 && state.stageComplete) {
      state.stageComplete = false;
      startStage3(state);
    }
    // v2.2 removed suspicion, reviews, firing and going broke: drop their leftovers.
    ['suspicion', 'strikes', 'overdraft', 'pendingReview', 'letters'].forEach((key) => { delete state[key]; });
    // v2.2 removed daily expenses; v3.0 replaced AI usage costs with rate limits.
    delete state.aiUsageToday;
    delete state.stats.aiSpent;
    if (!state.aiAsksToday) state.aiAsksToday = 0;
    if (state.s3) migrateStage3(state.s3);
    state.bugs.forEach((bug) => { if (bug.aiAnswer === undefined) bug.aiAnswer = null; });
    return state;
  }

  // v3.0's bigger tree: old skill ids are refunded, and agent prices now
  // count only agents you hired yourself.
  function migrateStage3(s3) {
    ['paid', 'dayStarted', 'usageSpent'].forEach((key) => { delete s3[key]; });
    if (!s3.endless) s3.endless = {};
    // v3.4: Overclock and Exponential org chart became Throughput's and Scale's joke tiers.
    if (!s3.tiers) {
      s3.tiers = { throughput: s3.endless.overclock || 0, quality: 0, scale: s3.endless['more-managers'] || 0, efficiency: 0 };
      delete s3.endless.overclock;
      delete s3.endless['more-managers'];
    }
    if (!s3.handBug) s3.handBug = 1;
    if (!s3.bought) {
      s3.bought = {};
      Object.keys(s3.agents).forEach((id) => { s3.bought[id] = s3.agents[id]; });
    }
    s3.skills = s3.skills.filter((id) => Content.SKILLS.some((skill) => skill.id === id));
  }

  // ---------- Fixing a bug ----------

  // With the auto-copy upgrade (Learn Ctrl+C), every error message counts as
  // copied already: the copy step and its time are gone.
  const autoCopy = (state) => !!upgradeEffects(state).autoCopy;
  const isCopied = (state, bug) => bug.copied || autoCopy(state);

  function copyError(state, bugId) {
    const bug = findBug(state, bugId);
    if (!bug || isCopied(state, bug) || blocked(state)) return { ok: false };
    if (!spend(state, actionMinutes(state, 'copy'))) return { ok: false, reason: 'time' };
    bug.copied = true;
    return { ok: true };
  }

  // One random Dev Search answer of the given type.
  function makeAnswer(rand, type) {
    const text = Jokes.ANSWERS[type.id];
    return {
      type: type.id,
      title: pick(rand, text.titles),
      line: pick(rand, text.lines),
      minutes: type.minutes,
      baseSuccess: randInt(rand, type.success[0], type.success[1]),
      debt: randInt(rand, type.debt[0], type.debt[1]),
    };
  }

  function search(state, bugId, rand) {
    rand = rand || Math.random;
    const bug = findBug(state, bugId);
    if (!bug || !isCopied(state, bug) || bug.answers || blocked(state)) return { ok: false };
    if (!spend(state, actionMinutes(state, 'search'))) return { ok: false, reason: 'time' };
    // Pick different answer types at random: no sponsored results with the ad
    // blocker, and no coworker once they've helped enough today.
    const types = Content.ANSWER_TYPES.filter((type) => !(type.id === 'sponsored' && upgradeEffects(state).noSponsored)
      && !(type.id === 'coworker' && state.coworkerHelpsToday >= COWORKER_HELPS_PER_DAY));
    const chosen = [];
    while (chosen.length < ANSWERS_PER_SEARCH && types.length) {
      chosen.push(types.splice(Math.floor(rand() * types.length), 1)[0]);
    }
    bug.answers = chosen.map((type) => makeAnswer(rand, type));
    state.stats.searches++;
    return { ok: true };
  }

  // Dual monitors: one tap from the list copies the error (if it still needs
  // copying) and searches. Both steps' time is checked first, so it never
  // half-happens.
  const hasQuickSearch = (state) => !!upgradeEffects(state).quickSearch;

  function quickSearch(state, bugId, rand) {
    const bug = findBug(state, bugId);
    if (!bug || bug.answers || !hasQuickSearch(state) || blocked(state)) return { ok: false };
    const copyMinutes = isCopied(state, bug) ? 0 : actionMinutes(state, 'copy');
    if (!fits(state, copyMinutes + actionMinutes(state, 'search'))) return { ok: false, reason: 'time' };
    if (copyMinutes) copyError(state, bugId);
    return search(state, bugId, rand);
  }

  // The real chance of an answer fixing a bug right now, in %. This is the
  // number shown on screen, so the odds are always honest.
  function successChance(state, bug, answer) {
    const chance = answer.baseSuccess
      + state.classTier * CLASS_SUCCESS_BONUS
      - state.debt * DEBT_SUCCESS_PENALTY
      - DIFFICULTY_SUCCESS_PENALTY[bug.difficulty];
    return Math.round(clamp(chance, SUCCESS_MIN, SUCCESS_MAX));
  }

  // Applies the consequences of high meters. Returns events for the UI to show.
  function checkMeters(state, rand) {
    const events = [];
    if (state.debt >= METER_MAX) {
      // Production goes down: you lose an hour (or the rest of the day) to the
      // panic fix, which trims the debt.
      state.debt = DEBT_AFTER_OUTAGE;
      state.minute = Math.min(WORKDAY_MINUTES, state.minute + OUTAGE_MINUTES);
      state.stats.outages++;
      addBacklog(state, OUTAGE_BUGS);
      events.push({ kind: 'outage', text: pick(rand, Jokes.OUTAGE) });
    }
    return events;
  }

  // Use one Dev Search answer on a bug. Time and debt are spent win
  // or lose; a fix pays and removes the bug, a failure means searching again.
  function chooseAnswer(state, bugId, answerIndex, rand) {
    rand = rand || Math.random;
    const bug = findBug(state, bugId);
    const answer = bug && bug.answers && bug.answers[answerIndex];
    if (!answer || blocked(state)) return { ok: false };
    return applyAnswer(state, bug, answer, rand);
  }

  // ---------- The backlog ----------

  function addBacklog(state, bugs) {
    state.backlogChange += bugs;
  }

  // Bugs left, as a JavaScript number (rounded at this size: for maths, not display).
  const backlogLeft = (state) => Math.max(0, BACKLOG_START + state.backlogChange);
  const backlogCleared = (state) => state.backlogChange <= -BACKLOG_START;

  // The backlog for a given change from the start, as exact digits while the
  // change is a safe integer (all of stages 1 and 2, and early stage 3).
  // Beyond that the last few digits are approximate; nobody can tell.
  function backlogDigits(change) {
    if (change <= -BACKLOG_START) return '0';
    if (Math.abs(change) > Number.MAX_SAFE_INTEGER) return Math.max(0, BACKLOG_START + change).toFixed(0);
    let low = BACKLOG_LOW + change;               // exact: both parts are safe integers
    const carry = Math.floor(low / BILLION);
    low -= carry * BILLION;
    const high = BACKLOG_HIGH + carry;
    if (high <= 0) return String(high * BILLION + low);
    return String(high) + String(low).padStart(9, '0');
  }

  // Tries an answer (from Dev Search or the AI) on a bug: spends its time,
  // rolls its chance, adds its debt, pays if it worked.
  function applyAnswer(state, bug, answer, rand) {
    if (!spend(state, answer.minutes)) return { ok: false, reason: 'time' };

    const chance = successChance(state, bug, answer); // before this answer's debt lands
    let moreBugs = false;
    const fixed = rand() * 100 < chance;
    state.debt = Math.min(METER_MAX, state.debt + answer.debt);
    addBacklog(state, Math.round(answer.debt * BUGS_PER_DEBT_POINT)); // tech debt makes more bugs
    if (answer.type === 'coworker') state.coworkerHelpsToday++;

    if (fixed) {
      if (!backlogCleared(state)) state.backlogChange--;
      state.money += bug.pay;
      state.earnedToday += bug.pay;
      state.bugs.splice(state.bugs.indexOf(bug), 1);
      state.stats.fixed++;
      // Never run out of work mid-day: more bugs arrive when the list is empty.
      if (!state.bugs.length) {
        for (let i = 0; i < MIDDAY_BUGS; i++) state.bugs.push(makeBug(state, rand, false));
        moreBugs = true;
      }
    } else {
      bug.copied = false;   // the next try starts over with new answers
      bug.answers = null;
      bug.aiAnswer = null;
      state.stats.failed++;
    }
    const line = pick(rand, fixed ? Jokes.FIX_WORKED : Jokes.FIX_FAILED);
    return { ok: true, fixed, pay: fixed ? bug.pay : 0, line, moreBugs, events: checkMeters(state, rand) };
  }

  // ---------- Stage 2: your AI ----------

  const isAIStage = (state) => state.stage >= 2;
  const totalAITiers = (state) => state.aiTiers.speed + state.aiTiers.efficiency + state.aiTiers.accuracy;

  // The AI's mood (which chat lines it uses) grows with its upgrades.
  function aiMood(state) {
    const tiers = totalAITiers(state);
    if (tiers >= MOOD_COCKY_TIERS) return 'cocky';
    if (tiers >= MOOD_CONFIDENT_TIERS) return 'confident';
    return 'eager';
  }

  // Sets the AI's chat line for an event ('ask', 'fixed', 'failed', …) and returns it.
  function aiSays(state, event, rand) {
    rand = rand || Math.random;
    const lines = Jokes.AI_CHAT[aiMood(state)][event] || Jokes.AI_CHAT.eager[event];
    state.aiLine = pick(rand, lines);
    return state.aiLine;
  }

  // Minutes for AI work (asks and AI fixes) after Speed tiers.
  const speedFactor = (state) => 1 - state.aiTiers.speed * SPEED_CUT_PER_TIER;
  const aiAskMinutes = (state) => Math.max(1, Math.round(AI_ASK_MINUTES * speedFactor(state)));

  // Stage 2's rate limit: asks a day, raised by Efficiency tiers.
  const aiAsksPerDay = (state) => AI_ASKS_PER_DAY + state.aiTiers.efficiency * ASKS_PER_EFFICIENCY_TIER;
  const aiAsksLeft = (state) => Math.max(0, aiAsksPerDay(state) - state.aiAsksToday);

  // One AI answer, picked by weight, improved by Speed and Accuracy tiers.
  function makeAIAnswer(state, rand) {
    const types = Content.AI_ANSWER_TYPES;
    const type = types[weightedIndex(rand, types.map((t) => t.weight))];
    const text = Jokes.AI_ANSWERS[type.id];
    const accuracy = state.aiTiers.accuracy;
    return {
      type: type.id,
      fromAI: true,
      title: pick(rand, text.titles),
      line: pick(rand, text.lines),
      minutes: Math.max(1, Math.round(type.minutes * speedFactor(state))),
      baseSuccess: randInt(rand, type.success[0], type.success[1]) + accuracy * ACCURACY_SUCCESS_PER_TIER,
      debt: Math.round(randInt(rand, type.debt[0], type.debt[1]) * (1 - accuracy * ACCURACY_DEBT_CUT_PER_TIER)),
    };
  }

  // Any asks left today? When they run out, it's Dev Search until tomorrow.
  const canAsk = (state) => aiAsksLeft(state) > 0;

  // Ask the AI about a bug (again replaces its last answer). Costs time and
  // one of today's asks.
  function askAI(state, bugId, rand) {
    rand = rand || Math.random;
    const bug = findBug(state, bugId);
    if (!bug || !isAIStage(state) || blocked(state)) return { ok: false };
    if (!canAsk(state)) return { ok: false, reason: 'limit' };
    if (!spend(state, aiAskMinutes(state))) return { ok: false, reason: 'time' };
    state.aiAsksToday++;
    bug.aiAnswer = makeAIAnswer(state, rand);
    state.stats.aiAsks++;
    return { ok: true, asksLeft: aiAsksLeft(state), usageLabel: pick(rand, Jokes.AI_USAGE_LABELS), line: aiSays(state, 'ask', rand) };
  }

  // Use the AI's answer on its bug.
  function useAIAnswer(state, bugId, rand) {
    rand = rand || Math.random;
    const bug = findBug(state, bugId);
    if (!bug || !bug.aiAnswer || blocked(state)) return { ok: false };
    const result = applyAnswer(state, bug, bug.aiAnswer, rand);
    if (result.ok) result.aiLine = aiSays(state, result.fixed ? 'fixed' : 'failed', rand);
    return result;
  }

  // AI upgrade tracks: the next tier of a track, or null when it's maxed.
  function nextAITier(state, trackId) {
    const track = Content.AI_TRACKS.find((t) => t.id === trackId);
    return track && state.aiTiers[trackId] < track.tiers.length ? track.tiers[state.aiTiers[trackId]] : null;
  }

  function upgradeAI(state, trackId, rand) {
    rand = rand || Math.random;
    const tier = nextAITier(state, trackId);
    if (!tier || !isAIStage(state) || blocked(state)) return { ok: false };
    if (state.money < tier.cost) return { ok: false, reason: 'money' };
    state.money -= tier.cost;
    state.aiTiers[trackId]++;
    return { ok: true, tier, line: aiSays(state, 'upgrade', rand) };
  }

  // Stage 2 goal: the tracks marked neededForSubAgents (Speed and Accuracy) at
  // SUB_AGENT_TIER. Efficiency is optional: it only gives more asks a day.
  const neededTracks = () => Content.AI_TRACKS.filter((track) => track.neededForSubAgents);
  const subAgentProgress = (state) => neededTracks().reduce(
    (sum, track) => sum + Math.min(SUB_AGENT_TIER, state.aiTiers[track.id]), 0);
  const subAgentGoal = () => neededTracks().length * SUB_AGENT_TIER;
  const canEnableSubAgents = (state) => state.stage === 2 && !blocked(state)
    && subAgentProgress(state) >= subAgentGoal();

  // Stage 2 goal: enabling sub-agents starts stage 3.
  function enableSubAgents(state, rand) {
    if (!canEnableSubAgents(state)) return { ok: false };
    startStage3(state, rand);
    return { ok: true };
  }

  // ---------- Stage 3: sub-agents ----------

  const isStage3 = (state) => state.stage >= 3;

  function startStage3(state, rand) {
    state.stage = 3;
    const agents = {};
    Content.AGENT_TYPES.forEach((type) => { agents[type.id] = 0; });
    agents.intern = STARTER_INTERNS;
    state.s3 = {
      agents,               // how many of each sub-agent type you own
      bought: emptyAgentCounts(), // how many of each you hired yourself (sets the price)
      endless: {},          // endless skills: id -> levels bought
      tiers: { throughput: 0, quality: 0, scale: 0, efficiency: 0 }, // joke tiers bought per branch
      handBug: rollDifficulty(state, rand || Math.random), // difficulty of the next bug you fix by hand
      skills: ['root'],     // skill tree skills owned
      running: false,       // is the workday running?
      dayElapsed: 0,        // seconds of the current workday done
      carryFix: 0,          // fractions of a bug, carried between ticks
      carryRegrow: 0,
      fixedByAgents: 0,
      fixedByHand: 0,
      bugsCreated: 0,       // bugs tech debt added in stage 3
      startDay: state.day,
    };
    aiSays(state, 'stage3', rand);
  }

  function emptyAgentCounts() {
    const counts = {};
    Content.AGENT_TYPES.forEach((type) => { counts[type.id] = 0; });
    return counts;
  }

  const agentType = (typeId) => Content.AGENT_TYPES.find((type) => type.id === typeId);
  const skillById = (skillId) => Content.SKILLS.find((skill) => skill.id === skillId);
  const hasSkill = (state, skillId) => state.s3.skills.indexOf(skillId) !== -1;

  // What hiring agents hire, by managerRank (Scale skills raise it).
  const MANAGER_HIRES = ['junior', 'senior', 'tenx'];

  const endlessById = (id) => Content.ENDLESS_SKILLS.find((skill) => skill.id === id);
  const endlessLevel = (state, id) => state.s3.endless[id] || 0;

  // The combined effect of every skill owned, endless levels included.
  // Every key is a multiplier (they multiply together) except managerRank,
  // where the highest wins.
  function skillEffects(state) {
    const effects = { fixMult: 1, debtMult: 1, cleanMult: 1, hireMult: 1, limitMult: 1, managerMult: 1, managerRank: 0 };
    const addEffect = (effect, times) => {
      for (const key of Object.keys(effect)) {
        if (key === 'managerRank') effects.managerRank = Math.max(effects.managerRank, effect[key]);
        else effects[key] *= Math.pow(effect[key], times);
      }
    };
    for (const skillId of state.s3.skills) addEffect(skillById(skillId).effect, 1);
    for (const skill of Content.ENDLESS_SKILLS) {
      const levels = endlessLevel(state, skill.id);
      if (levels) addEffect(skill.effect, levels);
    }
    for (const branch of Content.SKILL_BRANCHES) {
      const levels = state.s3.tiers[branch.id];
      if (levels) addEffect(branch.tierEffect, levels);
    }
    return effects;
  }

  // ---------- Joke tiers ----------
  // After a branch's 24 named skills come endless tiers named like commit
  // messages ("idk efficiency 1"). Each needs the tier before it (or the 24th
  // skill), and some also need a tier from another branch: a merge, picked
  // "randomly" but the same every game, so the tree doesn't change.
  // A need is a skill id, or 'tier:<branch>:<level>'.
  const TIER_MERGE_CHANCE = 0.6;

  const branchById = (id) => Content.SKILL_BRANCHES.find((branch) => branch.id === id);
  const tierLevel = (state, branchId) => state.s3.tiers[branchId] || 0;
  const tierNeedId = (branchId, level) => (level < 1 ? branchId + '-24' : 'tier:' + branchId + ':' + level);

  function hasNeed(state, need) {
    if (need.indexOf('tier:') !== 0) return hasSkill(state, need);
    const parts = need.split(':');
    return tierLevel(state, parts[1]) >= Number(parts[2]);
  }

  // A small seeded random number (0–1) from text, the same every time.
  function seededRandom(text) {
    let hash = 2166136261;
    for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619) >>> 0;
    return (hash % 100000) / 100000;
  }

  function tierNeeds(branchId, level) {
    const needs = [tierNeedId(branchId, level - 1)];
    const roll = seededRandom(branchId + level);
    if (roll < TIER_MERGE_CHANCE) {
      const others = Content.SKILL_BRANCHES.filter((branch) => branch.id !== branchId);
      const other = others[Math.floor(seededRandom(level + branchId) * others.length)];
      needs.push(tierNeedId(other.id, level - 1));
    }
    return needs;
  }

  function tierName(branchId, level) {
    const branchIndex = Content.SKILL_BRANCHES.indexOf(branchById(branchId));
    // Each branch starts at a different prefix (Efficiency's first is "idk efficiency 1").
    const offset = (Content.SKILL_BRANCHES.length - 1 - branchIndex) * 5;
    const prefix = Jokes.TIER_PREFIXES[(level - 1 + offset) % Jokes.TIER_PREFIXES.length];
    return prefix + ' ' + branchById(branchId).name.toLowerCase() + ' ' + level;
  }
  // The branch's jokes match what its tiers do, so pick from that branch's list.
  const tierJoke = (branchId, level) => {
    const jokes = Jokes.TIER_JOKES[branchId];
    return jokes[(level - 1) % jokes.length];
  };
  // Words for a need, for "Locked: needs …".
  function needName(need) {
    if (need.indexOf('tier:') !== 0) return skillById(need).name;
    const parts = need.split(':');
    return tierName(parts[1], Number(parts[2]));
  }

  const tierCost = (state, branchId) => {
    const branch = branchById(branchId);
    return Math.round(branch.tierFirstCost * Math.pow(branch.tierGrowth, tierLevel(state, branchId)));
  };

  // '' if the next tier can be bought, else 'locked' or 'money'.
  function tierBlocker(state, branchId) {
    const next = tierLevel(state, branchId) + 1;
    if (!tierNeeds(branchId, next).every((need) => hasNeed(state, need))) return 'locked';
    if (state.money < tierCost(state, branchId)) return 'money';
    return '';
  }

  function buyTier(state, branchId, rand) {
    if (!branchById(branchId) || !isStage3(state) || blocked(state) || tierBlocker(state, branchId)) return { ok: false };
    state.money -= tierCost(state, branchId);
    state.s3.tiers[branchId] = tierLevel(state, branchId) + 1;
    const level = state.s3.tiers[branchId];
    return { ok: true, name: tierName(branchId, level), joke: tierJoke(branchId, level), level, line: aiSays(state, 'skill', rand) };
  }

  // ---------- Endless skills ----------

  // The price of an endless skill's next level.
  const endlessCost = (state, id) => {
    const skill = endlessById(id);
    return Math.round(skill.firstCost * Math.pow(skill.costGrowth, endlessLevel(state, id)));
  };

  // '' if the next level can be bought, else 'locked' or 'money'.
  function endlessBlocker(state, id) {
    if (!hasSkill(state, endlessById(id).needs)) return 'locked';
    if (state.money < endlessCost(state, id)) return 'money';
    return '';
  }

  function buyEndless(state, id, rand) {
    const skill = endlessById(id);
    if (!skill || !isStage3(state) || blocked(state) || endlessBlocker(state, id)) return { ok: false };
    state.money -= endlessCost(state, id);
    state.s3.endless[id] = endlessLevel(state, id) + 1;
    return { ok: true, skill, level: state.s3.endless[id], line: aiSays(state, 'skill', rand) };
  }

  // Can this skill be bought? Returns '' if yes, or why not: 'owned', 'locked', 'money'.
  function skillBlocker(state, skill) {
    if (hasSkill(state, skill.id)) return 'owned';
    if (!skill.needs.every((need) => hasNeed(state, need))) return 'locked';
    if (state.money < skill.cost) return 'money';
    return '';
  }

  function buySkill(state, skillId, rand) {
    const skill = skillById(skillId);
    if (!skill || !isStage3(state) || blocked(state) || skillBlocker(state, skill)) return { ok: false };
    state.money -= skill.cost;
    state.s3.skills.push(skillId);
    return { ok: true, skill, line: aiSays(state, 'skill', rand) };
  }

  // The price of the next agent of a type. It grows with the ones you hired
  // yourself, not the ones hiring agents add (those would make it endless).
  function agentCost(state, typeId) {
    const type = agentType(typeId);
    return Math.max(1, Math.round(type.cost * Math.pow(HIRE_COST_GROWTH, state.s3.bought[typeId]) * skillEffects(state).hireMult));
  }

  function hireAgent(state, typeId, rand) {
    const type = agentType(typeId);
    if (!type || !isStage3(state) || blocked(state)) return { ok: false };
    const cost = agentCost(state, typeId);
    if (state.money < cost) return { ok: false, reason: 'money' };
    state.money -= cost;
    state.s3.agents[typeId]++;
    state.s3.bought[typeId]++;
    return { ok: true, type, cost, line: aiSays(state, 'hire', rand) };
  }

  // ---------- Hiring several at once ----------
  // Prices go up with each agent hired, so a batch is priced agent by agent.
  const MAX_BATCH = 100000;   // safety cap on one "Hire max" (never reached in play)

  // How many of a type you'd get and what they'd cost, for `count` agents or
  // 'max' (as many as your money buys). Returns { count, cost }.
  function batchQuote(state, typeId, count) {
    const type = agentType(typeId);
    const hireMult = skillEffects(state).hireMult;
    const limit = count === 'max' ? MAX_BATCH : count;
    let bought = state.s3.bought[typeId];
    let total = 0;
    let got = 0;
    while (got < limit) {
      const price = Math.max(1, Math.round(type.cost * Math.pow(HIRE_COST_GROWTH, bought) * hireMult));
      if (count === 'max' && total + price > state.money) break;
      total += price;
      bought++;
      got++;
    }
    return { count: got, cost: total };
  }

  // Hire `count` agents of a type (or 'max'). All or nothing for a number.
  function hireAgents(state, typeId, count, rand) {
    const type = agentType(typeId);
    if (!type || !isStage3(state) || blocked(state)) return { ok: false };
    const quote = batchQuote(state, typeId, count);
    if (!quote.count || state.money < quote.cost) return { ok: false, reason: 'money' };
    state.money -= quote.cost;
    state.s3.agents[typeId] += quote.count;
    state.s3.bought[typeId] += quote.count;
    return { ok: true, type, count: quote.count, cost: quote.cost, line: aiSays(state, 'hire', rand) };
  }

  // What the whole team does in one workday if all of it works (before tech
  // debt's penalty and the request limit).
  function teamPerDay(state) {
    const effects = skillEffects(state);
    const team = { fixes: 0, debt: 0, cleans: 0, requests: 0, hires: 0 };
    for (const type of Content.AGENT_TYPES) {
      const count = state.s3.agents[type.id];
      if (!count) continue;
      if (type.role === 'fix') { team.fixes += count * type.fixes; team.debt += count * type.debt; }
      if (type.role === 'clean') team.cleans += count * type.cleans;
      if (type.role === 'hire') team.hires += count * effects.managerMult;
      team.requests += count * type.requests;
    }
    team.fixes *= effects.fixMult;
    team.debt *= effects.debtMult;
    team.cleans *= effects.cleanMult;
    team.hireType = MANAGER_HIRES[effects.managerRank];
    return team;
  }

  // The team's daily AI request limit (rate limit), raised by Efficiency skills.
  const requestLimit = (state) => Math.round(REQUEST_LIMIT * skillEffects(state).limitMult);

  // Share of the team that works (0–1): past the request limit, every agent
  // gets the same cut. It costs nothing, so the team can never stall.
  function workingShare(state) {
    const requests = teamPerDay(state).requests;
    return requests <= 0 ? 1 : Math.min(1, requestLimit(state) / requests);
  }

  // Bugs the team actually fixes a day right now, after tech debt's penalty
  // and the request limit.
  // The most the team could fix a day right now: with no tech debt (the
  // request limit still applies).
  const maxFixesPerDay = (state) => teamPerDay(state).fixes * workingShare(state);
  // Tech debt's effects: the share of that max actually fixed, and how many
  // new bugs each fix creates.
  const debtFixFactor = (state) => 1 - state.debt * DEBT_FIX_PENALTY;
  const debtRegrowthPerFix = (state) => (state.debt / METER_MAX) * DEBT_REGROWTH;
  const fixesPerDay = (state) => maxFixesPerDay(state) * debtFixFactor(state);

  function setRunning(state, running) {
    if (!isStage3(state) || blocked(state)) return { ok: false };
    state.s3.running = !!running;
    return { ok: true };
  }

  // Runs part of a workday: fixes bugs, pays for them, moves tech debt, and
  // lets tech debt grow the backlog.
  function runPartOfDay(state, seconds) {
    const working = workingShare(state);
    const share = (seconds / DAY_SECONDS) * working;
    const team = teamPerDay(state);
    state.s3.carryFix += fixesPerDay(state) * (seconds / DAY_SECONDS);
    const fixed = Math.min(Math.floor(state.s3.carryFix), backlogLeft(state));
    state.s3.carryFix -= Math.floor(state.s3.carryFix);
    state.backlogChange -= fixed;
    state.money += fixed * STAGE3_PAY;
    state.earnedToday += fixed * STAGE3_PAY;
    state.s3.fixedByAgents += fixed;
    state.stats.fixed += fixed;
    // Tech debt makes new bugs as the team works.
    state.s3.carryRegrow += fixed * debtRegrowthPerFix(state);
    const created = Math.floor(state.s3.carryRegrow);
    state.s3.carryRegrow -= created;
    state.backlogChange += created;
    state.s3.bugsCreated += created;
    state.debt = clamp(state.debt + (team.debt - team.cleans) * share, 0, METER_MAX);
    state.s3.dayElapsed += seconds;
  }

  // End of a stage 3 workday: managers hire, and the next day begins.
  function finishStage3Day(state, rand) {
    const team = teamPerDay(state);
    const hires = Math.floor(team.hires * workingShare(state));
    if (hires) state.s3.agents[team.hireType] += hires;
    state.day++;
    state.earnedToday = 0;
    state.s3.dayElapsed = 0;
    if (rand() < AI_CHAT_CHANCE_PER_DAY) aiSays(state, 'stage3day', rand);
    return hires;
  }

  // Moves stage 3 forward by `seconds` of real time (called by the screen a
  // few times a second while running). Returns { days, hires, cleared }.
  function tick(state, seconds, rand) {
    rand = rand || Math.random;
    const result = { days: 0, hires: 0, cleared: false };
    if (!isStage3(state) || blocked(state) || !state.s3.running) return result;
    let left = seconds;
    while (left > 0 && !backlogCleared(state)) {
      const step = Math.min(left, DAY_SECONDS - state.s3.dayElapsed);
      runPartOfDay(state, step);
      left -= step;
      if (state.s3.dayElapsed >= DAY_SECONDS) {
        result.hires += finishStage3Day(state, rand);
        result.days++;
      }
    }
    if (backlogCleared(state)) {
      state.backlogChange = -BACKLOG_START;
      state.s3.running = false;
      state.stageComplete = true;   // the backlog is clear: the game is won
      aiSays(state, 'cleared', rand);
      result.cleared = true;
    }
    return result;
  }

  // The next bug you'd fix by hand pays like a stage 1 bug: Easy, Medium or
  // Hard by the same chances. It's rolled ahead so the button can show it.
  const handFixPay = (state) => BUG_PAY[state.s3.handBug];

  // Fix one bug yourself (the screen enforces HAND_FIX_SECONDS between taps).
  // It always works, so you're never stuck without money.
  function fixByHand(state, rand) {
    rand = rand || Math.random;
    if (!isStage3(state) || blocked(state) || backlogCleared(state)) return { ok: false };
    const difficulty = state.s3.handBug;
    const pay = handFixPay(state);
    state.backlogChange--;
    state.money += pay;
    state.s3.fixedByHand++;
    state.stats.fixed++;
    state.s3.handBug = rollDifficulty(state, rand);
    const result = { ok: true, cleared: false, difficulty, pay };
    if (backlogCleared(state)) {
      state.stageComplete = true;
      state.s3.running = false;
      result.cleared = true;
    }
    return result;
  }

  // After the ending: you do nothing, and get paid anyway.
  function doNothing(state) {
    if (!isStage3(state) || !state.stageComplete) return { ok: false };
    state.money += DO_NOTHING_PAY;
    state.stats.nothingDone = (state.stats.nothingDone || 0) + 1;
    return { ok: true, pay: DO_NOTHING_PAY };
  }

  function readCode(state, rand) {
    rand = rand || Math.random;
    if (blocked(state)) return { ok: false };
    if (state.debt <= 0) return { ok: false, reason: 'no-debt' };
    if (!spend(state, actionMinutes(state, 'readCode'))) return { ok: false, reason: 'time' };
    state.debt = Math.max(0, state.debt - READ_CODE_DEBT);
    return { ok: true, line: pick(rand, Jokes.READ_CODE) };
  }

  // ---------- End of day ----------

  // Ends the workday and starts the next one. Returns a summary for the
  // end-of-day pop-up. Nothing is charged: there are no daily expenses.
  function endDay(state, rand) {
    rand = rand || Math.random;
    if (blocked(state)) return { ok: false };
    const summary = {
      ok: true,
      day: state.day,
      earned: state.earnedToday,
      line: pick(rand, Jokes.DAY_END),
      changeFrom: state.changeAtDayStart,   // the backlog this morning (as a change)...
      changeTo: state.backlogChange,        // ...and now
    };

    // Next morning.
    state.day++;
    state.minute = 0;
    state.earnedToday = 0;
    state.changeAtDayStart = state.backlogChange;
    if (isAIStage(state)) aiSays(state, 'morning', rand);
    state.coworkerHelpsToday = 0;
    state.aiAsksToday = 0;
    summary.newBugs = refillBugs(state, rand);
    return summary;
  }

  // ---------- Stage goal ----------

  const canBuildAI = (state) => state.stage === 1 && state.money >= AI_COMPUTER_COST && !blocked(state);

  // Stage 1 goal: building the AI computer starts stage 2.
  function buildAI(state, rand) {
    if (!canBuildAI(state)) return { ok: false };
    state.money -= AI_COMPUTER_COST;
    state.stage = 2;
    aiSays(state, 'built', rand);
    return { ok: true };
  }

  return {
    // tuning values the UI needs
    WORKDAY_MINUTES, DAY_START_MINUTE, METER_MAX, AI_COMPUTER_COST, BACKLOG_START, BACKLOG_START_TEXT,
    SAVE_VERSION, READ_CODE_DEBT, CLASS_SUCCESS_BONUS, COWORKER_HELPS_PER_DAY, OUTAGE_MINUTES, SUB_AGENT_TIER,
    // state
    newGame, newGameAtStage2, newGameAtStage3, migrate, findBug, weekOf,
    backlogLeft, backlogCleared, backlogDigits,
    // time
    actionMinutes, minutesLeft, fits, clockMinute, blocked,
    // actions
    copyError, isCopied, autoCopy, search, hasQuickSearch, quickSearch, successChance, chooseAnswer, readCode,
    endDay, buyUpgrade, hasUpgrade, upgradeNeeded, nextUpgrade, nextClass, takeClass,
    canBuildAI, buildAI,
    // stage 2
    isAIStage, aiMood, aiSays, aiAskMinutes, aiAsksPerDay, aiAsksLeft, canAsk, askAI, useAIAnswer, nextAITier, upgradeAI,
    subAgentProgress, subAgentGoal, canEnableSubAgents, enableSubAgents,
    // stage 3
    DAY_SECONDS, STAGE3_PAY, BUG_PAY, HAND_FIX_SECONDS, DO_NOTHING_PAY,
    isStage3, startStage3, handFixPay, agentType, skillById, hasSkill, skillEffects, skillBlocker, buySkill,
    endlessById, endlessLevel, endlessCost, endlessBlocker, buyEndless,
    hasNeed, needName, tierLevel, tierNeeds, tierName, tierJoke, tierCost, tierBlocker, buyTier,
    agentCost, hireAgent, batchQuote, hireAgents, teamPerDay, requestLimit, workingShare, fixesPerDay, maxFixesPerDay, debtFixFactor, debtRegrowthPerFix,
    DEBT_FIX_PENALTY, DEBT_REGROWTH, setRunning, tick, fixByHand, doNothing,
  };
});
