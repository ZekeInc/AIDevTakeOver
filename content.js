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
  // fixed per type, so time is a known cost. The fast answers are the risky
  // ones on purpose. Titles and flavour lines are in jokes.js (by `id`).
  //   success:   base chance of fixing the bug, in % (tech debt lowers it)
  //   debt:      tech debt added, win or lose
  //   suspicion: suspicion added, win or lose
  const ANSWER_TYPES = [
    { id: 'accepted', minutes: 30, success: [70, 90], debt: [3, 8], suspicion: [0, 3] },
    { id: 'forum', minutes: 10, success: [5, 20], debt: [0, 2], suspicion: [0, 2] },
    { id: 'blog', minutes: 45, success: [55, 75], debt: [10, 16], suspicion: [0, 3] },
    { id: 'coworker', minutes: 20, success: [75, 92], debt: [0, 0], suspicion: [12, 20] },
    { id: 'sponsored', minutes: 15, success: [20, 45], debt: [3, 7], suspicion: [3, 6] },
    { id: 'trycatch', minutes: 15, success: [70, 88], debt: [10, 16], suspicion: [4, 8] },
  ];

  // How long each of your own actions takes, in minutes (before upgrades).
  const ACTION_MINUTES = {
    copy: 5,       // Copy error message
    search: 10,    // Search in Dev Search
    readCode: 120, // Read the code: lowers tech debt, pays nothing
  };

  // Office upgrades, bought once with money. `effect` keys:
  //   copyMinutes / searchMinutes / readCodeMinutes: that action now takes this long
  //   noSponsored: Dev Search stops showing sponsored results
  //   suspicionMultiplier: suspicion from answers is multiplied by this
  const UPGRADES = [
    { id: 'ctrl-c', name: 'Learn Ctrl+C', cost: 150, effect: { copyMinutes: 1 },
      text: 'Copy error message takes 1 min instead of 5.' },
    { id: 'second-monitor', name: 'Second monitor', cost: 400, effect: { searchMinutes: 5 },
      text: 'Searching takes 5 min instead of 10.' },
    { id: 'ad-blocker', name: 'Ad blocker', cost: 700, effect: { noSponsored: true },
      text: 'No more sponsored results in Dev Search.' },
    { id: 'headphones', name: 'Noise-canceling headphones', cost: 1000, effect: { readCodeMinutes: 90 },
      text: 'Read the code takes 1 h 30 min instead of 2 h.' },
    { id: 'spreadsheet', name: 'Busy-looking spreadsheet', cost: 1600, effect: { suspicionMultiplier: 0.75 },
      text: 'Kept open on your second screen. Answers add 25% less suspicion.' },
  ];

  return { ERRORS, ANSWER_TYPES, ACTION_MINUTES, UPGRADES };
});
