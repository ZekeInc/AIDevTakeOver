# AI Dev Take Over (working title)

A satirical incremental web game. You are a new developer with no coding knowledge, working towards
fully automating your own job with AI before anyone notices.

Status: all three stages built, v3.0. Started 2026-12-17.

Repository: https://github.com/ZekeInc/AIDevTakeOver

**How to read this file:** items under **Decided** are settled. Everything marked *(proposed)* is a
starting suggestion to keep, change or delete.

## Decided

- **Genre:** incremental / clicker, like Cookie Clicker. Buy upgrades, get work done faster.
- **Player:** a contractor at a corporation who can't code, paid per bug fixed.
- **Goal:** clear the **backlog of 9,223,372,036,854,775,807 bugs**, the biggest number a 64-bit integer can
  hold (v3.0). Tech debt creates more bugs.
- **Stage goals stay the same:** stage 1 ends with the AI computer, stage 2 with sub-agents. Stage 3 speeds up
  bug fixing at a massive rate the further you get, and clears the rest of the backlog.
- **Tone:** office satire.
- **Pace:** starts active, ends idle.
- **Length (v3.0):** stage 1 (Pre-AI) 5–10 min and stage 2 (AI) 5–10 min, about 15 min together. Stage 3 about
  33 min if really efficient, about 78 min on average.
- **One skill tree for the whole game (v3.0), bought with money.** It replaced the shops and works the same
  way they did. Stage 1: Classes and Work faster branches, and the Custom AI computer node (starts stage 2).
  Stage 2 adds Speed, Efficiency and Accuracy, and a **Sub-agents** node that needs tier 3 in each of the
  three. That node starts stage 3 and opens the larger tree.
- **Three stages:**
  1. **Pre-AI:** no AI. You use **Dev Search** (a Google-style search) to find answers. Tech debt runs high.
     Ends when you can afford to build a **custom AI computer**.
  2. **AI:** you have built your own AI and use it yourself. You upgrade its **speed**, **efficiency** and
     **accuracy** (several tiers each, paid up front). Ends when the AI is upgraded enough to use sub-agents.
  3. **AI with sub-agents:** you set everything up, and the day (or days) runs on its own.
- **The clock:** in Pre-AI and AI, your actions move the clock forward. In AI with sub-agents, you set up and
  the days run.
- **The AI:** you don't meet it, you **build** it, at the start of stage 2. It stays with you from then on.
  In stage 3 you use it to send sub-agents to do your work.
- **Meters:** tech debt only. **Suspicion was removed** (v2.2).
- **Time:** every action costs time, and you only get so much time per day. Each action and each answer
  type takes a different amount of time.
- **No expenses:** no daily, weekly or monthly bills, and **no AI usage costs** (v3.0). Instead the AI has
  **rate limits**: a few asks a day in stage 2 (then it's back to the manual way, Dev Search), and a daily
  request limit for the team in stage 3.
- **No losing:** failing is not possible. Playing badly just makes the game take longer (v2.2). Getting
  fired and going broke were removed.
- **Ending:** the backlog hits zero. *(proposed)* You do nothing at work and keep getting paid.
- **Jokes:** added over time, as the game is built.
- **Platform:** web game, following the Multi Puzzle / Memory Games standards (see **Coding standards**).

## The main idea

**Decided:** the main progress is the **backlog: 9,223,372,036,854,775,807 bugs → 0**. In stages 1 and 2 you barely dent it by
hand, and tech debt keeps adding to it, which is the joke. Stage 3's sub-agents are the only way through it,
and they speed up massively as you go.

## Core loop *(proposed)*

1. Pick a bug from your list
2. Get a fix you don't understand (from Dev Search, then the AI, then the AI's sub-agents)
3. Each fixed bug pays **money**
4. Money buys agents, office gear and upgrades
5. You tell the AI which duty each agent works on → fewer taps, more output
6. Faster output brings more **tech debt** to manage

## Resources *(proposed)*

| Resource | Goes up from | Used for / effect |
|---|---|---|
| Bugs | Arrive in your list | Each fixed bug pays money |
| Money | Fixed bugs | Skills and hiring sub-agents |
| Time | Resets each workday | Every action you take |
| Tech debt | Shipping code nobody read | Slows output, causes bugs and outages |

Tech debt is a setback, never a loss: it slows you down and grows the backlog.

## Time and workdays

**Decided:** every action costs time, there is a daily limit, and actions and answer types cost different
amounts.

Ideas *(proposed)*:

- A workday is **8 hours** on a clock at the top of the screen. When it runs out, the day ends.
- You can't start an action that won't fit in what's left of the day.
- **Stages 1 and 2:** the clock only moves when you act. Nothing happens while you think.
- **Stage 3:** you set up the sub-agents, then press **Run day**. The clock runs on its own *(proposed: one
  workday in about a minute, with a speed button)*, and you can let several days run back to back.
- Sub-agents don't use your time; they cost money instead. Your time is fixed, so they are the only way to
  fix more bugs per day.
- Upgrades can make actions faster (a second monitor cuts searching time) but never add hours to the day.
  Joke option: a late-game "Work through lunch" upgrade adds 30 minutes.

**Stage 1 time costs** *(proposed, untested)*:

| Action | Time |
|---|---|
| Copy error message | 5 min |
| Search in Dev Search | 10 min |
| Read the code (lowers debt, pays nothing) | 2 h |

| Answer | Time |
|---|---|
| Forum post: "nevermind, fixed it" | 10 min |
| Sponsored result | 15 min |
| Wrap it all in try/catch | 15 min |
| Ask a coworker (twice a day) | 10 min |
| Accepted answer from 2011 | 30 min |
| Copy the whole file from a blog | 45 min |

The fast answers are the risky ones, so time pressure pushes you towards tech debt.

## Money

**Decided (v2.2):** there are **no daily, weekly or monthly expenses**. Money is only spent on what you buy
(skills and sub-agents). **AI usage costs were replaced with rate limits (v3.0)**, so nothing costs money
to keep running and you can never stall. Money never goes below $0.

## No losing

**Decided (v2.2):** suspicion, surprise reviews, getting fired and going broke are all removed. You can't
lose; playing badly only makes the game take longer:

- Tech debt lowers success chances, adds bugs to the backlog, and at 100% causes an **outage** that costs an
  hour of your day.
- **Ask a coworker** (fast, nearly always works, no debt) is limited to twice a day instead of adding
  suspicion.

## The AI and its sub-agents *(proposed)*

The AI is the main character besides you. It talks in a chat box on your monitor, gives hints, comments
on events and delivers most of the jokes. Its attitude changes as it takes over:

| When | Attitude |
|---|---|
| Just built (start of stage 2) | Eager. Wrong a lot, very keen on your job |
| Late stage 2 | Confident. Says "we" about your work |
| Start of stage 3 | In charge. Starts managing the sub-agents, and you |
| End of stage 3 | Content. Suggests you take up a hobby |

**Stage 2: using the AI**

**Decided:**

- Same bug list as stage 1. On a bug, **Ask the AI** (the error is pasted for you) gives **one answer** with
  its time, chance and debt. Don't like it? **Ask again**: more time, and another of today's asks.
- **Rate limit:** 6 asks a day, +2 per Efficiency tier. When they run out: "You've reached your limit. Try
  again in 8 hours." Back to Dev Search until tomorrow.
- **Dev Search stays** as a cheaper fallback.
- **No duties in stage 2:** bugs only. Duties wait for stage 3.
- The AI has a **small chat line** on screen that comments on what happens and gets cockier as it's upgraded.
- **Stage 1's skills carry over** (classes and Work faster), and the skill tree grows the AI branches.

Ideas *(proposed)*:

- AI answer types: actually right, confidently wrong, rewrites the whole project (high debt), makes up a
  library that doesn't exist, "As an AI, I can't see your code, but…".
- Each ask is **paid when you ask**, with a joke label ("Tokens spent pretending to understand your code").
  Not enough money? Use Dev Search, the manual way.

**Stage 2: AI upgrades**

**Decided:** upgrade the AI's speed, efficiency and accuracy, in several tiers each, each tier paid up front.
The stage ends when the AI is upgraded enough to use sub-agents.

| Track | Effect *(proposed)* |
|---|---|
| Speed | AI actions take less of your workday time |
| Efficiency | More AI asks a day |
| Accuracy | Higher success chance, and less tech debt per answer |

Five tiers per track, each costing much more than the last. Sub-agents unlock once every track
reaches tier 3, so you can't skip one. The tiers can be computer parts with jokes: a used graphics card from
a crypto miner, a liquid cooler, a second power supply.

**Stage 3: sub-agents**

**Decided:**

- Stage 3 speeds up bug completion at a massive rate the further you get, and clears the rest of the
  backlog (9.2 quintillion bugs) in about 33 minutes if efficient, about 78 on average.
- **Hiring is a shop-like menu.** You buy a **number** of sub-agents of **various types**.
- **Most types fix bugs.** The others are **code cleanup** sub-agents, which lower tech debt (this replaces
  code review as a duty).
- Set them up, then the day (or days) runs on its own.
- **Stage 3 has a skill tree, bought with money.**

Ideas *(proposed)*:

- **Bug-fixing types**, from cheap to expensive. Each fixes a number of bugs per day, and adds some tech debt:

  | Type | Fixes a day | Tech debt | Joke |
  |---|---|---|---|
  | Intern agent | few | high | Commits straight to main |
  | Junior agent | some | medium | Asks the AI for help. The AI is itself |
  | Senior agent | many | low | Refuses to work on Fridays |
  | 10x agent | huge | high | Fast, confident, wrong 10% of the time at scale |
  | Agent that hires agents | grows each day | medium | Middle management, automated |

- **Code cleanup types:** Linter bot (small debt cut each day), Refactor agent (big cut, slow), "Rewrite it in
  Rust" agent (huge cut, joke cost).
- **Buying more** of a type costs more each time (like Cookie Clicker buildings). Only agents you hire
  yourself raise the price; the ones hiring agents add don't. Hire one, 10, 100 or as many as you can
  afford (Max) at once (v3.1).
- **Fix a bug by hand:** always works, 1.5 s between taps, and pays like a stage 1 bug: Easy $80, Medium
  $140 or Hard $220, by the same chances. The button shows which one is next (v3.1).
- **Rate limit:** each sub-agent uses some AI requests a day, and the team shares a daily limit. Past the
  limit, every agent gets the same cut and the rest sit idle. It costs nothing, so the team never stalls.
  The Efficiency branch raises the limit.
- **The speed-up:** from about 50 bugs a day at the start to quintillions a day at the end, mostly from
  the skill tree and the agents that hiring agents add.
- **Bugs fixed a day** shows what's fixed and the max with no tech debt ("71 / 94 max"). Tap it for the
  formula: fixed = max × (1 − debt × 0.4%), and fixed × debt × 0.4% bugs come back (v3.2).
- **The balance:** bug fixers add tech debt, and tech debt adds bugs, so a run with no cleanup agents clears
  the backlog slower. It never stops it, since you can't lose.

**The skill tree (all stages)**

**Decided (v3.0):** one skill tree replaces the shops in every stage. Skills cost money and do what the shop
items did. Stage 2's **Sub-agents** node needs tier 3 in Speed and Accuracy; buying it starts stage 3 and
opens the larger tree.

Built as:

- **Stage 1: by hand:** Classes (5, in order) and Work faster (Learn Ctrl+C → Dual monitors → Ad blocker →
  Headphones), and the **Custom AI computer** goal node.
- **Stage 2: your AI:** Speed, Efficiency and Accuracy (3 tiers each, in order; v3.1) and the **Sub-agents**
  goal node, which needs Speed and Accuracy at tier 3. Efficiency is optional (more asks a day).
- **In stage 3** the stage 1 and 2 skills leave the tree: only the stage 3 part shows (v3.1).
- **Stage 3: sub-agents:** four branches of **24 skills** each, bought in order, plus **endless skills**
  (no last level). Each skill costs 2.3× the one before it.

  | Branch | Each skill | At the end of the branch |
  |---|---|---|
  | **Throughput** | Bug fixers fix 33% more | ×939; then the endless **Overclock** (fix ×2 a level, price ×9 a level) |
  | **Quality** | 25% less tech debt added, cleanup 50% stronger | Skill 24: **no tech debt at all** |
  | **Scale** | Hiring agents hire 33% more (skill 8: they hire Seniors; skill 15: 10x agents) | Then the endless **Exponential org chart** (hire ×2 a level, price ×9) |
  | **Efficiency** | Daily request limit ×3 | Limit ×282 billion: **trillions** of requests a day |

  Endless **Negotiate harder** (Scale, open from the start): each level halves hiring costs and costs 4×
  the last.
- **Unlocking:** each skill needs the one before it. Endless skills need their branch's last skill (except
  Negotiate harder).
- **Look (v3.3):** a git commit graph. Branches are lanes (`feat/classes`, `feat/throughput`…) coming off
  the root commit; skills are commits on them; the stage goal is the release the lanes merge into. Stage 3
  has merges (skills that need another branch's skill, drawn as lines across lanes) and a side branch
  (Negotiate harder, off Scale skill 4, hidden until then). Tap a commit to see it, then buy it from the
  panel.
- **Joke tiers (v3.3):** after a branch's 24 named skills come endless tiers named like commit messages
  ("idk efficiency 1", "wip throughput 2"…), each with random (but fixed) merges from other branches.
  Throughput: fix ×2; Quality: fix ×1.5 (clean code); Scale: hire ×2; Efficiency: request limit ×10.
- **Jokes always match what the skill does.**
- **Seeing ahead:** in stage 1 and 2 branches only owned skills and the next one show; the rest are "???"
  (as the shops did). Stage 3's branches show a summary of what's owned, the next skill, and how many are
  left.
- **Screen:** the current stage's part at the top, earlier stages below. Skills are boxes on a line: filled
  dot = owned, outlined = buyable, greyed = locked or hidden.

## Duties

The goal is the backlog, so duties were dropped. Code review lives on as the **code cleanup** sub-agents in
stage 3.

## Stages

**Decided:** three stages, Pre-AI, AI, and AI with sub-agents.

| Stage | Name | How the clock moves | How it plays | Time *(proposed)* |
|---|---|---|---|---|
| 1 | Pre-AI | Your actions | Fix bugs with Dev Search. Ends when you can afford to build a custom AI computer | 5–10 min |
| 2 | AI | Your actions | Use the AI you built, upgrade its speed, efficiency and accuracy. Ends when it can use sub-agents | 5–10 min |
| 3 | AI with sub-agents | Runs on its own | Hire sub-agents, buy skills, run the days. Clears the rest of the backlog | ~33 min efficient, ~78 on average |

About 45 minutes if efficient, about 1 h 30 min on average, to clear all 9,223,372,036,854,775,807 bugs. Targets,
to be adjusted after testing.

### Stage 1: Dev Search

**Decided:**

- You have a list of bugs to fix and are paid per bug.
- Choose a bug, tap **Copy error message**, then paste it into **Dev Search**.
- Dev Search shows several answers. Each lists its **time**, **tech debt** and **success chance**.
- Error messages are real and repeat. The answers are random.
- The higher your tech debt, the lower every answer's success chance.
- No AI in this stage. Tech debt runs high.
- The stage ends when you can afford to build a **custom AI computer**.

**Ideas** *(proposed)*:

- **Success chance:** shown chance = answer's base chance − (tech debt ÷ 2). So at 60% debt, a 90% answer
  shows 60%. The shown number is always the real one.
- **Time:** each step and each answer type costs time (see **Time and workdays**).
- **A failed fix:** the time is spent anyway, the bug stays in your list, you still take the answer's debt, and the
  next try shows new answers.
- **Answer types**, so the random numbers have personalities:

| Answer | Time | Success | Debt |
|---|---|---|---|
| Forum post: "nevermind, fixed it" | 10 min | Very low | Very low |
| Ask a coworker (twice a day) | 10 min | Very high | None |
| Sponsored result | 15 min | Very low | High |
| Wrap it all in try/catch | 15 min | Medium | Very high |
| Accepted answer from 2011 | 30 min | High | Low |
| Follow a tutorial / read the docs | 45 min | Very high | Very low |

- **Error message examples** (real, common ones):
  - `TypeError: Cannot read properties of undefined (reading 'map')`
  - `Uncaught ReferenceError: $ is not defined`
  - `ModuleNotFoundError: No module named 'requests'`
  - `java.lang.NullPointerException`
  - `Segmentation fault (core dumped)`
  - `blocked by CORS policy: No 'Access-Control-Allow-Origin' header is present`
  - `fatal: refusing to merge unrelated histories`
  - `IndentationError: unexpected indent`
- **Lowering debt in stage 1:** a slow "Read the code" action that cuts debt but pays nothing, so there is a
  real choice between earning and cleaning up, and paying the bills.
- **Ending:** you build the computer, and its first words are a joke about taking your job.
- **Keeping it interesting:** bugs should get harder over time,
  and new error messages unlock as you go.

### Running joke

You are promoted the whole way and never learn to code.

## Upgrades *(proposed)*

**AI upgrades** (stage 2): speed, efficiency and accuracy tiers (see **Stage 2: AI upgrades**).

**Office gear** (stronger taps): coffee, second monitor, mechanical keyboard, noise-canceling headphones.

**Cleanup** (lowers tech debt): refactor sprint, ask the AI to fix the AI, rename it "legacy code".

Prices come later. Set them by simulating a run in Node and adjusting until each stage lands in its time.

## Random events *(proposed)*

Each event offers two or three choices, and an automated duty can answer for you later on.

- **Production is down:** roll back, blame DNS, or ask the AI
- **The client changed the requirements:** redo it, or say it was always that way
- **Mandatory AI training:** you are asked to teach it
- **The AI service is down:** you must work by hand for 60 seconds
- **Someone asks how your code works:** you stall for time (costs part of your day)

## Ending

The backlog hits zero. *(proposed)* There's nothing left to fix, so you do nothing at work, and the pay keeps
coming.

How it could play *(proposed)*:

1. Your AI and your boss's AI meet, and both agree you are exceptional.
2. The big tap button changes from **Paste code** to **Do nothing**. Tapping it does nothing, and you
   are paid anyway.
3. Final stats: bugs fixed, lines understood (0), bugs your AI fixed, bugs your AI created.
4. The game stays open as a "passive income" screen, with money ticking up and new jokes now and then.

Ending joke ideas:

- You win Employee of the Month. Nobody can find you for the photo.
- HR thanks you for your visible commitment to the team. Your camera has been off since March.
- A new hire asks you for advice. You send them to the AI.
- The AI asks for a raise. You approve it from your phone.
- Twist: you find out your boss automated their own job years ago.

*(proposed)* There is no reset: one run is the whole game. A "new game plus" could come later if people want more.

## Idle and offline progress *(proposed)*

The game is only about an hour long, so time away must not finish it for the player.

- In stage 3 only, running days keep going while the app is closed, at half speed, for up to 1 hour.
- In stages 1 and 2 nothing happens while away, since the clock only moves when you act.
- Upgrades and choices never happen while away; the player has to make those.
- On return, a "While you were out" pop-up lists what the agents did, with jokes.
- Debt can rise while away, but outages wait for you.

## Screen layout *(proposed)*

Portrait phone first:

1. Top: money, the backlog bar
2. Middle: your monitor, which is the big tap target; the AI's chat and events show here
3. Meter: tech debt
4. Bottom: Read the code / Skill tree / End day (stage 3: Hire / Skill tree / Run)

## Coding standards

Taken from `CLAUDE.md` in [Memory Games](https://github.com/ZekeInc/MemoryGames) and
[Multi Puzzle](https://github.com/ZekeInc/Multi-Puzzle). Copy that file's shape for this project's own.

**Code**

- Plain HTML, CSS and JavaScript. No dependencies, no build step.
- Variable names in readable English.
- Small functions that each do one thing.
- Named constants instead of magic numbers.
- Comments explain why, and make the code easy to change.
- Reuse shared pieces as much as possible.
- Logic files have no page (DOM) code and load in Node with `require()` for testing.

**App**

- Works offline and installs to the home screen (service worker and manifest).
- Dark theme by default, with a light toggle. Check every change in both.
- Neutral colour scheme with muted mid-tone game colours.
- Same pop-up style and behaviour as the sister apps (`GameMode.popup`).
- Fits phones down to 320px wide, and landscape. Size from `--app-h`, not `100dvh`.
- Respects `prefers-reduced-motion`.
- Asks before anything that loses progress.
- Version is `major.minor`, bumped once per pull request; also bump `?v=` numbers and `CACHE` in `sw.js`.

**Where this game has to differ**

- **Time away:** the sister apps pause in the background. This game saves a timestamp and works out
  offline earnings on return.
- **Scrolling:** the page still shouldn't scroll; the work area and pop-ups scroll inside.
- **Manifest `id`:** `/AIDevTakeOver/` if hosted on GitHub Pages. Never change it once people have installed the app.
- **Versions:** "major = new game added" doesn't fit a single game. Suggest major = new stage (1.0 = Pre-AI, 2.0 = AI, 3.0 = sub-agents).
- **Shared storage:** if hosted on `zekeinc.github.io`, it shares storage with the sister apps. Prefix
  save keys and cache names with `ai-dev-take-over-`. Keep the `theme` key shared, as they do.

## Suggested files *(proposed)*

| File | Purpose |
|---|---|
| `jokes.js` | Every joke and AI line, grouped by where it shows. Add a line of text to add a joke |
| `content.js` | Agents, upgrades, duties and events, as plain data that is easy to edit |
| `economy.js` | Costs, income, agents, debt and offline earnings. No DOM |
| `game-app.js` | Screen, taps and pop-ups |
| `save.js` | Save, load, export and import |
| `theme.js`, `modes.js`, `style.css`, `sw.js` | Reused from Memory Games where they fit |

## Build order *(proposed)*

1. **v1.0, is it fun?** Stage 1: bug list, Dev Search, money, tech debt, workday clock, saving
2. **v2.0** Stage 2: building the AI, its chat box, AI answers, upgrade tiers
3. **v3.0** Stage 3: the Hire menu, sub-agent types, the skill tree, Run day, the massive speed-up, clearing the backlog,
   the ending
4. Random events (added to each stage as it is built)
5. Offline progress in stage 3 and the "While you were out" pop-up
6. Balancing each stage to its time. Jokes are added all the way through

## Open questions

- [ ] Is *AI Dev Take Over* (from the repo name) the final title?
- [ ] What is the AI's name?
