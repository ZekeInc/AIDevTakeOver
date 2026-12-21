// Game rules for stage 1 (Pre-AI: bugs, Dev Search, the workday clock, money,
// tech debt, suspicion, expenses, reviews, getting fired and going broke) and
// stage 2 (AI: asking your own AI, its upgrade tracks, power and usage costs).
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
  const DAYS_PER_WEEK = 5;           // expenses rise once per work week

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

  const METER_MAX = 100;                  // tech debt and suspicion are 0–100%
  const READ_CODE_DEBT = 30;              // Read the code lowers debt by this much
  const OUTAGE_SUSPICION = 30;            // a 100% debt outage adds this much suspicion
  const DEBT_AFTER_OUTAGE = 70;           // ...and the panic fix leaves debt here
  const SUSPICION_DECAY_PER_DAY = 15;      // suspicion fades a little overnight
  const SUSPICION_AFTER_REVIEW = 50;      // a review (pass or fail) resets suspicion to this

  const STRIKES_TO_FIRE = 3;              // strikes at once that get you fired
  const STRIKE_EXPIRY_DAYS = 5;           // a strike wears off after this many workdays
  const FIRED_MONEY_KEPT = 0.5;           // being fired costs half your money

  const LIVING_COST_START = 60;           // daily living costs in week 1...
  const LIVING_COST_WEEKLY_RISE = 10;     // ...rising this much each week...
  const LIVING_COST_MAX_WEEKS = 10;       // ...for this many weeks, then it stays put

  const CLASS_SUCCESS_BONUS = 5;          // each class tier taken adds this to every answer's chance...
  const CLASS_SUSPICION_DROP = 15;        // ...and lowers suspicion by this much right away

  const AI_COMPUTER_COST = 2000;          // stage 1 goal: build a custom AI computer

  // The whole game's goal: clear the backlog. Stages 1 and 2 barely dent it;
  // stage 3's sub-agents clear the rest.
  const BACKLOG_START = 100000;           // bugs in the backlog at the start
  const BUGS_PER_DEBT_POINT = 0.1;        // each point of tech debt added creates this many bugs...
  const OUTAGE_BUGS = 50;                 // ...and an outage creates this many

  // ---------- Stage 2 tuning ----------
  const AI_ASK_MINUTES = 10;              // asking the AI about a bug (before Speed tiers)
  const AI_ASK_COST = 12;                 // usage cost of one ask, in $ (before Efficiency tiers)
  const POWER_BILL = 25;                  // daily power bill for the AI computer
  const SPEED_CUT_PER_TIER = 0.12;        // each Speed tier: AI minutes × (1 − this)
  const EFFICIENCY_CUT_PER_TIER = 0.15;   // each Efficiency tier: ask cost × (1 − this)
  const ACCURACY_SUCCESS_PER_TIER = 4;    // each Accuracy tier: +this % on AI answers...
  const ACCURACY_DEBT_CUT_PER_TIER = 0.12; // ...and their debt × (1 − this)
  const SUB_AGENT_TIER = 3;               // stage 2 goal: every track at this tier
  const MOOD_CONFIDENT_TIERS = 3;         // AI mood by total tiers bought: confident from this...
  const MOOD_COCKY_TIERS = 7;             // ...cocky from this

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
    const effects = { suspicionMultiplier: 1, suspicionDecay: 0, reviewPassBonus: 0 };
    for (const upgrade of Content.UPGRADES) {
      if (!hasUpgrade(state, upgrade.id)) continue;
      for (const key of Object.keys(upgrade.effect)) {
        if (key === 'suspicionMultiplier') effects[key] *= upgrade.effect[key];      // stack by multiplying
        else if (key === 'suspicionDecay' || key === 'reviewPassBonus') effects[key] += upgrade.effect[key]; // stack by adding
        else effects[key] = upgrade.effect[key];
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
    state.suspicion = Math.max(0, state.suspicion - CLASS_SUSPICION_DROP);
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

  // Every action is blocked while a review or an end-of-day is waiting.
  function blocked(state) {
    if (state.stageComplete) return 'complete';
    if (state.pendingReview) return 'review';
    return '';
  }

  // Spends time on an action. Returns false (and spends nothing) if it doesn't fit.
  function spend(state, minutes) {
    if (!fits(state, minutes)) return false;
    state.minute += minutes;
    return true;
  }

  // ---------- Bugs ----------

  function makeBug(state, rand, regression) {
    const week = weekOf(state.day);
    const weights = DIFFICULTY_WEIGHTS_BY_WEEK[Math.min(week, DIFFICULTY_WEIGHTS_BY_WEEK.length) - 1];
    const difficulty = weightedIndex(rand, weights) + 1;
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
      suspicion: 0,         // 0–100
      strikes: [],          // the day each current strike was given
      overdraft: false,     // couldn't pay yesterday's expenses
      bugs: [],
      nextBugId: 1,
      upgrades: [],
      classTier: 0,         // class tiers taken (see Content.CLASSES)
      stage: 1,             // 1 = Pre-AI, 2 = AI
      backlog: BACKLOG_START, // bugs left to clear: the whole game's goal
      backlogAtDayStart: BACKLOG_START, // for the end-of-day summary
      aiTiers: { speed: 0, efficiency: 0, accuracy: 0 }, // stage 2 upgrade tracks
      aiUsageToday: 0,      // $ of AI asks today, billed at the end of the day
      aiLine: '',           // the AI's latest chat line
      earnedToday: 0,
      pendingReview: null,  // index into Jokes.REVIEW_QUESTIONS while a review is waiting
      stageComplete: false,
      letters: [],          // termination letters collected
      stats: { fixed: 0, failed: 0, searches: 0, fired: 0, broke: 0, outages: 0, aiAsks: 0 },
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

  // Brings an older save up to date by filling in anything it is missing.
  // v1.x saves that had finished stage 1 carry on into stage 2.
  function migrate(state) {
    if (!state.stage) {
      state.stage = state.stageComplete ? 2 : 1;
      if (state.stage === 2) state.stageComplete = false;
    }
    if (!state.aiTiers) state.aiTiers = { speed: 0, efficiency: 0, accuracy: 0 };
    if (!state.aiUsageToday) state.aiUsageToday = 0;
    if (!state.aiLine) state.aiLine = '';
    if (!state.stats.aiAsks) state.stats.aiAsks = 0;
    if (!state.classTier) state.classTier = 0;
    if (state.backlog === undefined) {
      // Older saves: count the bugs already fixed against the backlog.
      state.backlog = Math.max(0, BACKLOG_START - state.stats.fixed);
      state.backlogAtDayStart = state.backlog;
    }
    state.bugs.forEach((bug) => { if (bug.aiAnswer === undefined) bug.aiAnswer = null; });
    return state;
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
      suspicion: randInt(rand, type.suspicion[0], type.suspicion[1]),
    };
  }

  function search(state, bugId, rand) {
    rand = rand || Math.random;
    const bug = findBug(state, bugId);
    if (!bug || !isCopied(state, bug) || bug.answers || blocked(state)) return { ok: false };
    if (!spend(state, actionMinutes(state, 'search'))) return { ok: false, reason: 'time' };
    // Pick different answer types at random (no sponsored results with the ad blocker).
    const types = Content.ANSWER_TYPES.filter(
      (type) => !(type.id === 'sponsored' && upgradeEffects(state).noSponsored));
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

  // Suspicion an answer adds after upgrades (rounded to whole %).
  function answerSuspicion(state, answer) {
    return Math.round(answer.suspicion * upgradeEffects(state).suspicionMultiplier);
  }

  // Applies the consequences of high meters. Returns events for the UI to show.
  function checkMeters(state, rand) {
    const events = [];
    if (state.debt >= METER_MAX) {
      // Production goes down: suspicion jumps, and a panic fix trims the debt.
      state.debt = DEBT_AFTER_OUTAGE;
      state.suspicion = Math.min(METER_MAX, state.suspicion + OUTAGE_SUSPICION);
      state.stats.outages++;
      addBacklog(state, OUTAGE_BUGS);
      events.push({ kind: 'outage', text: pick(rand, Jokes.OUTAGE) });
    }
    if (state.suspicion >= METER_MAX && state.pendingReview === null) {
      state.pendingReview = Math.floor(rand() * Jokes.REVIEW_QUESTIONS.length);
      events.push({ kind: 'review' });
    }
    return events;
  }

  // Use one Dev Search answer on a bug. Time, debt and suspicion are spent win
  // or lose; a fix pays and removes the bug, a failure means searching again.
  function chooseAnswer(state, bugId, answerIndex, rand) {
    rand = rand || Math.random;
    const bug = findBug(state, bugId);
    const answer = bug && bug.answers && bug.answers[answerIndex];
    if (!answer || blocked(state)) return { ok: false };
    return applyAnswer(state, bug, answer, rand);
  }

  function addBacklog(state, bugs) {
    state.backlog += bugs;
  }

  // Tries an answer (from Dev Search or the AI) on a bug: spends its time,
  // rolls its chance, adds its debt and suspicion, pays if it worked.
  function applyAnswer(state, bug, answer, rand) {
    if (!spend(state, answer.minutes)) return { ok: false, reason: 'time' };

    const chance = successChance(state, bug, answer); // before this answer's debt lands
    let moreBugs = false;
    const fixed = rand() * 100 < chance;
    state.debt = Math.min(METER_MAX, state.debt + answer.debt);
    addBacklog(state, Math.round(answer.debt * BUGS_PER_DEBT_POINT)); // tech debt makes more bugs
    state.suspicion = Math.min(METER_MAX, state.suspicion + answerSuspicion(state, answer));

    if (fixed) {
      state.backlog = Math.max(0, state.backlog - 1);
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
  const aiAskCost = (state) => Math.max(1, Math.round(AI_ASK_COST * (1 - state.aiTiers.efficiency * EFFICIENCY_CUT_PER_TIER)));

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
      suspicion: randInt(rand, type.suspicion[0], type.suspicion[1]),
    };
  }

  // Ask the AI about a bug (again replaces its last answer). Costs time and usage.
  function askAI(state, bugId, rand) {
    rand = rand || Math.random;
    const bug = findBug(state, bugId);
    if (!bug || !isAIStage(state) || blocked(state)) return { ok: false };
    if (!spend(state, aiAskMinutes(state))) return { ok: false, reason: 'time' };
    state.aiUsageToday += aiAskCost(state);
    bug.aiAnswer = makeAIAnswer(state, rand);
    state.stats.aiAsks++;
    return { ok: true, line: aiSays(state, 'ask', rand) };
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

  // Stage 2 goal: every track at SUB_AGENT_TIER. Progress counts tiers up to it.
  const subAgentProgress = (state) => Content.AI_TRACKS.reduce(
    (sum, track) => sum + Math.min(SUB_AGENT_TIER, state.aiTiers[track.id]), 0);
  const subAgentGoal = () => Content.AI_TRACKS.length * SUB_AGENT_TIER;
  const canEnableSubAgents = (state) => isAIStage(state) && !blocked(state)
    && subAgentProgress(state) >= subAgentGoal();

  function enableSubAgents(state) {
    if (!canEnableSubAgents(state)) return { ok: false };
    state.stageComplete = true;
    return { ok: true };
  }

  function readCode(state, rand) {
    rand = rand || Math.random;
    if (blocked(state)) return { ok: false };
    if (state.debt <= 0) return { ok: false, reason: 'no-debt' };
    if (!spend(state, actionMinutes(state, 'readCode'))) return { ok: false, reason: 'time' };
    state.debt = Math.max(0, state.debt - READ_CODE_DEBT);
    return { ok: true, line: pick(rand, Jokes.READ_CODE) };
  }

  // ---------- Reviews and strikes ----------

  // Strikes wear off STRIKE_EXPIRY_DAYS workdays after the newest one.
  function expireStrikes(state) {
    const newest = Math.max.apply(null, state.strikes.concat([0]));
    if (newest && state.day - newest >= STRIKE_EXPIRY_DAYS) state.strikes = [];
  }

  // A review answer's pass chance in %, after upgrades (shown to the player).
  function reviewPassChance(state, answer) {
    return Math.min(SUCCESS_MAX, answer.pass + upgradeEffects(state).reviewPassBonus);
  }

  // Answer the waiting surprise review. Returns { passed, fired, line, letter }.
  function answerReview(state, answerIndex, rand) {
    rand = rand || Math.random;
    if (state.pendingReview === null) return { ok: false };
    const question = Jokes.REVIEW_QUESTIONS[state.pendingReview];
    const answer = question.answers[answerIndex];
    if (!answer) return { ok: false };
    state.pendingReview = null;
    state.suspicion = SUSPICION_AFTER_REVIEW;
    const passed = rand() * 100 < reviewPassChance(state, answer);
    if (passed) return { ok: true, passed, line: pick(rand, Jokes.REVIEW_PASSED) };

    state.strikes.push(state.day);
    const result = { ok: true, passed, line: pick(rand, Jokes.REVIEW_FAILED), fired: false };
    if (state.strikes.length >= STRIKES_TO_FIRE) Object.assign(result, fire(state, rand));
    return result;
  }

  // Fired: you lose half your money and today, and are rehired next morning
  // with a clean slate. (Where to restart is still an open design question.)
  function fire(state, rand) {
    const letter = pick(rand, Jokes.LETTERS_FIRED);
    state.letters.push({ kind: 'fired', day: state.day, text: letter });
    state.stats.fired++;
    state.money = Math.floor(state.money * FIRED_MONEY_KEPT);
    state.strikes = [];
    state.suspicion = 0;
    state.minute = WORKDAY_MINUTES; // the rest of the day is gone
    return { fired: true, letter, rehired: pick(rand, Jokes.REHIRED) };
  }

  // ---------- End of day ----------

  // Tonight's bill so far, without the joke line (shown on the End day button).
  function expensesSoFar(state) {
    return livingCost(state.day) + (isAIStage(state) ? POWER_BILL + state.aiUsageToday : 0);
  }

  function livingCost(day) {
    const risingWeeks = Math.min(weekOf(day), LIVING_COST_MAX_WEEKS) - 1;
    return LIVING_COST_START + LIVING_COST_WEEKLY_RISE * risingWeeks;
  }

  // Ends the workday: pays expenses, handles overdraft, starts the next day.
  // Returns a summary for the end-of-day pop-up.
  function endDay(state, rand) {
    rand = rand || Math.random;
    if (blocked(state)) return { ok: false };
    const extra = pick(rand, Jokes.RECEIPT_EXTRAS);
    const receipt = [['Living costs', livingCost(state.day)]];
    if (isAIStage(state)) {
      receipt.push(['Power bill (AI computer)', POWER_BILL]);
      if (state.aiUsageToday) receipt.push([pick(rand, Jokes.AI_USAGE_LABELS), state.aiUsageToday]);
    }
    receipt.push(extra);
    const total = receipt.reduce((sum, row) => sum + row[1], 0);
    const summary = {
      ok: true,
      day: state.day,
      earned: state.earnedToday,
      receipt,
      total,
      line: pick(rand, Jokes.DAY_END),
      backlogFrom: state.backlogAtDayStart, // the backlog this morning...
      backlogTo: state.backlog,             // ...and now
      warning: false,  // went into overdraft today
      broke: false,    // still in overdraft from yesterday: lost
    };

    state.money -= total;
    if (state.money < 0) {
      if (state.overdraft) {
        // Two days running without paying: broke. Debts are written off.
        summary.broke = true;
        summary.letter = pick(rand, Jokes.LETTERS_BROKE);
        summary.freshStart = pick(rand, Jokes.FRESH_START);
        state.letters.push({ kind: 'broke', day: state.day, text: summary.letter });
        state.stats.broke++;
        state.money = 0;
        state.overdraft = false;
      } else {
        summary.warning = true;
        state.overdraft = true;
      }
    } else {
      state.overdraft = false;
    }

    // Next morning.
    state.day++;
    state.minute = 0;
    state.earnedToday = 0;
    state.backlogAtDayStart = state.backlog;
    state.aiUsageToday = 0;
    if (isAIStage(state)) aiSays(state, 'morning', rand);
    const decay = SUSPICION_DECAY_PER_DAY + upgradeEffects(state).suspicionDecay;
    state.suspicion = Math.max(0, state.suspicion - decay);
    expireStrikes(state);
    summary.newBugs = refillBugs(state, rand);
    summary.weekStarted = (state.day - 1) % DAYS_PER_WEEK === 0;
    summary.nextLivingCost = livingCost(state.day);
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
    WORKDAY_MINUTES, DAY_START_MINUTE, METER_MAX, STRIKES_TO_FIRE, AI_COMPUTER_COST, BACKLOG_START,
    SAVE_VERSION, READ_CODE_DEBT, CLASS_SUCCESS_BONUS, CLASS_SUSPICION_DROP, SUB_AGENT_TIER, POWER_BILL,
    // state
    newGame, newGameAtStage2, migrate, findBug, weekOf, livingCost, expensesSoFar,
    // time
    actionMinutes, minutesLeft, fits, clockMinute, blocked,
    // actions
    copyError, isCopied, autoCopy, search, hasQuickSearch, quickSearch, successChance, answerSuspicion, chooseAnswer, readCode,
    answerReview, reviewPassChance, endDay, buyUpgrade, hasUpgrade, upgradeNeeded, nextUpgrade, nextClass, takeClass,
    canBuildAI, buildAI,
    // stage 2
    isAIStage, aiMood, aiSays, aiAskMinutes, aiAskCost, askAI, useAIAnswer, nextAITier, upgradeAI,
    subAgentProgress, subAgentGoal, canEnableSubAgents, enableSubAgents,
  };
});
