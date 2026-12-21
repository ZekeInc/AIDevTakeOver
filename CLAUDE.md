# AI Dev Take Over

A satirical incremental web game: you are a contractor who can't code, paid per bug fixed. The goal is
to clear a **backlog of 100,000 bugs** in about an hour, with more and more help from AI. The full design is in `GAME_DESIGN.md`.

Built the same way as its sister apps, Multi Puzzle (https://github.com/ZekeInc/Multi-Puzzle) and
Memory Games (https://github.com/ZekeInc/MemoryGames): plain HTML/CSS/JavaScript, no dependencies and
no build step. Installable as a home-screen app and works offline. Graphics are minimal on purpose (CSS
bars, text and one SVG icon) so it runs on anything.

**Built so far:** stage 1, **Pre-AI** (Dev Search), and stage 2, **AI** (v2.0). Stage 3 (AI with
sub-agents) is designed in `GAME_DESIGN.md` but not built yet.

## Files

| File | Purpose |
|---|---|
| `index.html` | All markup: top bar, status bars, work area (bug list / one bug / stage complete), actions, pop-ups (How to play, Shop, and one shared event pop-up) |
| `style.css` | All styles. Theme colours are CSS variables on `:root` (light) and `:root[data-theme="dark"]`, as in the sister apps |
| `theme.js` | Light/dark toggle, copied from Memory Games. Dark is the default; an inline script in `<head>` applies it before the page draws |
| `ui.js` | Page helpers adapted from Memory Games' `modes.js`: `--app-h` screen fitting, `UI.popup`, `UI.message`, `UI.buzz`, `UI.VERSION` |
| `content.js` | Game data (`Content`): real error messages, Dev Search answer types, action times, office upgrades, classes; stage 2's AI answer types and AI upgrade tracks |
| `jokes.js` | Every joke and flavour line (`Jokes`), grouped by where it shows. Add a line of text to add a joke |
| `economy.js` | All game rules (`Economy`) for stages 1 and 2, and their tuning numbers. No DOM |
| `game-app.js` | The screen: draws the state, handles taps, runs pop-ups, saves |
| `sw.js` | Service worker: offline cache, network-first (cached copy if the network takes over 3 s) |
| `manifest.webmanifest`, `icons/` | Home-screen install. `icon.svg` is the source; PNGs are rendered with `rsvg-convert` (the maskable and Apple icons have the art scaled to 78% on the background colour) |
| `GAME_DESIGN.md` | The game design: decided items and *(proposed)* ideas |
| `TODO.md` | Planned work |

`content.js`, `jokes.js` and `economy.js` have no DOM code and load in Node with `require()` for
testing. `economy.js` gets the other two with `require()` in Node and from `window` in the browser.

## How the code fits together

- **The state** is one plain object (`Economy.newGame()`), saved as JSON after every change to
  `localStorage` key `ai-dev-take-over-save-v1`. `saveVersion` in it must equal `Economy.SAVE_VERSION`
  or the save is ignored: bump `SAVE_VERSION` if the state's shape changes in a way old saves can't load.
  For added fields, prefer `Economy.migrate(state)` (run on every load), which fills in anything an older
  save is missing. v1.x saves that had finished stage 1 carry on in stage 2.
- **`state.stage`:** 1 = Pre-AI, 2 = AI. `stageComplete` means the current stage's goal is done and the
  game is waiting for the next version (stage 2's end screen).
- **Rules** are functions in `economy.js` that take the state, change it in place and return a result
  for the UI (`{ ok, reason, … }`; `reason: 'time'` = doesn't fit in today's time). Random choices take a
  `rand` function (default `Math.random`) so tests can replay a game.
- **The UI** (`game-app.js`) calls a rule, then `update(message, cls)` redraws everything, saves, and sets
  the message line. Events from a rule (`outage`, `review`) are shown one after another by `showEvents`.
- **One event pop-up** (`dialog({ title, lines, rows, buttons, dismissValue })` in `game-app.js`) is used
  for the end of day, outages, reviews, being fired, going broke and the stage end. It returns a promise
  of the button pressed. Leave `dismissValue` out when it needs an answer (a review): then Escape,
  tapping outside and the back button don't close it.

## The backlog (whole-game goal)

`state.backlog` starts at `BACKLOG_START` (100,000). Each fixed bug clears one. Tech debt creates more:
each point of debt an answer adds creates `BUGS_PER_DEBT_POINT` (0.1) bugs, rounded, and an outage adds
`OUTAGE_BUGS` (50). Stages 1 and 2 barely dent it on purpose (careful play: about −20 in stage 1, about
even in stage 2; reckless play grows it by hundreds to thousands). Stage 3 (not built) is meant to clear
the rest at a massively growing rate. Shown as the **Backlog** bar and on the end-of-day summary
(`backlogLine` in `game-app.js`). Older saves get `100,000 − bugs fixed` (`migrate`).

## Stage 1 rules (`economy.js`)

All numbers are placeholders, named constants at the top of `economy.js` and in `content.js`.

- **Workday:** 8 hours from 9:00 AM. The clock only moves when you act. An action that doesn't fit in
  the time left can't be started.
- **Bugs:** each morning the list is topped up to `OPEN_BUGS_TARGET` (12), plus one regression per 25%
  tech debt (pays half), up to `MAX_OPEN_BUGS` (16). If the list runs out during the day, `MIDDAY_BUGS`
  (4) more arrive, so there is always work. Error messages repeat over the game but not within
  the list. Pay by difficulty: $80 / $140 / $220; harder bugs get more common each week.
- **Fixing:** Copy error message (5 min; the Learn Ctrl+C upgrade removes this step) → Search (10 min)
  → pick one of 3 answers. Each answer type has
  a fixed time and random success / debt / suspicion within its ranges (`ANSWER_TYPES` in `content.js`).
  Balance rule for answer types: the longer an answer takes, the better its success compared with its
  debt and suspicion. Exception: Ask a coworker (10 min, 85–99%, no debt, but +25–40 suspicion).
  Sponsored results are bad at everything.
  With the **Dual monitors** upgrade, each bug in the list gets a Search button (left of the pay): one
  tap copies if needed, searches, and opens the bug at its answers (`Economy.quickSearch`). The list
  rows are `role="button"` divs, not `<button>`s, so they can hold it.
  **Shown chance = base + 5 per class taken − debt × 0.4 − difficulty (Easy 0, Medium 10, Hard 25)**, kept within
  5–99%; the shown number
  is the real one. Debt and suspicion are added win or lose. A failed fix means copying and searching again.
- **Read the code:** 2 h, −30 tech debt, pays nothing.
- **Tech debt 100%:** an outage. Suspicion +30, debt drops to 70.
- **Suspicion:** −15 each night (more with the Mouse jiggler). At 100%: a surprise review (3 answers,
  each with a pass chance in `jokes.js`, shown on the buttons, plus the Buzzword cheat sheet's bonus). Pass or fail, suspicion drops to 50; failing gives a strike. Strikes clear after 5
  workdays with no new one. 3 strikes = **fired**: lose half your money and the rest of the day, then
  you're rehired next morning with no strikes and no suspicion.
- **Expenses:** paid at the end of each day: living costs ($60, +$10 a week for 10 weeks) plus a joke
  receipt line. Below $0 = overdraft (warning); still below $0 after the next day = **broke**: money
  resets to $0.
- **Shop** (`content.js`):
  - **Classes** (`CLASSES`): 5 tiers, taken in order ($30–$300). Each one: +5% chance on every answer
    for good, and −15 suspicion right away (`CLASS_SUCCESS_BONUS`, `CLASS_SUSPICION_DROP` in `economy.js`).
  - **Work faster** and **Look less suspicious** upgrades (`UPGRADES`, by `group`), bought once, in
    the order listed in each group (`Economy.upgradeNeeded`). Like classes, the Shop shows only the next
    one in each group (`Economy.nextUpgrade`), so later ones are a surprise: Learn Ctrl+C → Dual monitors → Ad blocker
    → Headphones; Mouse jiggler → "Deep work" block → Buzzword cheat sheet → Busy-looking spreadsheet →
    RGB lighting.
    Effects: shorter actions, no sponsored results, less suspicion per answer, more suspicion fading
    each night, a bonus to review pass chances.
- **Goal:** build the custom AI computer ($2,000) in the Shop. That ends stage 1.
- Being fired or going broke adds a letter to the **Termination letters** list (in How to play).

## Stage 2 rules (`economy.js`, "Stage 2" sections)

Starts when you build the AI computer (`buildAI` sets `stage = 2`). Everything from stage 1 still works
(bugs, Dev Search, Read the code, reviews, expenses, the Shop).

- **Ask the AI** on a bug (`askAI`): `AI_ASK_MINUTES` (10) and `AI_ASK_COST` ($12 usage). One answer,
  picked by weight from `AI_ANSWER_TYPES` (right, rewrite, can't-see, confident, made-up). Asking again
  replaces it. Tap the answer to use it (`useAIAnswer`); it works like a Dev Search answer (same
  `applyAnswer`). With Dual monitors, the list's quick button says **Ask AI**.
- **AI upgrade tracks** (`AI_TRACKS`, `upgradeAI`): Speed (AI minutes −12% per tier), Efficiency (ask
  cost −15% per tier), Accuracy (+4% success and −12% debt per tier). 5 tiers each, bought in order;
  the Shop shows only the next tier of each track.
- **Expenses** add a **power bill** ($25 a day) and the day's **AI usage** (a joke label from
  `AI_USAGE_LABELS`). The End day button shows tonight's bill so far (`expensesSoFar`).
- **The AI's chat line** (`aiSays`, `state.aiLine`): lines from `Jokes.AI_CHAT` by mood and event
  (built, morning, ask, fixed, failed, upgrade). Mood (`aiMood`) by total tiers: eager, confident from 3,
  cocky from 7.
- **Goal:** every track at tier 3 (`SUB_AGENT_TIER`), then **Enable sub-agents** in the Shop ends
  stage 2. The goal bar shows tiers (n / 9).
- **Balance:** the stage 2 simulation (starting with stage 1's Shop bought) takes about 400 actions
  careful, 470 middle, 590 reckless (fired ~3×): about 30–35 minutes at ~4.5 s per action.

**Balance check (v1.2):** target 10–15 minutes. The owner's v1.1 playtest took 22 minutes for what the
simulation counts as ~290 actions, so about 4.5 seconds per action; the target is ~140–200 actions.
A Node simulation of three play styles (careful, middle, reckless) finishes in about 5 workdays and
170–250 actions when buying everything in the Shop, or about 5–10 workdays and 120–330 actions when
buying nothing. Reckless play (never reading the code) gets fired about once.

## Conventions

Same as the sister apps:

- **Code:** variable names in readable English, small single-purpose functions, named constants
  instead of magic numbers, comments that explain why, game logic kept separate from the UI. No
  outside libraries unless really needed. Avoid newer JavaScript syntax that older browsers lack
  (no `?.` or `??`), so it runs on older phones.
- **Cache busting:** when changing any CSS/JS file, bump its `?v=` number in `index.html` and bump the
  version (see Versions), which also names `CACHE` in `sw.js`. If you add a file, add it to `FILES` in `sw.js`.
- **Shared site:** if hosted at `zekeinc.github.io/AIDevTakeOver/`, it shares `localStorage` and cache
  storage with the sister apps. App keys and caches start with `ai-dev-take-over-`, and the service
  worker only deletes caches with that prefix. The `theme` key is shared on purpose.
- **Manifest `id`:** `/AIDevTakeOver/`. Never change it once people have installed the app.
- **Pop-ups** use `UI.popup(modal, focusEl, dismiss)`: Escape, tapping outside and the phone's back
  button call `dismiss`. When one pop-up closes and another opens straight away, the second takes over
  the first one's history entry (see `claimEntry` in `ui.js`), so back still closes only the top one.
- **Themes:** check UI changes in both dark and light. Don't use `prefers-color-scheme`.
- **Layout:** fits phones down to 320px wide with no page scrolling; only the work area (`.panel`) and
  pop-ups scroll inside. Landscape phones (`orientation: landscape` and `max-height: 600px`) put the
  status, message and actions on the left and the work area on the right. Size from `--app-h`, not
  `100dvh`. Respect `prefers-reduced-motion`.
- **No zooming:** `maximum-scale=1, user-scalable=no`, `touch-action: pan-x pan-y`, and `ui.js` cancels
  Safari's `gesturestart`.
- **Confirm before losing progress:** Start over, ending the day early (1 h or more left), building
  the AI computer and enabling sub-agents ask first.

## Versions

- `major.minor`, shown as `v1.0` in the corner of How to play (`.app-version`, from `VERSION` in `ui.js`).
  `CACHE` in `sw.js` is `ai-dev-take-over-v<version>`: always change both together.
- **Major** (N.0): one more for each new stage (1.0 = Pre-AI, 2.0 = AI, 3.0 = AI with sub-agents).
- **Minor** (1.N): one more for any other release. After 1.9 comes 1.10.
- Bump once per release (pull request), not per commit.

## Testing

There is no test framework. Check changes by:
- Running logic in Node, e.g.
  `node -e "const E=require('./economy.js'); const s=E.newGame(); console.log(s.bugs)"`.
- Serving the folder (`python3 -m http.server`) and driving it with Playwright using phone sizes:
  the owner's Samsung Galaxy S24 (`360 × 780`, plus shorter heights for the browser bars, and `780 × 360`
  landscape), `320 × 568` (iPhone SE) and `390 × 844` (iPhone 13). Check for page errors and no page
  overflow, in both themes. To reach rare events, put a prepared save (made in Node with
  `economy.js`) in `localStorage` before loading: e.g. `debt = 100, suspicion = 95` gives an outage
  then a review; `stage = 2` starts in stage 2.
