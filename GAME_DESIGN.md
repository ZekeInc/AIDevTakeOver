# AI Dev Take Over (working title)

A satirical incremental web game. You are a new developer with no coding knowledge, working towards
fully automating your own job with AI before anyone notices.

Status: stages 1 (Pre-AI) and 2 (AI) built, v2.0. Started 2026-12-17.

Repository: https://github.com/ZekeInc/AIDevTakeOver

**How to read this file:** items under **Decided** are settled. Everything marked *(proposed)* is a
starting suggestion to keep, change or delete.

## Decided

- **Genre:** incremental / clicker, like Cookie Clicker. Buy upgrades, get work done faster.
- **Player:** a contractor at a corporation who can't code, paid per bug fixed.
- **Goal:** clear the **backlog of 100,000 bugs**. Tech debt creates more bugs. The whole backlog should be
  cleared in about an hour of play.
- **Stage goals stay the same:** stage 1 ends with the AI computer, stage 2 with sub-agents. Stage 3 speeds up
  bug fixing at a massive rate the further you get, and clears the rest of the backlog.
- **Tone:** office satire.
- **Pace:** starts active, ends idle.
- **Length:** about an hour of actual playing time: Pre-AI 10–15 min, AI about 30 min, AI with sub-agents
  about 15 min. (Shortened after playtesting v1.0: the stage 1 loop got boring.)
- **Shop:** upgrades that lower suspicion, and **classes**: a repeatable upgrade in tiers. Each class taken
  raises the success rate and lowers suspicion.
- **Three stages:**
  1. **Pre-AI:** no AI. You use **Dev Search** (a Google-style search) to find answers. Suspicion and tech
     debt are both high, so it is the easiest stage to fail.
     Ends when you can afford to build a **custom AI computer**.
  2. **AI:** you have built your own AI and use it yourself. You upgrade its **speed**, **efficiency** and
     **accuracy** (several tiers each, paid up front). Ends when the AI is upgraded enough to use sub-agents.
  3. **AI with sub-agents:** you set everything up, and the day (or days) runs on its own.
- **The clock:** in Pre-AI and AI, your actions move the clock forward. In AI with sub-agents, you set up and
  the days run.
- **The AI:** you don't meet it, you **build** it, at the start of stage 2. It stays with you from then on.
  In stage 3 you use it to send sub-agents to do your work.
- **Meters:** both tech debt and suspicion.
- **Time:** every action costs time, and you only get so much time per day. Each action and each answer
  type takes a different amount of time.
- **Expenses:** due regularly, and they go up as your AI usage goes up.
- **Losing:** possible, but hard to do (easiest in stage 1). Two ways: getting fired, or not earning enough
  to pay your expenses. Losing gets you extra jokes.
- **Ending:** the backlog hits zero. *(proposed)* You do nothing at work and keep getting paid.
- **Jokes:** added over time, as the game is built.
- **Platform:** web game, following the Multi Puzzle / Memory Games standards (see **Coding standards**).

## The main idea

**Decided:** the main progress is the **backlog: 100,000 bugs → 0**. In stages 1 and 2 you barely dent it by
hand, and tech debt keeps adding to it, which is the joke. Stage 3's sub-agents are the only way through it,
and they speed up massively as you go.

## Core loop *(proposed)*

1. Pick a bug from your list
2. Get a fix you don't understand (from Dev Search, then the AI, then the AI's sub-agents)
3. Each fixed bug pays **money**
4. Money buys agents, office gear and upgrades
5. You tell the AI which duty each agent works on → fewer taps, more output
6. Faster output brings more **tech debt** and **suspicion** to manage

## Resources *(proposed)*

| Resource | Goes up from | Used for / effect |
|---|---|---|
| Bugs | Arrive in your list | Each fixed bug pays money |
| Money | Fixed bugs | Buying upgrades and paying expenses |
| Time | Resets each workday | Every action you take |
| Tech debt | Shipping code nobody read | Slows output, causes bugs and outages |
| Suspicion | Outages, odd answers in meetings, being too fast | At 100%: surprise review |

On their own, both meters are setbacks to laugh at. You only lose by ignoring them for a long time (see
**Getting fired**).

## Time and workdays

**Decided:** every action costs time, there is a daily limit, and actions and answer types cost different
amounts.

Ideas *(proposed)*:

- A workday is **8 hours** on a clock at the top of the screen. When it runs out, the day ends and your
  expenses are due.
- You can't start an action that won't fit in what's left of the day.
- **Stages 1 and 2:** the clock only moves when you act. Nothing happens while you think.
- **Stage 3:** you set up the sub-agents, then press **Run day**. The clock runs on its own *(proposed: one
  workday in about a minute, with a speed button)*, and you can let several days run back to back.
- Sub-agents don't use your time; they cost money instead. Your time is fixed, so they are the only way to
  fix more bugs per day, and they raise your expenses.
- Upgrades can make actions faster (a second monitor cuts searching time) but never add hours to the day.
  Joke option: a late-game "Work through lunch" upgrade adds 30 minutes and some suspicion.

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
| Ask a coworker | 20 min |
| Accepted answer from 2011 | 30 min |
| Copy the whole file from a blog | 45 min |

The fast answers are the risky ones, so time pressure pushes you towards debt and suspicion.

## Expenses

**Decided:** expenses must be paid, and they go up as your AI usage goes up. Not earning enough to pay them
is a way to lose.

Ideas *(proposed)*:

- Paid at the end of each workday: **living costs** (a flat amount) + **power bill** for the AI computer (from stage 2) +
  **AI usage** (more for each AI request in stage 2, and for each sub-agent and model upgrade in stage 3).
- Stage 1 has living costs only. It's tight but survivable, so saving up for the AI computer is the goal.
- Later the bill grows with every agent, so hiring too fast can bankrupt you. That stops "just buy
  everything" from being the right answer.
- The end-of-day summary shows money earned vs. the bill, with the AI's usage line as a joke itemized
  receipt ("Tokens spent pretending to understand your code: $14.20").

**Going broke** *(proposed)*:

- Can't pay → you go into **overdraft** (money below zero) and get a warning.
- Still in overdraft at the end of the **next** workday → you lose.
- Losing jokes: the power company cuts off your AI mid-sentence; a "Bankruptcy notices" set alongside the
  termination letters; your agents are repossessed and go to work for a competitor.

## Getting fired *(proposed)*

Losing takes three strikes, so it should only happen to someone who ignores every warning or is trying.

1. Suspicion reaches 100% → your boss calls a **surprise performance review**.
2. Pick believable answers to pass. Passing drops suspicion to 50%. Failing also drops it, but costs a
   **strike**.
3. A strike wears off after 5 workdays without another one.
4. Three strikes at once → **fired**.

Tech debt can't get you fired directly. At 100% it causes a major outage, which raises suspicion a lot.

**The AI warns you** at 75% suspicion and after each strike, more bluntly each time. In stage 1 there is no AI,
so nobody warns you; only the meter shows it.

**After being fired**, where you restart is undecided (see **Open questions**). The story reason for coming
back: HR's AI rehires you, because your résumé was also written by AI.

**Extra jokes for losing:**

- A different firing scene depending on what caused the last strike (outage, meeting, email, code question).
- A "Termination letters" collection, so players have a reason to get fired on purpose.
- Being fired changes a few later lines: coworkers welcome you as the new hire, again.
- Letter ideas: "We are letting you go. We are keeping your agents." / "Your replacement started this
  morning. It is also your AI." / "Your exit interview will be conducted by a chatbot."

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
  its time, chance, debt and suspicion. Don't like it? **Ask again**: more time and more usage.
- **Dev Search stays** as a cheaper fallback.
- **No duties in stage 2:** bugs only. Duties wait for stage 3.
- The AI has a **small chat line** on screen that comments on what happens and gets cockier as it's upgraded.
- **Stage 1's Shop carries over** (classes and office upgrades), with new AI upgrades added.

Ideas *(proposed)*:

- AI answer types: actually right, confidently wrong, rewrites the whole project (high debt), makes up a
  library that doesn't exist, "As an AI, I can't see your code, but…".
- AI code is a new source of suspicion: your code suddenly looks too good.
- Expenses add a daily **power bill** and a **per-request usage** line on the receipt ("Tokens spent
  pretending to understand your code").

**Stage 2: AI upgrades**

**Decided:** upgrade the AI's speed, efficiency and accuracy, in several tiers each, each tier paid up front.
The stage ends when the AI is upgraded enough to use sub-agents.

| Track | Effect *(proposed)* |
|---|---|
| Speed | AI actions take less of your workday time |
| Efficiency | Each AI request costs less in AI usage (lower expenses) |
| Accuracy | Higher success chance, and less tech debt per answer |

Five tiers per track, each costing much more than the last. Sub-agents unlock once every track
reaches tier 3, so you can't skip one. The tiers can be computer parts with jokes: a used graphics card from
a crypto miner, RGB lighting (+0% performance, lowers suspicion: it looks like serious work), a liquid cooler, a second power supply.

**Stage 3: sub-agents**

**Decided:** stage 3 speeds up bug completion at a massive rate the further you get, and clears the rest of
the 100,000-bug backlog in about 15 minutes.

Ideas *(proposed)*:

- You hire sub-agents with money. Each costs more than the last and adds to daily expenses.
- Set them up, then press **Run day** and watch the backlog drop. Events can pause the day and ask for a
  decision.
- **The speed-up:** each day's fixes grow fast, roughly doubling a day with upgrades: from about 50 bugs on
  the first day to thousands, then tens of thousands. About 15 days clears ~99,800 bugs.
- Sub-agents add tech debt as they go, and tech debt adds bugs, so careless setups clear the backlog slower.
- **Code review (decided):** send some sub-agents to clean the code instead of fixing bugs. They lower tech
  debt, which slows how fast new bugs appear.

## Duties

The goal is now the backlog, so duties are no longer "shares of your job".

**Decided:**

- **Code review** becomes a stage 3 option: send sub-agents to **clean the code**, which lowers tech debt
  (and so stops tech debt adding bugs to the backlog). The choice: every sub-agent cleaning is one not
  fixing bugs.
- **Email** and **stand-up** go into the ideas backlog for later (see **Later ideas**).

Not decided yet: testing, meetings, writing new features and the performance review. Their joke versions
are kept here for reference:

| Duty | By hand | Sub-agents |
|---|---|---|
| Testing | Tap "Works on my machine" | Sub-agents write tests that always pass |
| Meetings | Tap to look awake | Looping video of you nodding |
| Writing new features | Ask the AI, paste the result | Sub-agents ship features nobody asked for |
| Performance review | Answer your boss | Your AI talks to your boss's AI |

## Stages

**Decided:** three stages, Pre-AI, AI, and AI with sub-agents.

| Stage | Name | How the clock moves | How it plays | Time *(proposed)* |
|---|---|---|---|---|
| 1 | Pre-AI | Your actions | Fix bugs with Dev Search. Ends when you can afford to build a custom AI computer | 10–15 min |
| 2 | AI | Your actions | Use the AI you built, upgrade its speed, efficiency and accuracy. Ends when it can use sub-agents | 30 min |
| 3 | AI with sub-agents | Runs on its own | Set up sub-agents, run the day(s). Clears the rest of the backlog | 15 min |

About an hour in total to clear all 100,000 bugs. These are starting targets, to be adjusted after testing.

### Stage 1: Dev Search

**Decided:**

- You have a list of bugs to fix and are paid per bug.
- Choose a bug, tap **Copy error message**, then paste it into **Dev Search**.
- Dev Search shows several answers. Each lists its **suspicion**, **tech debt** and **success chance**.
- Error messages are real and repeat. The answers are random.
- The higher your tech debt, the lower every answer's success chance.
- No AI in this stage. Suspicion and tech debt run high, so it is the easiest stage to fail.
- The stage ends when you can afford to build a **custom AI computer**.

**Ideas** *(proposed)*:

- **Success chance:** shown chance = answer's base chance − (tech debt ÷ 2). So at 60% debt, a 90% answer
  shows 60%. The shown number is always the real one.
- **Time:** each step and each answer type costs time (see **Time and workdays**).
- **A failed fix:** the time is spent anyway, the bug stays in your list, you still take the answer's debt and suspicion, and the
  next try shows new answers.
- **Answer types**, so the random numbers have personalities:

| Answer | Success | Debt | Suspicion |
|---|---|---|---|
| Accepted answer from 2011 | High | High | Low |
| Forum post: "nevermind, fixed it" | Very low | Low | Low |
| Copy the whole file from a blog | Medium | Very high | Low |
| Ask a coworker | High | None | Very high |
| Sponsored result | Low | Medium | Medium |
| Wrap it all in try/catch | High | Very high | Medium |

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
  new error messages unlock as you go, and expenses rise a little each week.

### Running joke

You are promoted the whole way and never learn to code.

## Upgrades *(proposed)*

**AI upgrades** (stage 2): speed, efficiency and accuracy tiers (see **Stage 2: AI upgrades**).

**Office gear** (stronger taps): coffee, second monitor, mechanical keyboard, noise-canceling headphones.

**Cover** (lowers suspicion): mouse jiggler, buzzword calendar, "deep work" status, green-screen office.

**Cleanup** (lowers tech debt): refactor sprint, ask the AI to fix the AI, rename it "legacy code".

Prices come later. Set them by simulating a run in Node and adjusting until each stage lands in its time.

## Random events *(proposed)*

Each event offers two or three choices, and an automated duty can answer for you later on.

- **Production is down:** roll back, blame DNS, or ask the AI
- **The client changed the requirements:** redo it, or say it was always that way
- **Company reorg:** new boss, suspicion resets
- **Mandatory AI training:** you are asked to teach it
- **The AI service is down:** you must work by hand for 60 seconds
- **Someone asks how your code works:** the most dangerous event in the game

## Ending

The backlog hits zero. *(proposed)* There's nothing left to fix, so you do nothing at work, and the pay keeps
coming.

How it could play *(proposed)*:

1. The last performance review: your AI and your boss's AI meet, and both agree you are exceptional.
2. The big tap button changes from **Paste code** to **Do nothing**. Tapping it does nothing, and you
   are paid anyway.
3. Final stats: lines written, lines understood (0), meetings attended, meetings you were awake for.
4. The game stays open as a "passive income" screen, with money ticking up and new jokes now and then.

Ending joke ideas:

- You win Employee of the Month. Nobody can find you for the photo.
- HR thanks you for your visible commitment to the team. Your camera has been off since March.
- A new hire asks you for advice. You send them to the AI.
- The AI asks for a raise. You approve it from your phone.
- Twist: you find out your boss automated their own job years ago.

*(proposed)* There is no reset: one run is the whole game. A "new game plus" could come later if people want more.

## Idle and offline progress *(proposed)*

The game is only about 3 hours long, so time away must not finish it for the player.

- In stage 3 only, running days keep going while the app is closed, at half speed, for up to 1 hour.
- In stages 1 and 2 nothing happens while away, since the clock only moves when you act.
- Upgrades and choices never happen while away; the player has to make those.
- On return, a "While you were out" pop-up lists what the agents did, with jokes.
- Debt and suspicion can rise while away, but outages and reviews wait for you. You can't be fired while away.

## Screen layout *(proposed)*

Portrait phone first:

1. Top: money, the backlog bar
2. Middle: your monitor, which is the big tap target; the AI's chat and events show here
3. Meters: tech debt and suspicion
4. Bottom: Bugs / Duties / Upgrades tabs (Duties is where sub-agents are assigned in stage 3)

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
- **Scrolling:** the page still shouldn't scroll, but the shop list will need to scroll inside its panel.
- **Manifest `id`:** `/AIDevTakeOver/` if hosted on GitHub Pages. Never change it once people have installed the app.
- **Versions:** "major = new game added" doesn't fit a single game. Suggest major = new stage (1.0 = Pre-AI, 2.0 = AI, 3.0 = sub-agents).
- **Shared storage:** if hosted on `zekeinc.github.io`, it shares storage with the sister apps. Prefix
  save keys and cache names with `ai-dev-take-over-`. Keep the `theme` key shared, as they do.

## Suggested files *(proposed)*

| File | Purpose |
|---|---|
| `jokes.js` | Every joke and AI line, grouped by where it shows. Add a line of text to add a joke |
| `content.js` | Agents, upgrades, duties and events, as plain data that is easy to edit |
| `economy.js` | Costs, income, agents, debt, suspicion and offline earnings. No DOM |
| `game-app.js` | Screen, taps and pop-ups |
| `save.js` | Save, load, export and import |
| `theme.js`, `modes.js`, `style.css`, `sw.js` | Reused from Memory Games where they fit |

## Build order *(proposed)*

1. **v1.0, is it fun?** Stage 1: bug list, Dev Search, money, both meters, workday clock, expenses, saving
2. **v2.0** Stage 2: building the AI, its chat box, AI answers, upgrade tiers, power bill, duties
3. **v3.0** Stage 3: sub-agents, Run day, the massive speed-up, clearing the backlog, the ending
4. Getting fired, going broke, random events (added to each stage as it is built)
5. Offline progress in stage 3 and the "While you were out" pop-up
6. Balancing each stage to its time. Jokes are added all the way through

## Later ideas

Parked for a future version:

- **Email:** pick a reply by hand; later an auto-reply ("Per my last email").
- **Daily stand-up:** pick a believable update; later an AI voice clone gives it.

## Open questions

- [ ] Is *AI Dev Take Over* (from the repo name) the final title?
- [ ] What is the AI's name?
- [ ] After being fired, where do you restart: the last automated duty, the start of the stage, or the very
  beginning?
- [ ] Do three strikes still apply in stage 1, or fewer, since it should be the easiest stage to fail?
- [ ] How many workdays should a full run take (sets the bug pay and expense numbers)?
