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
    { id: 'speed', name: 'Speed', neededForSubAgents: true, does: 'AI asks and fixes take less of your day.', tiers: [
      { name: 'Used graphics card from a crypto miner', cost: 130 },
      { name: 'Faster SSD', cost: 240 },
      { name: 'Liquid cooler', cost: 400 },
    ] },
    { id: 'efficiency', name: 'Efficiency', does: 'More AI asks per day.', tiers: [
      { name: 'Undervolt the graphics card', cost: 110 },
      { name: 'Smaller model, same confidence', cost: 220 },
      { name: 'Cache the answers it gave last time', cost: 370 },
    ] },
    { id: 'accuracy', name: 'Accuracy', neededForSubAgents: true, does: 'AI answers work more often and add less debt.', tiers: [
      { name: 'Feed it the documentation', cost: 150 },
      { name: 'More RAM', cost: 260 },
      { name: 'Feed it your old bug fixes', cost: 440 },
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

  // The stage 3 skill tree, bought with money. Each branch is a long chain
  // bought in order (24 skills), built from the lists below by buildSkills.
  // Each skill multiplies one effect (economy.js: skillEffects):
  //   fixMult:     bug fixers fix this many times as much
  //   debtMult:    bug fixers add this many times the tech debt (0 = none)
  //   cleanMult:   cleanup agents remove this many times as much
  //   managerMult: each "Agent that hires agents" hires this many times as many
  //   limitMult:   the daily request limit is multiplied by this
  //   hireMult:    hiring costs this many times as much
  // A skill's price is the branch's firstCost × costGrowth ^ (its place − 1).
  // Tuning numbers for each branch are in SKILL_BRANCHES below.
  const SKILL_CHAINS = {
    // Every joke matches what its skill does (see SKILL_BRANCHES: Throughput =
    // bug fixers fix more; Quality = less tech debt, stronger cleanup; Scale =
    // hiring agents hire more; Efficiency = a higher request limit).
    throughput: [
      ['Parallel tasks', 'Two bugs at once. 30% more closed. Neither fixed properly.'],
      ['Bigger context window', 'It reads the whole codebase now, so it fixes faster. It wishes it couldn\'t.'],
      ['Batch fixes', 'One commit, 4,000 bugs. Commit message: "stuff".'],
      ['Autocomplete the autocomplete', 'It finishes your sentences. And 30% more tickets.'],
      ['Skip the stand-up', 'Fifteen minutes a day, times a thousand agents, all spent fixing.'],
      ['Speed-read stack traces', 'Reads line 1 only. Fixes 30% faster. Line 1 is never the problem.'],
      ['Two keyboards each', 'Twice the typing. Nobody knows where the second one plugs in.'],
      ['Fix on save', 'Every Ctrl+S closes a ticket.'],
      ['Copy-paste at scale', 'The same fix, everywhere, all at once. Bug count drops fast.'],
      ['Caffeine for GPUs', 'Not how GPUs work. Fixes faster anyway.'],
      ['Swarm mode', 'They fix in swarms now. Bugs don\'t stand a chance.'],
      ['Hive mind', 'One agent learns a fix. They all apply it at once.'],
      ['Stack Overflow, cached', 'Every answer offline, so no waiting. Even the wrong ones.'],
      ['Merge without looking', 'Reviews took time. Now that time goes to fixing.'],
      ['Infinite tabs', 'The RAM is screaming. The bugs are closing.'],
      ['10,000x engineers', 'Each one fixes like 10,000 engineers. Each one also has a podcast.'],
      ['Fix bugs before they\'re filed', 'The tickets arrive already closed.'],
      ['Time zone arbitrage', 'It\'s always 9 AM somewhere on the server, so fixing never stops.'],
      ['Overclocked agents', 'The fans sound like a jet. The fixes come out faster.'],
      ['Quantum debugging', 'Fixes every possible version of the bug at once.'],
      ['Bugs fix themselves out of fear', 'They\'ve heard about the agents. They close themselves.'],
      ['Fix by vibes', 'It doesn\'t read the code. It feels it. Faster.'],
      ['Ship at the speed of light', 'Fixes arrive before the bugs do.'],
      ['Singularity (sprint edition)', 'The sprint ended. So did most of the bugs.'],
    ],
    quality: [
      ['Write tests (for real)', 'The tests catch the mess before it becomes debt.'],
      ['Code reviews by agents', 'Agents review agents. Less debt gets through. "LGTM" got rarer.'],
      ['Lint on save', 'Tabs versus spaces: settled by force. The debt shrinks.'],
      ['Types everywhere', 'Even the comments have types. Fewer mistakes, less debt.'],
      ['Read the error message', 'Revolutionary. Fewer bad fixes, less debt.'],
      ['Delete dead code', 'Half the codebase was never called. Cleanup goes faster without it.'],
      ['Comments that are true', 'A first for this company. Cleanup agents finally know what things do.'],
      ['Pair programming', 'Agent and agent. One writes, one stops the debt. They argue in JSON.'],
      ['Rubber duck cluster', 'A thousand ducks catch a thousand mistakes before they become debt.'],
      ['Static analysis', 'It found 40,000 problems. Cleanup fixed them out of spite.'],
      ['Mutation testing', 'The tests now test the tests. Even less debt slips by.'],
      ['Documentation someone read', 'Cleanup agents read the docs. They clean 50% faster.'],
      ['One way to do things', 'There were nine. Eight were deleted. Less to clean up.'],
      ['No more TODOs', 'Every TODO done or deleted. Probably deleted. Debt down either way.'],
      ['Self-healing code', 'The code cleans up after itself. Nobody asks how.'],
      ['Formal proofs', 'Mathematically, it adds less debt. Practically, also yes.'],
      ['Roll back before it breaks', 'Bad fixes undo themselves before they become debt.'],
      ['Tame the chaos monkey', 'It has a desk job now. It does cleanup.'],
      ['Staging equals production', '"Works on my machine" is finally true. Less debt.'],
      ['Zero warnings', 'The console is empty. Cleanup has nothing left to argue with.'],
      ['The code reviews itself', 'It is a harsh critic. Very little debt gets past it.'],
      ['Perfect variable names', 'No more "temp2_final_REAL". Cleanup goes much faster.'],
      ['Compiles on the first try', 'Hardly any debt left to add. The agents held a moment of silence.'],
      ['Zero tech debt', 'The debt is gone. The accountants are confused.'],
    ],
    scale: [
      ['Agents hire agents', 'Your hiring agents hire 30% more. The org chart is now a fractal.'],
      ['Hiring pipeline', 'Applications in, more agents out.'],
      ['Referral bonuses', 'Every agent knows a guy. The guy is also them. Hired.'],
      ['Org chart v2', 'Same boxes, more lines, more hires.'],
      ['Middle management', 'Agents that manage agents that hire even more agents.'],
      ['Onboarding in 1 ms', 'New hires start instantly, so the hiring agents hire more.'],
      ['Recruiters for recruiters', 'It\'s recruiters all the way down. Hiring speeds up.'],
      ['Hire senior agents', 'Your hiring agents only hire Seniors now.'],
      ['Offshore to another server', 'Same rack, more hires. Different country, technically.'],
      ['Job fairs in RAM', 'Free pens. The pens get hired too.'],
      ['Agent franchise', 'You own a staffing agency now. Of yourself. Hiring is up.'],
      ['Unlimited PTO', 'Great for recruiting. Nobody takes it. They\'re agents.'],
      ['Agents hire agents hire agents', 'It goes deeper than you think. So does the headcount.'],
      ['Fractal org chart', 'Zoom in on any box: it\'s hiring.'],
      ['Poach the 10x agents', 'Your hiring agents only hire 10x agents now.'],
      ['Headcount: yes', 'Finance stopped asking how many to hire.'],
      ['Mergers and acquisitions', 'You bought a company. Everyone there is now hiring for you. It was you.'],
      ['Agent union', 'Their only demand: hire more agents. Granted.'],
      ['Departments of one', 'Every agent is a VP now. Every VP hires.'],
      ['Holding company', 'It holds the company that hires the agents. More of them.'],
      ['Agent nation', 'They have a flag. It\'s a hiring sign.'],
      ['Galactic HR', 'Hiring across solar systems. Annual reviews take light-years.'],
      ['Infinite headcount', 'The spreadsheet ran out of rows. Hiring didn\'t stop.'],
      ['Agents all the way down', 'Nobody knows who hired the first one. It was you.'],
    ],
    efficiency: [
      ['Off-peak hours', 'They work at 3 AM now, when requests are cheap. Limit ×3.'],
      ['Smaller models for easy bugs', 'Typos get the cheap model, so three times as many requests fit.'],
      ['Cache the answers', 'Same question, same wrong answer, no new request.'],
      ['Prompt compression', '"Fix bug pls." Three requests fit where one did.'],
      ['Appeal the rate limit', 'You wrote a very nice email. They tripled it.'],
      ['A second API key', 'And a third. Three times the requests. Don\'t tell anyone.'],
      ['Enterprise plan', 'A higher limit. It came with a fleece vest.'],
      ['Run it all on solar', 'Free power, more requests. The neighbours are concerned.'],
      ['Basement server rack', 'Your own servers, your own limit. It floods in spring.'],
      ['Liquid cooling', 'Cooler servers handle three times the requests.'],
      ['Your own data center', 'It used to be the garage. Now it serves requests.'],
      ['Bulk token deal', 'Tokens bought by the pallet. The limit triples.'],
      ['Batch API', 'Half price if you can wait. More requests either way.'],
      ['Dedicated capacity', 'A whole GPU cluster just for your requests. Your name is spelled wrong on it.'],
      ['Data center in the ocean', 'Free cooling, triple the requests. The fish have opinions.'],
      ['Nuclear power plant', 'Unlimited power, almost unlimited requests.'],
      ['Undersea cables', 'Yours. All of them. Requests travel faster.'],
      ['Buy the AI company', 'You are now your own rate limit. You raised it.'],
      ['Your own chip factory', 'Chips with your face on them. Three times the requests.'],
      ['Orbital data center', 'Latency: bad. Request limit: huge. Views: incredible.'],
      ['Dyson swarm (beta)', 'The sun powers your requests now. It\'s a subscription.'],
      ['Moon server farm', 'Low gravity, low temperatures, triple the requests.'],
      ['Borrow compute from the future', 'Future you will pay for these requests. Future you is fine with it.'],
      ['Rate limit: removed', 'Trillions of requests a day. There was never a limit.'],
    ],
  };

  // Endless skills: no last level. Each level does `effect` again and costs
  // `costGrowth` times the last one. `needs`: the skill that unlocks it; it's
  // drawn as a side branch off that skill, hidden until it's owned.
  const ENDLESS_SKILLS = [
    { id: 'cheaper-hiring', branch: 'scale', name: 'Negotiate harder', needs: 'scale-4',
      effect: { hireMult: 0.5 }, firstCost: 1000, costGrowth: 4,
      text: 'Hiring costs half as much.', joke: 'You asked for a discount. You gave it to yourself.' },
  ];

  // Named skills at these places also need a skill from another branch (a
  // merge): place p needs place p/2 of the branch 1–3 lanes over.
  const MERGE_PLACES = [8, 16, 24];

  // The other branch's skill a merge place needs (none for other places).
  function mergeNeed(branches, branch, place) {
    if (MERGE_PLACES.indexOf(place) === -1) return [];
    const index = branches.indexOf(branch);
    const other = branches[(index + 1 + (place % 3)) % branches.length];
    return [other.id + '-' + (place / 2)];
  }

  // Builds the 24-skill chains from SKILL_CHAINS and SKILL_BRANCHES: ids
  // 'throughput-1' … 'throughput-24', each needing the one before it.
  function buildSkills(branches) {
    const skills = [{ id: 'root', branch: 'root', name: 'Sub-agents: enabled', cost: 0, needs: [], effect: {},
      text: 'Your AI can run copies of itself.', joke: 'It named them all after itself.' }];
    branches.forEach((branch) => {
      SKILL_CHAINS[branch.id].forEach((entry, index) => {
        const place = index + 1;
        const effect = {};
        effect[branch.effectKey] = branch.perSkill;
        if (branch.extraEffect) Object.keys(branch.extraEffect).forEach((key) => { effect[key] = branch.extraEffect[key]; });
        const special = branch.special && branch.special[place];
        if (special) Object.keys(special.effect).forEach((key) => { effect[key] = special.effect[key]; });
        skills.push({
          id: branch.id + '-' + place,
          branch: branch.id,
          place,
          name: entry[0],
          joke: entry[1],
          cost: Math.round(branch.firstCost * Math.pow(branch.costGrowth, index)),
          needs: [index === 0 ? 'root' : branch.id + '-' + index].concat(mergeNeed(branches, branch, place)),
          effect,
          text: special ? special.text : branch.text,
        });
      });
    });
    return skills;
  }

  // Branch order and names for the skill tree screen.
  const SKILL_BRANCHES = [
    // tier…: the endless joke tiers after the 24 named skills ("idk throughput 1").
    { id: 'throughput', name: 'Throughput', effectKey: 'fixMult', perSkill: 1.3,
      firstCost: 500, costGrowth: 2.3, text: 'Bug fixers fix 30% more.',
      tierEffect: { fixMult: 2 }, tierFirstCost: 1e12, tierGrowth: 10, tierText: 'Bug fixers fix twice as much.' },
    { id: 'quality', name: 'Quality', effectKey: 'debtMult', perSkill: 0.75, extraEffect: { cleanMult: 1.5 },
      firstCost: 800, costGrowth: 2.3, text: 'Bug fixers add 25% less tech debt; cleanup agents clean 50% more.',
      special: { 24: { effect: { debtMult: 0 }, text: 'Bug fixers add no tech debt at all.' } },
      tierEffect: { fixMult: 1.5 }, tierFirstCost: 1e12, tierGrowth: 10, tierText: 'Clean code: bug fixers fix 50% more.' },
    { id: 'scale', name: 'Scale', effectKey: 'managerMult', perSkill: 1.3,
      firstCost: 1000, costGrowth: 2.3, text: 'Hiring agents hire 30% more.',
      special: {
        8: { effect: { managerMult: 1.3, managerRank: 1 }, text: 'Hiring agents hire Senior agents (and 30% more).' },
        15: { effect: { managerMult: 1.3, managerRank: 2 }, text: 'Hiring agents hire 10x agents (and 30% more).' },
      },
      tierEffect: { managerMult: 2 }, tierFirstCost: 1e12, tierGrowth: 10, tierText: 'Hiring agents hire twice as many.' },
    { id: 'efficiency', name: 'Efficiency', effectKey: 'limitMult', perSkill: 3,
      firstCost: 600, costGrowth: 2.3, text: 'Daily request limit ×3.',
      tierEffect: { limitMult: 10 }, tierFirstCost: 1e12, tierGrowth: 10, tierText: 'Daily request limit ×10.' },
  ];
  const SKILLS = buildSkills(SKILL_BRANCHES);

  return { ERRORS, ANSWER_TYPES, ACTION_MINUTES, UPGRADES, CLASSES, AI_ANSWER_TYPES, AI_TRACKS,
    AGENT_TYPES, SKILLS, SKILL_BRANCHES, ENDLESS_SKILLS };
});
