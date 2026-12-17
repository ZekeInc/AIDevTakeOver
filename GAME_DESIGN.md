# AI Dev Take Over (working title)

A satirical incremental web game. You are a new developer with no coding knowledge, working towards
fully automating your own job with AI before anyone notices.

Status: concept. Started 2026-12-17.

Repository: https://github.com/ZekeInc/AIDevTakeOver

**How to read this file:** items under **Decided** are settled. Everything marked *(proposed)* is a
starting suggestion to keep, change or delete.

## Decided

- **Genre:** incremental / clicker, like Cookie Clicker. Buy upgrades, get work done faster.
- **Player:** a new developer at a corporation who can't code.
- **Goal:** fully automate your job with AI.
- **Tone:** office satire.
- **Pace:** starts active, ends idle.
- **Platform:** web game, following the Multi Puzzle / Memory Games standards (see **Coding standards**).

## The main idea *(proposed)*

The goal and the pace are the same thing. Your job is a list of duties, and at first you do every one
by hand. Each duty you automate is something you no longer tap, so the game goes idle *because* you
are winning.

The main progress bar is **Job automated: 0% → 100%**.

## Core loop *(proposed)*

1. Tap to paste AI code you don't understand → **lines of code**
2. Lines complete **tickets**
3. Tickets pay **money**
4. Money buys AI tools, office gear and automations
5. Automations take over duties → fewer taps, more output
6. Faster output brings more **tech debt** and **suspicion** to manage

## Resources *(proposed)*

| Resource | Goes up from | Used for / effect |
|---|---|---|
| Lines of code | Tapping, AI tools | Completing tickets |
| Money | Finished tickets | Buying everything |
| Tech debt | Shipping AI code nobody read | Slows output, causes bugs and outages |
| Suspicion | Outages, odd answers in meetings, being too fast | At 100%: performance review |

Neither meter should end the game. High debt slows you down, and a performance review costs money and
time. Both should be a setback to laugh at, not a lost save.

## Duties to automate *(proposed)*

| Duty | By hand (active) | Automated (idle) | Share of job |
|---|---|---|---|
| Writing code | Tap to paste | AI agent writes constantly | 25% |
| Testing | Tap "Works on my machine" | AI writes tests that always pass | 15% |
| Fixing bugs | Tap bugs as they appear | AI fixes bugs, sometimes adds two | 15% |
| Email | Pick a reply | Auto-reply: "Per my last email" | 10% |
| Daily standup | Pick a believable update | AI voice clone gives the update | 10% |
| Code review | Tap "Looks good to me" | AI approves its own code | 10% |
| Meetings | Tap to look awake | Looping video of you nodding | 10% |
| Performance review | Answer your boss | Your AI talks to your boss's AI | 5% |

## Stages *(proposed)*

| Stage | Title | Automated | How it plays |
|---|---|---|---|
| 1 | New hire | 0–15% | All tapping. Learn code → tickets → money |
| 2 | Junior developer | 15–40% | First AI tools. Tech debt appears |
| 3 | Senior developer | 40–70% | Suspicion appears. Choose what to automate next |
| 4 | "10x engineer" | 70–95% | Mostly idle. Step in for events and big choices |
| 5 | Fully automated | 100% | Idle. Ending and reset |

Running joke: you are promoted the whole way and never learn to code.

## Upgrades *(proposed)*

**AI tools** (make lines every second)

| Tool | First cost | Lines per second | Joke |
|---|---|---|---|
| Free chatbot | $15 | 0.1 | Apologizes, then repeats the mistake |
| Autocomplete plugin | $100 | 1 | Finishes your sentences, wrongly |
| Paid chatbot | $1,100 | 8 | The same mistakes, faster |
| Coding agent | $12,000 | 47 | Deleted the failing tests. Tests now pass |
| Agent swarm | $130,000 | 260 | 40 agents in a meeting with each other |
| Agent that manages agents | $1,400,000 | 1,400 | Middle management, automated |

Each copy costs 15% more than the last. All numbers are untested placeholders.

**Office gear** (stronger taps): coffee, second monitor, mechanical keyboard, noise-canceling headphones.

**Cover** (lowers suspicion): mouse jiggler, buzzword calendar, "deep work" status, green-screen office.

**Cleanup** (lowers tech debt): refactor sprint, ask the AI to fix the AI, rename it "legacy code".

## Random events *(proposed)*

Each event offers two or three choices, and an automated duty can answer for you later on.

- **Production is down:** roll back, blame DNS, or ask the AI
- **The client changed the requirements:** redo it, or say it was always that way
- **Company reorg:** new boss, suspicion resets
- **Mandatory AI training:** you are asked to teach it
- **The AI service is down:** you must work by hand for 60 seconds
- **Someone asks how your code works:** the most dangerous event in the game

## Ending and reset *(proposed)*

At 100%, the company notices the job runs without you and lays you off. You take a job at a new company
and start again, keeping **Résumé points**: permanent bonuses.

Possible secret ending: you find out your boss automated their own job years ago.

## Idle and offline progress *(proposed)*

- Only automated duties earn while the app is closed.
- On return, a "While you were out" pop-up lists what your AI did, with jokes.
- Offline earnings are capped (start with 8 hours); upgrades raise the cap.
- Nothing bad happens while away: debt and suspicion can rise, but outages and reviews wait for you.

## Screen layout *(proposed)*

Portrait phone first:

1. Top: money, lines per second, Job automated bar
2. Middle: your monitor, which is the big tap target; events pop up here
3. Meters: tech debt and suspicion
4. Bottom: Tools / Duties / Upgrades tabs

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
| `content.js` | All tools, upgrades, duties, events and jokes, as plain data that is easy to edit |
| `economy.js` | Costs, income, debt, suspicion and offline earnings. No DOM |
| `game-app.js` | Screen, taps and pop-ups |
| `save.js` | Save, load, export and import |
| `theme.js`, `modes.js`, `style.css`, `sw.js` | Reused from Memory Games where they fit |

## Build order *(proposed)*

1. **v1.0, is it fun?** Tapping, tickets, money, four AI tools, saving
2. Duties and the Job automated bar
3. Tech debt and bugs
4. Suspicion and random events
5. Offline earnings and the "While you were out" pop-up
6. Ending, reset and Résumé points
7. Balancing, achievements and more jokes

## Open questions

- [ ] Is *AI Dev Take Over* (from the repo name) the final title? Other ideas: *Works on My Machine*, *Looks Good to Me*, *Per My Last Prompt*
- [ ] How long should one full run take: an evening, a week, or longer?
- [ ] Keep both tech debt and suspicion, or only one?
- [ ] What happens at 100%: laid off, promoted to CEO, or a choice?
- [ ] Is the AI a character with a personality, or just a tool?
