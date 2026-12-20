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

  // A joke line on the end-of-day expenses receipt (label, amount in dollars).
  const RECEIPT_EXTRAS = [
    ['Coffee you forgot to drink', 4],
    ['Rubber duck replacement', 3],
    ['Snacks to look busy with', 6],
    ['Online course you will start Monday', 12],
  ];

  // Taking a class, one line per tier (same order as CLASSES in content.js).
  const CLASS_TAKEN = [
    'You learned what a variable is. You will forget by Friday.',
    'You finished 4% of the course. The certificate came anyway.',
    'You built a to-do list app. Everyone in the bootcamp built a to-do list app.',
    'The instructor asked if you work in tech. You said "sort of".',
    'You passed. The certificate has a hologram. Your boss saw it on your profile.',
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

  // Receipt label for the day's AI usage (one is picked each day).
  const AI_USAGE_LABELS = [
    'Tokens spent pretending to understand your code',
    'Tokens spent agreeing with you',
    'Tokens spent writing comments you deleted',
    'Tokens spent on "Great question!"',
  ];

  // The AI's chat line. Its mood depends on how upgraded it is (economy.js:
  // aiMood). Each event has lines for each mood.
  const AI_CHAT = {
    eager: {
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

  // Surprise performance reviews (suspicion reached 100%). Each answer's
  // `pass` is the chance (in %) of passing the review with it.
  const REVIEW_QUESTIONS = [
    {
      asks: '"Walk me through your fix for the login bug."',
      answers: [
        { text: '"It was a race condition."', pass: 65 },
        { text: '"I refactored the abstraction layer."', pass: 50 },
        { text: '"I copied it from the internet."', pass: 10 },
      ],
    },
    {
      asks: '"Why does every file you touch end in try/catch?"',
      answers: [
        { text: '"Defensive programming."', pass: 60 },
        { text: '"It\'s an industry best practice."', pass: 45 },
        { text: '"What\'s a try/catch?"', pass: 5 },
      ],
    },
    {
      asks: '"Dave says you ask him a lot of questions."',
      answers: [
        { text: '"I\'m mentoring him by letting him explain things."', pass: 55 },
        { text: '"Pair programming."', pass: 60 },
        { text: '"Who\'s Dave?"', pass: 20 },
      ],
    },
    {
      asks: '"What would you say you do here?"',
      answers: [
        { text: '"I close tickets. Look at the numbers."', pass: 65 },
        { text: '"I take the bugs from the users to the engineers."', pass: 35 },
        { text: '"Mostly search."', pass: 15 },
      ],
    },
  ];

  const REVIEW_PASSED = [
    'Your boss nods slowly. "Keep it up."',
    'Your boss is satisfied. Or late for another meeting.',
    'Passed. Your boss writes "strong communicator" on a sticky note.',
  ];

  const REVIEW_FAILED = [
    'Your boss writes something down. That\'s a strike.',
    '"Let\'s circle back on this." That\'s a strike.',
    'Your boss schedules a follow-up meeting. That\'s a strike.',
  ];

  // Termination letters, collected when you are fired or go broke.
  const LETTERS_FIRED = [
    'We are letting you go. We are keeping your code, against legal advice.',
    'Your contract has ended. Your browser history has been forwarded to the team.',
    'Your exit interview will be conducted by a chatbot.',
    'Thank you for your service. Please return your badge and Dave\'s patience.',
  ];

  const LETTERS_BROKE = [
    'Your landlord accepts rent, not "exposure".',
    'Your card was declined. So was your second card. So was your appeal.',
    'The bank has repossessed your second monitor.',
  ];

  // After a firing, HR rehires you (see economy.js: `fired`).
  const REHIRED = [
    'HR\'s AI rehired you the next morning. Your résumé was also written by AI.',
    'The agency sent you back to the same company. Nobody noticed.',
  ];

  // After going broke.
  const FRESH_START = [
    'You moved back in with your parents. They have Wi-Fi.',
    'You sold your car to cover it. Remote work it is.',
  ];

  return {
    ANSWERS, FIX_WORKED, FIX_FAILED, READ_CODE, OUT_OF_TIME, DAY_END, RECEIPT_EXTRAS,
    OUTAGE, REVIEW_QUESTIONS, REVIEW_PASSED, REVIEW_FAILED,
    LETTERS_FIRED, LETTERS_BROKE, REHIRED, FRESH_START, CLASS_TAKEN,
    AI_ANSWERS, AI_USAGE_LABELS, AI_CHAT,
  };
});
