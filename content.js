// Game content as plain data: error messages, Dev Search answer types, action
// times and office upgrades. Edit this file to change what is in the game;
// the rules that use it live in economy.js and the jokes in jokes.js.
// No page (DOM) code, so it loads in Node with require() for testing.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Content = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Real error messages. They repeat: each new bug picks one at random.
  // `source` is shown above the message, like a language tag.
  const ERRORS = [
    { source: 'JavaScript', text: "TypeError: Cannot read properties of undefined (reading 'map')" },
    { source: 'JavaScript', text: 'Uncaught ReferenceError: $ is not defined' },
    { source: 'JavaScript', text: 'TypeError: undefined is not a function' },
    { source: 'JavaScript', text: 'SyntaxError: Unexpected token \'<\', "<!DOCTYPE "... is not valid JSON' },
    { source: 'JavaScript', text: 'RangeError: Maximum call stack size exceeded' },
    { source: 'Browser', text: "Access to fetch at 'https://api.example.com/data' from origin 'http://localhost:3000' has been blocked by CORS policy: No 'Access-Control-Allow-Origin' header is present on the requested resource." },
    { source: 'Python', text: "ModuleNotFoundError: No module named 'requests'" },
    { source: 'Python', text: 'IndentationError: unexpected indent' },
    { source: 'Python', text: "KeyError: 'id'" },
    { source: 'Python', text: "TypeError: 'NoneType' object is not subscriptable" },
    { source: 'Python', text: "UnicodeDecodeError: 'utf-8' codec can't decode byte 0xff in position 0: invalid start byte" },
    { source: 'Java', text: 'Exception in thread "main" java.lang.NullPointerException' },
    { source: 'Java', text: 'java.lang.OutOfMemoryError: Java heap space' },
    { source: 'Java', text: 'java.lang.ClassNotFoundException: com.mysql.cj.jdbc.Driver' },
    { source: 'C', text: 'Segmentation fault (core dumped)' },
    { source: 'C', text: "undefined reference to `main'" },
    { source: 'C++', text: "error: expected ';' before '}' token" },
    { source: 'Git', text: 'fatal: refusing to merge unrelated histories' },
    { source: 'Git', text: "error: failed to push some refs to 'origin'" },
    { source: 'Git', text: 'CONFLICT (content): Merge conflict in package.json' },
    { source: 'npm', text: 'npm ERR! code ERESOLVE\nnpm ERR! ERESOLVE unable to resolve dependency tree' },
    { source: 'Node.js', text: "Error: Cannot find module 'react'" },
    { source: 'MySQL', text: "ERROR 1064 (42000): You have an error in your SQL syntax; check the manual that corresponds to your MySQL server version for the right syntax to use near '' at line 1" },
    { source: 'PostgreSQL', text: 'ERROR: duplicate key value violates unique constraint "users_pkey"' },
    { source: 'Docker', text: 'Bind for 0.0.0.0:8080 failed: port is already allocated.' },
    { source: 'Python', text: 'OSError: [Errno 98] Address already in use' },
    { source: 'SSH', text: 'Permission denied (publickey).' },
    { source: 'Bash', text: 'bash: ./deploy.sh: Permission denied' },
  ];

  // Dev Search answer types. Each search shows ANSWERS_PER_SEARCH different
  // types. The numbers are random within each [low, high] range; `minutes` is
  // fixed per type, so time is a known cost. Balance rule: the longer an
  // answer takes, the better its success is compared with the debt and
  // suspicion it adds. The exception is Ask a coworker: fast and almost sure
  // to work, but very suspicious. Sponsored results are bad at everything on
  // purpose. Listed from fastest to slowest. Titles and flavour lines are in jokes.js (by `id`).
  //   success:   base chance of fixing the bug, in % (tech debt lowers it)
  //   debt:      tech debt added, win or lose
  //   suspicion: suspicion added, win or lose
  const ANSWER_TYPES = [
    { id: 'forum', minutes: 10, success: [10, 25], debt: [1, 3], suspicion: [1, 3] },
    { id: 'coworker', minutes: 10, success: [85, 99], debt: [0, 0], suspicion: [25, 40] },
    { id: 'sponsored', minutes: 15, success: [5, 15], debt: [10, 16], suspicion: [8, 14] },
    { id: 'trycatch', minutes: 15, success: [55, 70], debt: [14, 20], suspicion: [6, 10] },
    { id: 'accepted', minutes: 30, success: [75, 88], debt: [4, 8], suspicion: [1, 3] },
    { id: 'blog', minutes: 45, success: [85, 95], debt: [2, 5], suspicion: [0, 2] },
  ];

  // How long each of your own actions takes, in minutes (before upgrades).
  const ACTION_MINUTES = {
    copy: 5,       // Copy error message
    search: 10,    // Search in Dev Search
    readCode: 120, // Read the code: lowers tech debt, pays nothing
  };

  // Office upgrades, bought once with money. `effect` keys:
  //   autoCopy: every error message is already copied (no copy step)
  //   searchMinutes / readCodeMinutes: that action now takes this long
  //   quickSearch: a Search button on each bug in the list (copies too, if needed)
  //   noSponsored: Dev Search stops showing sponsored results
  //   suspicionMultiplier: suspicion from answers is multiplied by this (several multiply together)
  //   suspicionDecay: suspicion fades this much more each night
  //   reviewPassBonus: added to the pass chance (in %) of every review answer
  // `group` sorts them in the Shop: 'speed' or 'suspicion'. Within a group they
  // must be bought in the order listed here (each one needs the one before it).
  const UPGRADES = [
    { id: 'ctrl-c', group: 'speed', name: 'Learn Ctrl+C', cost: 40, effect: { autoCopy: true },
      text: 'Error messages are copied for you. No more copy step (saves 5 min a try).' },
    { id: 'second-monitor', group: 'speed', name: 'Dual monitors', cost: 90, effect: { quickSearch: true },
      text: 'Adds a Search button to every bug in the list: one tap to search, then pick an answer.' },
    { id: 'ad-blocker', group: 'speed', name: 'Ad blocker', cost: 120, effect: { noSponsored: true },
      text: 'No more sponsored results in Dev Search.' },
    { id: 'headphones', group: 'speed', name: 'Noise-canceling headphones', cost: 150, effect: { readCodeMinutes: 90 },
      text: 'Read the code takes 1 h 30 min instead of 2 h.' },

    { id: 'mouse-jiggler', group: 'suspicion', name: 'Mouse jiggler', cost: 50, effect: { suspicionDecay: 10 },
      text: 'Always shows you as online. Suspicion fades 10% more each night.' },
    { id: 'deep-work', group: 'suspicion', name: '"Deep work" calendar block', cost: 70, effect: { suspicionMultiplier: 0.8 },
      text: 'Nobody bothers you between 9 and 5. Answers add 20% less suspicion.' },
    { id: 'buzzwords', group: 'suspicion', name: 'Buzzword cheat sheet', cost: 110, effect: { reviewPassBonus: 15 },
      text: '"Synergy", "scalable", "circle back". +15% chance to pass a review.' },
    { id: 'spreadsheet', group: 'suspicion', name: 'Busy-looking spreadsheet', cost: 180, effect: { suspicionMultiplier: 0.75 },
      text: 'Kept open on your second screen. Answers add 25% less suspicion.' },
    { id: 'rgb', group: 'suspicion', name: 'RGB lighting', cost: 400, effect: { suspicionMultiplier: 0.85 },
      text: '+0% performance. Looks like serious work: answers add 15% less suspicion.' },
  ];

  // Classes: a repeatable upgrade in tiers, taken in order. Each tier taken
  // adds CLASS_SUCCESS_BONUS (economy.js) to every answer's chance for good,
  // and lowers suspicion by CLASS_SUSPICION_DROP right away (you look like
  // you're learning). The joke for each tier is in jokes.js (CLASS_TAKEN).
  const CLASSES = [
    { name: 'Watch a YouTube tutorial at 2× speed', cost: 30 },
    { name: 'Online course (90% off, ends today)', cost: 70 },
    { name: 'Weekend coding bootcamp', cost: 130 },
    { name: 'Night class at the community college', cost: 210 },
    { name: 'Cloud certification exam', cost: 300 },
  ];

  // ---------- Stage 2: your own AI ----------

  // What the AI can answer when you ask it about a bug. Each ask gives ONE
  // answer, picked by `weight` (bigger = more common). Same fields as Dev
  // Search answers; the Accuracy and Speed tracks improve them (economy.js).
  // Titles and flavour lines are in jokes.js (AI_ANSWERS, by `id`).
  const AI_ANSWER_TYPES = [
    { id: 'right', weight: 40, minutes: 10, success: [80, 95], debt: [2, 6], suspicion: [3, 6] },
    { id: 'rewrite', weight: 20, minutes: 30, success: [70, 90], debt: [20, 30], suspicion: [5, 10] },
    { id: 'cant-see', weight: 20, minutes: 15, success: [40, 60], debt: [5, 10], suspicion: [2, 5] },
    { id: 'confident', weight: 12, minutes: 10, success: [10, 25], debt: [3, 8], suspicion: [3, 6] },
    { id: 'made-up', weight: 8, minutes: 10, success: [5, 15], debt: [5, 10], suspicion: [5, 10] },
  ];

  // AI upgrade tracks: tiers bought in order, each paid up front. Only the
  // next tier of each track shows in the Shop. What a tier does is set in
  // economy.js (SPEED_CUT_PER_TIER and friends); names are computer parts.
  const AI_TRACKS = [
    { id: 'speed', name: 'Speed', does: 'AI asks and fixes take less of your day.', tiers: [
      { name: 'Used graphics card from a crypto miner', cost: 600 },
      { name: 'Faster SSD', cost: 1100 },
      { name: 'Liquid cooler', cost: 1800 },
      { name: 'Second graphics card', cost: 3000 },
      { name: 'Overclock everything', cost: 4800 },
    ] },
    { id: 'efficiency', name: 'Efficiency', does: 'Each AI request costs less.', tiers: [
      { name: 'Undervolt the graphics card', cost: 500 },
      { name: 'Smaller model, same confidence', cost: 1000 },
      { name: 'Cache the answers it gave last time', cost: 1700 },
      { name: 'Solar panel on the balcony', cost: 2800 },
      { name: 'Run it at night when power is cheap', cost: 4400 },
    ] },
    { id: 'accuracy', name: 'Accuracy', does: 'AI answers work more often and add less debt.', tiers: [
      { name: 'Feed it the documentation', cost: 700 },
      { name: 'More RAM', cost: 1200 },
      { name: 'Feed it your old bug fixes', cost: 2000 },
      { name: 'Bigger model', cost: 3200 },
      { name: '"Think step by step"', cost: 5000 },
    ] },
  ];

  return { ERRORS, ANSWER_TYPES, ACTION_MINUTES, UPGRADES, CLASSES, AI_ANSWER_TYPES, AI_TRACKS };
});
