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
  // answer takes, the better its success is compared with the debt it adds.
  // The exception is Ask a coworker: fast, almost sure to work and no debt,
  // but they only help COWORKER_HELPS_PER_DAY times a day (economy.js).
  // Sponsored results are bad at everything on purpose. Fastest to slowest. Titles and flavour lines are in jokes.js (by `id`).
  //   success:   base chance of fixing the bug, in % (tech debt lowers it)
  //   debt:      tech debt added, win or lose
  const ANSWER_TYPES = [
    { id: 'forum', minutes: 10, success: [10, 25], debt: [1, 3] },
    { id: 'coworker', minutes: 10, success: [85, 99], debt: [0, 0] },
    { id: 'sponsored', minutes: 15, success: [5, 15], debt: [10, 16] },
    { id: 'trycatch', minutes: 15, success: [55, 70], debt: [14, 20] },
    { id: 'accepted', minutes: 30, success: [75, 88], debt: [4, 8] },
    { id: 'blog', minutes: 45, success: [85, 95], debt: [2, 5] },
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
  // `group` sorts them in the Shop (only 'speed' for now). Within a group they
  // must be bought in the order listed here (each one needs the one before it).
  const UPGRADES = [
    { id: 'ctrl-c', group: 'speed', name: 'Learn Ctrl+C', cost: 20, effect: { autoCopy: true },
      text: 'Error messages are copied for you. No more copy step (saves 5 min a try).' },
    { id: 'second-monitor', group: 'speed', name: 'Dual monitors', cost: 40, effect: { quickSearch: true },
      text: 'Adds a Search button to every bug in the list: one tap to search, then pick an answer.' },
    { id: 'ad-blocker', group: 'speed', name: 'Ad blocker', cost: 60, effect: { noSponsored: true },
      text: 'No more sponsored results in Dev Search.' },
    { id: 'headphones', group: 'speed', name: 'Noise-canceling headphones', cost: 80, effect: { readCodeMinutes: 90 },
      text: 'Read the code takes 1 h 30 min instead of 2 h.' },
  ];

  // Classes: a repeatable upgrade in tiers, taken in order. Each tier taken
  // adds CLASS_SUCCESS_BONUS (economy.js) to every answer's chance for good. The joke for each tier is in jokes.js (CLASS_TAKEN).
  const CLASSES = [
    { name: 'Watch a YouTube tutorial at 2× speed', cost: 20 },
    { name: 'Online course (90% off, ends today)', cost: 40 },
    { name: 'Weekend coding bootcamp', cost: 60 },
    { name: 'Night class at the community college', cost: 100 },
    { name: 'Cloud certification exam', cost: 150 },
  ];

  // ---------- Stage 2: your own AI ----------

  // What the AI can answer when you ask it about a bug. Each ask gives ONE
  // answer, picked by `weight` (bigger = more common). Same fields as Dev
  // Search answers; the Accuracy and Speed tracks improve them (economy.js).
  // Titles and flavour lines are in jokes.js (AI_ANSWERS, by `id`).
  const AI_ANSWER_TYPES = [
    { id: 'right', weight: 40, minutes: 10, success: [80, 95], debt: [2, 6] },
    { id: 'rewrite', weight: 20, minutes: 30, success: [70, 90], debt: [20, 30] },
    { id: 'cant-see', weight: 20, minutes: 15, success: [40, 60], debt: [5, 10] },
    { id: 'confident', weight: 12, minutes: 10, success: [10, 25], debt: [3, 8] },
    { id: 'made-up', weight: 8, minutes: 10, success: [5, 15], debt: [5, 10] },
  ];

  // AI upgrade tracks: tiers bought in order, each paid up front. Only the
  // next tier of each track shows in the Shop. What a tier does is set in
  // economy.js (SPEED_CUT_PER_TIER and friends); names are computer parts.
  const AI_TRACKS = [
    { id: 'speed', name: 'Speed', does: 'AI asks and fixes take less of your day.', tiers: [
      { name: 'Used graphics card from a crypto miner', cost: 130 },
      { name: 'Faster SSD', cost: 240 },
      { name: 'Liquid cooler', cost: 400 },
      { name: 'Second graphics card', cost: 660 },
      { name: 'Overclock everything', cost: 1060 },
    ] },
    { id: 'efficiency', name: 'Efficiency', does: 'More AI asks per day.', tiers: [
      { name: 'Undervolt the graphics card', cost: 110 },
      { name: 'Smaller model, same confidence', cost: 220 },
      { name: 'Cache the answers it gave last time', cost: 370 },
      { name: 'Solar panel on the balcony', cost: 620 },
      { name: 'Run it at night when power is cheap', cost: 970 },
    ] },
    { id: 'accuracy', name: 'Accuracy', does: 'AI answers work more often and add less debt.', tiers: [
      { name: 'Feed it the documentation', cost: 150 },
      { name: 'More RAM', cost: 260 },
      { name: 'Feed it your old bug fixes', cost: 440 },
      { name: 'Bigger model', cost: 700 },
      { name: '"Think step by step"', cost: 1100 },
    ] },
  ];

  // ---------- Stage 3: sub-agents ----------

  // Sub-agent types, bought in the Hire menu. Each extra one of a type costs
  // more (HIRE_COST_GROWTH in economy.js). Numbers are per workday:
  //   role 'fix':   fixes `fixes` bugs and adds `debt` tech debt
  //   role 'clean': removes `cleans` tech debt
  //   role 'hire':  hires `hires` Junior agents for free at the end of each day
  //   requests:     AI requests it uses a day. The team shares a daily request
  //                 limit (rate limit); agents past the limit sit idle that day.
  // `joke` shows in the Hire menu.
  const AGENT_TYPES = [
    { id: 'intern', role: 'fix', name: 'Intern agent', cost: 100, fixes: 3, debt: 0.25, requests: 1,
      joke: 'Commits straight to main.' },
    { id: 'junior', role: 'fix', name: 'Junior agent', cost: 1100, fixes: 20, debt: 0.4, requests: 2,
      joke: 'Asks the AI for help. The AI is itself.' },
    { id: 'senior', role: 'fix', name: 'Senior agent', cost: 12000, fixes: 140, debt: 0.3, requests: 5,
      joke: 'Refuses to work on Fridays. Is software.' },
    { id: 'tenx', role: 'fix', name: '10x agent', cost: 60000, fixes: 1200, debt: 3, requests: 20,
      joke: 'Fast, confident, and wrong 10% of the time. At scale.' },
    { id: 'manager', role: 'hire', name: 'Agent that hires agents', cost: 20000, hires: 1, requests: 5,
      joke: 'Middle management, automated. Hires a Junior agent every day.' },
    { id: 'linter', role: 'clean', name: 'Linter bot', cost: 800, cleans: 1, requests: 1,
      joke: 'Complains about semicolons. Somehow it helps.' },
    { id: 'refactor', role: 'clean', name: 'Refactor agent', cost: 10000, cleans: 5, requests: 2,
      joke: 'Renames everything. Debt goes down anyway.' },
    { id: 'rust', role: 'clean', name: '"Rewrite it in Rust" agent', cost: 80000, cleans: 25, requests: 5,
      joke: 'Will not stop mentioning it.' },
  ];

  // The stage 3 skill tree, bought with money. `needs`: every one of these
  // must be owned first. `needsOneOf`: at least one of these (from another
  // branch) must be owned too, so one branch can't be maxed alone.
  // `effect` keys (economy.js: skillEffects):
  //   fixBonus:    added to the bug fixers' multiplier (1 + total)
  //   debtMult / hireMult: multiplied together
  //   limitMult:   the daily request limit is multiplied by this (several multiply together)
  //   managerHires: how many agents each "Agent that hires agents" hires a day
  //   managerHiresSenior: they hire Senior agents instead of Juniors
  const SKILLS = [
    { id: 'root', branch: 'root', name: 'Sub-agents: enabled', cost: 0, needs: [], effect: {},
      text: 'Your AI can run copies of itself.', joke: 'It named them all after itself.' },

    { id: 'parallel', branch: 'throughput', name: 'Parallel tasks', cost: 500, needs: ['root'], effect: { fixBonus: 0.25 },
      text: 'Bug fixers fix 25% more.', joke: 'Two bugs at once. Neither fixed properly. Both closed.' },
    { id: 'context', branch: 'throughput', name: 'Bigger context', cost: 4000, needs: ['parallel'], effect: { fixBonus: 0.5 },
      text: 'Bug fixers fix 50% more.', joke: 'It can read the whole codebase now. It wishes it couldn\'t.' },
    { id: 'batch', branch: 'throughput', name: 'Batch fixes', cost: 30000, needs: ['context'], effect: { fixBonus: 1 },
      text: 'Bug fixers fix 100% more.', joke: 'One commit, 4,000 bugs. Commit message: "stuff".' },
    { id: 'swarm', branch: 'throughput', name: 'Swarm mode', cost: 150000, needs: ['batch'],
      needsOneOf: ['reviews', 'hire-agents', 'small-models'], effect: { fixBonus: 2 },
      text: 'Bug fixers fix 200% more.', joke: 'They talk to each other now. In a language you can\'t read.' },

    { id: 'tests', branch: 'quality', name: 'Write tests (for real)', cost: 800, needs: ['root'], effect: { debtMult: 0.75 },
      text: 'Bug fixers add 25% less tech debt.', joke: 'The tests test the tests. It\'s tests all the way down.' },
    { id: 'reviews', branch: 'quality', name: 'Code reviews by agents', cost: 8000, needs: ['tests'], effect: { debtMult: 0.5 },
      text: 'Bug fixers add 50% less tech debt.', joke: '"Looks good to me." — every agent, about every agent.' },
    { id: 'self-healing', branch: 'quality', name: 'Self-healing code', cost: 120000, needs: ['reviews'],
      needsOneOf: ['context', 'hire-agents', 'small-models'], effect: { debtMult: 0.1 },
      text: 'Bug fixers add 90% less tech debt.', joke: 'The code now fixes itself. Nobody knows how. Nobody asks.' },

    { id: 'bulk', branch: 'scale', name: 'Bulk hiring discount', cost: 1000, needs: ['root'], effect: { hireMult: 0.8 },
      text: 'Sub-agents cost 20% less to hire.', joke: 'Buy 10, get 10.' },
    { id: 'hire-agents', branch: 'scale', name: 'Agents hire agents', cost: 15000, needs: ['bulk'], effect: { managerHires: 2 },
      text: 'Each "Agent that hires agents" hires 2 a day.', joke: 'The org chart is now a fractal.' },
    { id: 'franchise', branch: 'scale', name: 'Agent franchise', cost: 140000, needs: ['hire-agents'],
      needsOneOf: ['context', 'reviews', 'small-models'], effect: { hireMult: 0.5, managerHiresSenior: true },
      text: 'Hiring costs half, and managers hire Senior agents.', joke: 'You now own a staffing agency. Of yourself.' },

    { id: 'off-peak', branch: 'efficiency', name: 'Off-peak hours', cost: 600, needs: ['root'], effect: { limitMult: 3 },
      text: 'Daily request limit ×3.', joke: 'They work at 3 AM now. They don\'t mind.' },
    { id: 'small-models', branch: 'efficiency', name: 'Smaller models for easy bugs', cost: 6000, needs: ['off-peak'],
      effect: { limitMult: 4 }, text: 'Daily request limit ×4.', joke: 'Typos get the cheap model.' },
    { id: 'solar', branch: 'efficiency', name: 'Run it all on solar', cost: 100000, needs: ['small-models'],
      needsOneOf: ['context', 'reviews', 'hire-agents'], effect: { limitMult: 10 },
      text: 'Daily request limit ×10.', joke: 'Your own data center. On the balcony. The neighbours are concerned.' },
  ];

  // Branch order and names for the skill tree screen.
  const SKILL_BRANCHES = [
    { id: 'throughput', name: 'Throughput' },
    { id: 'quality', name: 'Quality' },
    { id: 'scale', name: 'Scale' },
    { id: 'efficiency', name: 'Efficiency' },
  ];

  return { ERRORS, ANSWER_TYPES, ACTION_MINUTES, UPGRADES, CLASSES, AI_ANSWER_TYPES, AI_TRACKS,
    AGENT_TYPES, SKILLS, SKILL_BRANCHES };
});
