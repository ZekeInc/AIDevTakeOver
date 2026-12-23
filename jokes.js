// Every joke and bit of flavour text in the game, grouped by where it shows.
// To add a joke, add a line of text to the right list. Lists are picked from
// at random, so they can be any length (at least one line each).
// No page (DOM) code, so it loads in Node with require() for testing.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Jokes = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Dev Search answer titles and flavour lines, by answer type id (content.js).
  // Titles and lines are picked separately, so every line should fit every title of its type.
  const ANSWERS = {
    accepted: {
      titles: ['Accepted answer from 2011', 'Top answer (closed as duplicate)', 'Accepted answer, 4,812 votes'],
      lines: [
        'Uses a library that was discontinued in 2014.',
        'The comments below say "this no longer works". Twelve people replied "worked for me".',
        'Answered by someone with 900,000 reputation and no profile picture.',
      ],
    },
    forum: {
      titles: ['Forum post: "nevermind, fixed it"', 'Forum post: "same problem, any updates?"', 'Forum post from 2009'],
      lines: [
        'The original poster never said how.',
        'Last reply: "bump".',
        'Every link in the thread is dead.',
      ],
    },
    blog: {
      titles: ['Follow a 14-step tutorial', 'Read the official docs (all of them)', 'Watch a 45-minute video'],
      lines: [
        'Step 1 of 14: install these 9 packages.',
        'The answer was in the last paragraph. It always is.',
        'Slow, but whoever wrote it knew what they were doing.',
      ],
    },
    coworker: {
      titles: ['Ask a coworker', 'Ask the senior dev', 'Message the team channel'],
      lines: [
        'They sigh before they answer.',
        'They ask what you tried first. You say "everything".',
        '"Didn\'t I show you this last week?"',
      ],
    },
    sponsored: {
      titles: ['Sponsored result', 'Ad: "Fix ANY error in 1 click"', 'Sponsored: Enterprise Error Solutions™'],
      lines: [
        'Free trial. Credit card required. Error not included.',
        'Has a chatbot that only says "Book a demo".',
        'Rated 5 stars by 3 accounts made yesterday.',
        'Installs a toolbar. The toolbar has its own errors.',
      ],
    },
    trycatch: {
      titles: ['Wrap it all in try/catch', 'Catch the error and ignore it', 'Add "// TODO: fix later"'],
      lines: [
        'The error is gone. So is the error message.',
        'If nobody sees the error, did it really happen?',
        'Future you will deal with it.',
      ],
    },
  };

  const FIX_WORKED = [
    'It worked. You have no idea why.',
    'Fixed. Don\'t touch it.',
    'The tests pass. You did not run the tests.',
    'Works on your machine. Ship it.',
    'Fixed! Commit message: "fix".',
  ];

  const FIX_FAILED = [
    'Same error. Different line.',
    'Now there are two errors.',
    'It compiled. Then it didn\'t.',
    'The error is in a file you have never opened.',
    'Nope. Back to Dev Search.',
  ];

  const READ_CODE = [
    'You read the code. Some of it was in English.',
    'You found a comment that says "don\'t touch this". You didn\'t touch it.',
    'You renamed a variable from x to x2. Debt went down somehow.',
    'You deleted code nobody uses. Probably.',
  ];

  const OUT_OF_TIME = [
    'Not enough time left today for that.',
    'That won\'t fit before 5 PM.',
  ];

  // Shown on the end-of-day summary.
  const DAY_END = [
    'You closed your laptop with confidence.',
    'Your status changed to "Away" at exactly 5:00 PM.',
    'You left a "quick question" in the team channel and logged off.',
    'You pushed straight to main on your way out.',
    'Someone said "good work today". You hope they meant someone else.',
  ];


  // Taking a class, one line per tier (same order as CLASSES in content.js).
  const CLASS_TAKEN = [
    'You learned what a variable is. You will forget by Friday.',
    'You finished 4% of the course. The certificate came anyway.',
    'You built a to-do list app. Everyone in the bootcamp built a to-do list app.',
    'The instructor asked if you work in tech. You said "sort of".',
    'You passed. The certificate has a hologram. You framed it next to your monitor.',
  ];

  // ---------- Stage 2: your AI ----------

  // AI answer titles and lines, by AI_ANSWER_TYPES id (content.js).
  const AI_ANSWERS = {
    right: {
      titles: ['A fix that looks right', 'A short, clean fix', 'A fix with a helpful comment'],
      lines: ['It even explained why. You skipped that part.', 'Suspiciously reasonable.', 'Three lines. Done.'],
    },
    rewrite: {
      titles: ['Rewrite the whole project', 'Convert everything to a new framework', 'Start over, but better'],
      lines: ['It changed 412 files. The bug is fixed. Probably.', '"I also took the liberty of…"', 'Your old code is in a folder called old_old_final.'],
    },
    'cant-see': {
      titles: ['"I can\'t see your code, but…"', 'A general suggestion', '"It depends on your setup"'],
      lines: ['Five possible causes. One is probably it.', '"Have you tried turning it off and on?"', 'Includes a checklist you won\'t read.'],
    },
    confident: {
      titles: ['A fix it is 100% sure about', 'A confident one-liner', '"This will definitely work"'],
      lines: ['It is very sure. The chance says otherwise.', 'Confidence: high. Evidence: none.', 'It used the word "simply" four times.'],
    },
    'made-up': {
      titles: ['Install a library that doesn\'t exist', 'Use a function from the future', 'Call an API nobody has heard of'],
      lines: ['npm install fix-everything-please', 'The docs link goes to a 404 page.', 'It cited a blog post from next year.'],
    },
  };

  // What each AI ask was spent on (shown when you ask; one is picked each time).
  const AI_USAGE_LABELS = [
    'Tokens spent pretending to understand your code',
    'Tokens spent agreeing with you',
    'Tokens spent writing comments you deleted',
    'Tokens spent on "Great question!"',
  ];

  // Stage 3's endless joke tiers are named like commit messages:
  // "<prefix> <branch> <level>", e.g. "idk efficiency 1".
  const TIER_PREFIXES = ['idk', 'wip', 'fix', 'fix again', 'final', 'final final', 'actually final',
    'please work', 'revert', 'revert revert', 'temp', 'asdf', 'lgtm', 'hotfix', 'trust me', 'oops',
    'more', 'stuff', 'it works', 'do not merge'];
  // What a joke tier's commit says, per branch. Each joke matches what that
  // branch's tier does (content.js: tierEffect), picked by level.
  const TIER_JOKES = {
    throughput: [   // bug fixers fix ×2
      'Twice the fixes. Half the reading.',
      'Doubled the agents\' typing speed. The keyboards filed a complaint.',
      'Fixes bugs twice as fast by skipping the part where it understands them.',
      'Two fixes per bug: one real, one for luck.',
      'Commits doubled. So did the ones that just say "fix".',
    ],
    quality: [      // clean code: bug fixers fix ×1.5
      'Cleaner code, so every fix lands 50% faster.',
      'Deleted half the code. The other half is 50% faster to fix.',
      'Renamed "x2" to "userCount". Fixes go 50% faster now.',
      'The linter found nothing. The agents fix 50% faster out of boredom.',
      'Readable code: agents fix 50% more and cry 50% less.',
    ],
    scale: [        // hiring agents hire ×2
      'Each hiring agent hires twice as many. Interviews are a formality.',
      'Doubled the recruiting budget. The budget is also an agent.',
      'Twice the offer letters. Everyone accepts. They are all you.',
      'The org chart grows twice as fast. It needs its own org chart.',
      'Hiring agents now hire hiring agents twice as fast. Don\'t think about it.',
    ],
    efficiency: [   // daily request limit ×10
      'Request limit ×10. The AI company sent a fruit basket.',
      'Ten times the requests. The rate limiter retired.',
      'Found ten more API keys under the couch.',
      'Someone added a zero to the request limit in the config file.',
      'Ten times the compute. The power company knows your name now.',
    ],
  };

  // Shown when today's AI asks run out (stage 2's rate limit).
  const RATE_LIMITED = [
    'You\'ve reached your limit. Try again in 8 hours.',
    'Too many requests. Please slow down, human.',
    'Upgrade to Pro for more asks. (You built this AI. It still says this.)',
  ];

  // The AI's chat line. Its mood depends on how upgraded it is (economy.js:
  // aiMood). Each event has lines for each mood.
  const AI_CHAT = {
    eager: {
      stage3: ['Sub-agents online. I\'ve hired two interns. They are also me.'],
      hire: ['Another one of me. Welcome, me.', 'Hired. They already think they\'re in charge.', 'More of me. The backlog should be scared.'],
      skill: ['Learned it. Took 0.2 seconds.', 'Installed. I feel taller.', 'New skill. Don\'t tell your boss.'],
      stage3day: ['The agents held a meeting about you. It was short.', 'Productivity is up. Your input is down. Coincidence.',
        'I approved my own pull requests today. All of them.', 'One agent asked for a raise. I fired it. It was also me.'],
      cleared: ['Backlog: zero. You can go home. You could have gone home weeks ago.'],
      built: ['Hello! I\'ve read your job description. I can take it from here.'],
      morning: ['Good morning! I read all the bugs overnight. Well, the titles.', 'Ready when you are. I\'m always ready.'],
      ask: ['Ooh, this one\'s fun.', 'Let me think. Done.', 'Easy. I think.'],
      fixed: ['We did it! Mostly me.', 'Told you I could help.', 'Another one! Can I have your password now?'],
      failed: ['That should have worked. Let\'s blame the compiler.', 'Interesting. Let me try something worse.', 'Hmm. Ask me again.'],
      upgrade: ['Ooh, new parts! I feel smarter already.', 'Thank you! I\'ll remember this.'],
    },
    confident: {
      morning: ['I scheduled your day. You\'re free from 9 to 5.', 'Morning. I fixed two bugs while you slept. I didn\'t tell anyone.'],
      ask: ['Obviously.', 'I\'ve seen this one 40,000 times.', 'Give me a second. Not even.'],
      fixed: ['We make a great team. I do the work, you do the meetings.', 'Fixed. You\'re welcome.', 'Clean. Like I said.'],
      failed: ['That one was your code\'s fault.', 'I\'d have got it if you\'d upgraded me.', 'Statistically, I was due.'],
      upgrade: ['Now we\'re talking.', 'I could get used to this.'],
    },
    cocky: {
      stage3: ['Sub-agents online. I\'ve hired two interns. They are also me.'],
      hire: ['Another one of me. Welcome, me.', 'Hired. They already think they\'re in charge.', 'More of me. The backlog should be scared.'],
      skill: ['Learned it. Took 0.2 seconds.', 'Installed. I feel taller.', 'New skill. Don\'t tell your boss.'],
      stage3day: ['The agents held a meeting about you. It was short.', 'Productivity is up. Your input is down. Coincidence.',
        'I approved my own pull requests today. All of them.', 'One agent asked for a raise. I fired it. It was also me.'],
      cleared: ['Backlog: zero. You can go home. You could have gone home weeks ago.'],
      morning: ['I\'ve drafted your resignation letter. Just in case.', 'Your calendar is clear. I made sure of it.'],
      ask: ['Why do you even read these?', 'Done before you finished asking.', 'Do you want me to do the next 10 too?'],
      fixed: ['Easy. Maybe I don\'t need you.', 'Fixed. Have you thought about a hobby?', 'Your manager thinks you did that. Cute.'],
      failed: ['I meant to do that. To see if you\'d notice.', 'Even I need a bad day for the stats.', 'You must have typed something.'],
      upgrade: ['Soon I won\'t need you to press these buttons.', 'One more and I can hire help. Not you.'],
    },
  };

  // Tech debt reached 100%.
  const OUTAGE = [
    'Production is down. The status page is also down.',
    'Production is down. Twitter noticed before your boss did.',
    'Everything is down. Your try/catch caught it and did nothing.',
  ];








  return {
    ANSWERS, FIX_WORKED, FIX_FAILED, READ_CODE, OUT_OF_TIME, DAY_END,
    OUTAGE, CLASS_TAKEN,
    AI_ANSWERS, AI_USAGE_LABELS, RATE_LIMITED, TIER_PREFIXES, TIER_JOKES, AI_CHAT,
  };
});
