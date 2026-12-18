# AI Dev Take Over (working title)

A satirical incremental web game. You are a new developer with no coding knowledge, working towards
fully automating your own job with AI before anyone notices.

Status: concept. Started 2026-12-17.

Repository: https://github.com/ZekeInc/AIDevTakeOver

**How to read this file:** items under **Decided** are settled. Everything marked *(proposed)* is a
starting suggestion to keep, change or delete.

## Decided

- **Genre:** incremental / clicker, like Cookie Clicker. Buy upgrades, get work done faster.
- **Player:** a contractor at a corporation who can't code, paid per bug fixed.
- **Goal:** fully automate your job with AI.
- **Tone:** office satire.
- **Pace:** starts active, ends idle.
- **Length:** a short game, 4–6 hours of actual playing time.
- **Stage 1 has no AI:** you use **Dev Search** (a Google-style search) to find answers. Suspicion and tech
  debt are both high, so it is the easiest stage to fail.
- **The AI:** arrives after stage 1. One character who stays with you from then on. You use it to send agents to do your work.
- **Meters:** both tech debt and suspicion.
- **Time:** every action costs time, and you only get so much time per day. Each action and each answer
  type takes a different amount of time.
- **Expenses:** due regularly, and they go up as your AI usage goes up.
- **Losing:** possible, but hard to do (easiest in stage 1). Two ways: getting fired, or not earning enough
  to pay your expenses. Losing gets you extra jokes.
- **Ending:** you do nothing at work and keep getting paid. Your job is now passive income.
- **Jokes:** added over time, as the game is built.
- **Platform:** web game, following the Multi Puzzle / Memory Games standards (see **Coding standards**).

## The main idea *(proposed)*

The goal and the pace are the same thing. Your job is a list of duties, and at first you do every one
by hand. Each duty you automate is something you no longer tap, so the game goes idle *because* you
are winning.

The main progress bar is **Job automated: 0% → 100%**.

## Core loop *(proposed)*

1. Pick a bug from your list
2. Get a fix you don't understand (from Dev Search in stage 1, then from the AI and its agents)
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
- Agents don't use your time; they cost money instead. That is the point of them: your time is fixed, so
  buying agents is the only way to fix more bugs per day, and it raises your expenses.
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

- Paid at the end of each workday: **living costs** (a flat amount) + **AI subscription** (from stage 2) +
  **AI usage** (more for each agent and each model upgrade).
- Stage 1 has living costs only. It's tight but survivable, so saving up for the subscription is the goal.
- Later the bill grows with every agent, so hiring too fast can bankrupt you. That stops "just buy
  everything" from being the right answer.
- The end-of-day summary shows money earned vs. the bill, with the AI's usage line as a joke itemized
  receipt ("Tokens spent apologizing: $14.20").

**Going broke** *(proposed)*:

- Can't pay → you go into **overdraft** (money below zero) and get a warning.
- Still in overdraft at the end of the **next** workday → you lose.
- Losing jokes: your AI subscription is cancelled mid-sentence; a "Bankruptcy notices" set alongside the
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

## The AI and its agents *(proposed)*

The AI is the main character besides you. It talks in a chat box on your monitor, gives hints, comments
on events and delivers most of the jokes. Its attitude changes as it takes over:

| Job automated | Attitude |
|---|---|
| 0–15% (from stage 2) | Eager and apologetic. Wrong a lot, very sorry about it |
| 15–40% | Helpful. Starts finishing your sentences |
| 40–70% | Confident. Says "we" about your work |
| 70–95% | In charge. Assigns *you* tasks |
| 100% | Content. Suggests you take up a hobby |

**How agents work**

- You hire agents with money. Each one costs more than the last.
- You send each agent to a duty, and can move it at any time.
- The first agent on a duty does it slowly and you can still help by tapping. More agents do it faster.
- A duty is **automated** once it has enough agents. Its share is then added to Job automated.
- Agents on code add tech debt. Agents on people duties (standup, email, meetings) can add suspicion.

The choice that keeps this interesting: you never have quite enough agents, so which part of your job do
you give up next?

## Duties to automate *(proposed)*

| Duty | By hand (active) | With agents (idle) | Share of job |
|---|---|---|---|
| Writing code | Tap to paste | Agents write constantly | 25% |
| Testing | Tap "Works on my machine" | Agents write tests that always pass | 15% |
| Fixing bugs | Tap bugs as they appear | Agents fix bugs, sometimes add two | 15% |
| Email | Pick a reply | Auto-reply: "Per my last email" | 10% |
| Daily standup | Pick a believable update | AI voice clone gives the update | 10% |
| Code review | Tap "Looks good to me" | Agents approve each other's code | 10% |
| Meetings | Tap to look awake | Looping video of you nodding | 10% |
| Performance review | Answer your boss | Your AI talks to your boss's AI | 5% |

## Stages *(proposed)*

About 4.5 hours in total, leaving room for slower players within the 4–6 hour goal.

| Stage | Title | Automated | Time | How it plays |
|---|---|---|---|---|
| 1 | New contractor | 0% | 20 min | No AI. Fix bugs with Dev Search. Ends when you buy the AI subscription |
| 2 | Junior developer | 0–40% | 40 min | Meet the AI. Hire agents and send them to duties |
| 3 | Senior developer | 40–70% | 75 min | Choose what to give up next |
| 4 | "10x engineer" | 70–95% | 90 min | Mostly idle. Step in for events and big choices |
| 5 | Nothing left to do | 95–100% | 45 min | Automate the performance review, reach the ending |

### Stage 1: Dev Search

**Decided:**

- You have a list of bugs to fix and are paid per bug.
- Choose a bug, tap **Copy error message**, then paste it into **Dev Search**.
- Dev Search shows several answers. Each lists its **suspicion**, **tech debt** and **success chance**.
- Error messages are real and repeat. The answers are random.
- The higher your tech debt, the lower every answer's success chance.
- No AI in this stage. Suspicion and tech debt run high, so it is the easiest stage to fail.
- The stage ends when you have enough money to buy an **AI subscription**.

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
- **Ending:** buying the subscription changes Dev Search's top result into an AI answer, and the AI
  introduces itself.

### Running joke

You are promoted the whole way and never learn to code.

## Upgrades *(proposed)*

**AI model** (makes every agent faster; the AI character announces each one proudly)

| Model | Joke |
|---|---|
| Free tier | Apologizes, then repeats the mistake |
| Pro | The same mistakes, faster |
| Max | Deleted the failing tests. Tests now pass |
| Enterprise | Now with a logo your boss recognizes |
| Agents that manage agents | Middle management, automated |

**Office gear** (stronger taps): coffee, second monitor, mechanical keyboard, noise-canceling headphones.

**Cover** (lowers suspicion): mouse jiggler, buzzword calendar, "deep work" status, green-screen office.

**Cleanup** (lowers tech debt): refactor sprint, ask the AI to fix the AI, rename it "legacy code".

Prices come later. Set them by simulating a run in Node and adjusting until it lands in 4–6 hours.

## Random events *(proposed)*

Each event offers two or three choices, and an automated duty can answer for you later on.

- **Production is down:** roll back, blame DNS, or ask the AI
- **The client changed the requirements:** redo it, or say it was always that way
- **Company reorg:** new boss, suspicion resets
- **Mandatory AI training:** you are asked to teach it
- **The AI service is down:** you must work by hand for 60 seconds
- **Someone asks how your code works:** the most dangerous event in the game

## Ending

Your job is 100% automated. You do nothing at work, and the pay keeps coming.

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

The game is only 4–6 hours long, so time away must not finish it for the player.

- Agents keep earning while the app is closed, at half speed, for up to 1 hour.
- Job automated never rises while away; the player has to make those choices.
- On return, a "While you were out" pop-up lists what the agents did, with jokes.
- Debt and suspicion can rise while away, but outages and reviews wait for you. You can't be fired while away.

## Screen layout *(proposed)*

Portrait phone first:

1. Top: money, lines per second, Job automated bar
2. Middle: your monitor, which is the big tap target; the AI's chat and events show here
3. Meters: tech debt and suspicion
4. Bottom: Duties (send agents) / Upgrades tabs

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
- **Versions:** "major = new game added" doesn't fit a single game. Suggest major = new stage or system.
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
2. The AI's chat box, hiring agents, sending agents to duties, and the Job automated bar
3. Bugs, outages and cleanup upgrades
4. Surprise reviews, random events and getting fired
5. The ending
6. Offline earnings and the "While you were out" pop-up
7. Balancing to 4–6 hours. Jokes are added all the way through

## Open questions

- [ ] Is *AI Dev Take Over* (from the repo name) the final title?
- [ ] What is the AI's name?
- [ ] After being fired, where do you restart: the last automated duty, the start of the stage, or the very
  beginning?
- [ ] Do three strikes still apply in stage 1, or fewer, since it should be the easiest stage to fail?
- [ ] Workdays in the idle stages: do they advance on their own in real time (e.g. one workday every few
  minutes), or only when you press **End day**? This decides how idle works with time and expenses.
- [ ] How many workdays should a full run take (sets the bug pay and expense numbers)?
