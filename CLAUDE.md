# AI Dev Take Over

A satirical incremental web game: you are a contractor who can't code, paid per bug fixed. The goal is
to clear a **backlog of 9,223,372,036,854,775,807 bugs** (the largest 64-bit integer), with more and more help from AI. The full design is in `GAME_DESIGN.md`.

Built the same way as its sister apps, Multi Puzzle (https://github.com/ZekeInc/Multi-Puzzle) and
Memory Games (https://github.com/ZekeInc/MemoryGames): plain HTML/CSS/JavaScript, no dependencies and
no build step. Installable as a home-screen app and works offline. Graphics are minimal on purpose (CSS
bars, text and one SVG icon) so it runs on anything.

**Built so far:** all three stages (v3.0; v3.1 adds hiring 10 / 100 / max at once; v3.2 explains tech debt's effect; v3.3 draws the skill tree as a git commit graph): stage 1 **Pre-AI** (Dev Search), stage 2 **AI**, and stage 3
**AI with sub-agents**. One **skill tree** (bought with money) replaces the old shops in every stage.

## Files

| File | Purpose |
|---|---|
| `index.html` | All markup: top bar, status bars, work area (bug list / one bug / stage complete), actions, pop-ups (How to play, Skill tree, Hire, and one shared event pop-up); stage 3's command center |
| `style.css` | All styles. Theme colours are CSS variables on `:root` (light) and `:root[data-theme="dark"]`, as in the sister apps |
| `theme.js` | Light/dark toggle, copied from Memory Games. Dark is the default; an inline script in `<head>` applies it before the page draws |
| `ui.js` | Page helpers adapted from Memory Games' `modes.js`: `--app-h` screen fitting, `UI.popup`, `UI.message`, `UI.buzz`, `UI.VERSION` |
| `content.js` | Game data (`Content`): real error messages, Dev Search answer types, action times, Work faster upgrades, classes; stage 2's AI answer types and AI tracks; stage 3's sub-agent types, skills and skill branches |
| `jokes.js` | Every joke and flavour line (`Jokes`), grouped by where it shows. Add a line of text to add a joke |
| `economy.js` | All game rules (`Economy`) for all three stages, and their tuning numbers. No DOM |
| `game-app.js` | The screen: draws the state, handles taps, runs pop-ups, the skill tree, the Hire menu, stage 3's clock (a 250 ms interval calling `Economy.tick`), saves |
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
- **`state.stage`:** 1 = Pre-AI, 2 = AI, 3 = sub-agents (`state.s3` holds stage 3's agents, skills and
  clock). `stageComplete` is set only when stage 3 clears the backlog: the ending. v2.x saves that had
  finished stage 2 carry on into stage 3 (`migrate`).
- **Rules** are functions in `economy.js` that take the state, change it in place and return a result
  for the UI (`{ ok, reason, … }`; `reason: 'time'` = doesn't fit in today's time). Random choices take a
  `rand` function (default `Math.random`) so tests can replay a game.
- **The UI** (`game-app.js`) calls a rule, then `update(message, cls)` redraws everything, saves, and sets
  the message line. Events from a rule (`outage`) are shown one after another by `showEvents`.
- **One event pop-up** (`dialog({ title, lines, rows, buttons, dismissValue })` in `game-app.js`) is used
  for the end of day, outages and the stage end. It returns a promise
  of the button pressed. Leave `dismissValue` out when it needs an answer: then Escape,
  tapping outside and the back button don't close it.

## The backlog (whole-game goal)

The backlog starts at 9,223,372,036,854,775,807 (`BACKLOG_START_TEXT`). JavaScript numbers are exact only
up to 2^53, so the state keeps **`state.backlogChange`** (bugs created − bugs fixed; backlog = start + change)
and `Economy.backlogDigits(change)` writes the backlog out exactly from two safe-integer parts. Use
`backlogLeft(state)` (a rounded number) only for maths and `backlogCleared(state)` for the ending. Money and
counts in the UI use `formatBig` ("4.61 quintillion") or `formatShort` ("4.61 Qi") in tight spots.
Each fixed bug clears one. Tech debt creates more:
each point of debt an answer adds creates `BUGS_PER_DEBT_POINT` (0.1) bugs, rounded, and an outage adds
`OUTAGE_BUGS` (50). Stages 1 and 2 barely dent it on purpose (careful play: about −20 in stage 1, about
even in stage 2; reckless play grows it by hundreds to thousands). Stage 3 clears
the rest at a massively growing rate. Shown as the **Backlog** bar and on the end-of-day summary
(`backlogLine` in `game-app.js`). Older saves (100,000-bug backlog) keep how far it moved (`migrate`).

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
  a fixed time and random success / debt within its ranges (`ANSWER_TYPES` in `content.js`).
  Balance rule for answer types: the longer an answer takes, the better its success compared with its
  debt. Exception: Ask a coworker (10 min, 85–99%, no debt), offered only `COWORKER_HELPS_PER_DAY` (2)
  times a day (`state.coworkerHelpsToday`).
  Sponsored results are bad at everything.
  With the **Dual monitors** upgrade, each bug in the list gets a Search button (left of the pay): one
  tap copies if needed, searches, and opens the bug at its answers (`Economy.quickSearch`). The list
  rows are `role="button"` divs, not `<button>`s, so they can hold it.
  **Shown chance = base + 5 per class taken − debt × 0.4 − difficulty (Easy 0, Medium 10, Hard 25)**, kept within
  5–99%; the shown number
  is the real one. Debt is added win or lose. A failed fix means copying and searching again.
- **Read the code:** 2 h, −30 tech debt, pays nothing.
- **Tech debt 100%:** an outage. It costs `OUTAGE_MINUTES` (1 h, or the rest of the day), adds 50 bugs
  to the backlog, and debt drops to 70.
- **No losing (v2.2):** suspicion, reviews, getting fired and going broke were removed. Old saves'
  leftover fields are deleted in `migrate`.
- **No expenses (v2.2):** no daily bills. Money is only spent on skills and sub-agents. AI usage costs
  were replaced with rate limits (v3.0).
  Money never goes below $0 (an old save might start below it).
- **Skill tree, stage 1 part** (`content.js`; drawn by `stage1Section` in `game-app.js`):
  - **Classes** (`CLASSES`): 5, taken in order ($20–$150). Each one: +5% chance on every answer
    for good (`CLASS_SUCCESS_BONUS` in `economy.js`).
  - **Work faster** (`UPGRADES`, `group: 'speed'`), bought in order (`Economy.upgradeNeeded`):
    Learn Ctrl+C → Dual monitors → Ad blocker → Headphones ($20–$80).
  - Only owned skills and the next one show; later ones are "???".
- **Goal:** the **Custom AI computer** node ($1,500). Buying it starts stage 2.

## Stage 2 rules (`economy.js`, "Stage 2" sections)

Starts when you build the AI computer (`buildAI` sets `stage = 2`). Everything from stage 1 still works
(bugs, Dev Search, Read the code, the skill tree).

- **Ask the AI** on a bug (`askAI`): `AI_ASK_MINUTES` (10) and one of today's asks. **Rate limit:**
  `AI_ASKS_PER_DAY` (6) a day, +`ASKS_PER_EFFICIENCY_TIER` (2) per Efficiency tier (`state.aiAsksToday`,
  `aiAsksLeft`). Out of asks (`canAsk`), the button is disabled and the bug says to use Dev Search until
  tomorrow; the list's quick button falls back to Search. One answer,
  picked by weight from `AI_ANSWER_TYPES` (right, rewrite, can't-see, confident, made-up). Asking again
  replaces it. Tap the answer to use it (`useAIAnswer`); it works like a Dev Search answer (same
  `applyAnswer`). With Dual monitors, the list's quick button says **Ask AI**.
- **AI upgrade tracks** (`AI_TRACKS`, `upgradeAI`): Speed (AI minutes −12% per tier), Efficiency (+2 asks
  a day per tier), Accuracy (+4% success and −12% debt per tier). 3 tiers each (v3.1), bought in order
  ($110–$440), shown in the skill tree's stage 2 part like the stage 1 branches.
- Each ask's message names what it was spent on (`AI_USAGE_LABELS`); the last ask of the day gets a
  `RATE_LIMITED` joke.
- **The AI's chat line** (`aiSays`, `state.aiLine`): lines from `Jokes.AI_CHAT` by mood and event
  (built, morning, ask, fixed, failed, upgrade). Mood (`aiMood`) by total tiers: eager, confident from 3,
  cocky from 7.
- **Goal:** the skill tree's **Sub-agents** node, which needs Speed and Accuracy at tier 3 (tracks with
  `neededForSubAgents`; `SUB_AGENT_TIER`). Efficiency is optional (more asks a day). Buying it
  (`enableSubAgents`) starts stage 3. The goal bar shows tiers (n / 6). In stage 3 the skill tree shows
  only the stage 3 part: stage 1 and 2 skills are gone (`skillSections`).

## The skill tree screen (`game-app.js`, v3.3)

Drawn as a **git commit graph**. Each section is `{ title, lanes, nodes }`; a node item is `{ key, node,
lane (number or 'center'), side, row, parents, covers }` (`chainGraph` builds stages 1–2: lanes fork off
the root and merge into the goal; `stage3Section` / `stage3Lane` build stage 3). Commits sit on a CSS
grid (`.git-grid`, two columns per lane); the lines are one **SVG** behind them (`drawEdges`, redrawn
after layout and on resize): straight down a lane, S-curves for forks, merges and side branches. Merge
lines come from the commit in the other lane that holds the need (`holderOf`, by `covers` ranges).
Lane labels show "feat/" over the branch name (one row on landscape phones). Circles show ✓ owned,
+ buyable, $ saving, × locked, ? hidden, ∞ the endless tiers, or a count (owned summaries). Tapping one
selects it (`selectedKey`); the **panel** (`#skill-detail`, sticky; beside the graph on landscape
phones, with Buy above the text) shows it with a fake commit hash and the **Buy** button (`buyNode`).
The pop-up has no visible title (v3.4): the first graph's top line (`.git-topline`) shows the hint as a
code comment ("// tap a commit to see it") on the left and your money on the right (`drawTreeMoney`
keeps it current while stage 3 runs).

## Stage 3 rules (`economy.js`, "Stage 3" sections)

- **Workdays run in real time:** `DAY_SECONDS` (20 s) each, while **Run** is on. The screen calls
  `Economy.tick(state, seconds)` every 250 ms (at most 1 s at a time, so a background tab never jumps
  ahead; nothing happens while the app is closed).
- **Sub-agents** (`AGENT_TYPES`, Hire menu, `hireAgent`): bug fixers (Intern, Junior, Senior, 10x),
  code cleanup (Linter bot, Refactor agent, "Rewrite it in Rust" agent) and the Agent that hires agents
  (hires Juniors each day). Each extra one of a type you hire yourself costs `HIRE_COST_GROWTH` (×1.15)
  more (`s3.bought`; agents that hiring agents add don't raise the price). You start with
  `STARTER_INTERNS` (2). Each card has **Hire**, **×10**, **×100** and **Max** (`batchQuote` prices a
  batch agent by agent; `hireAgents(state, type, count | 'max')`).
- **Rate limit:** each agent type uses `requests` a day; the team shares `REQUEST_LIMIT` (10) a day,
  multiplied by the Efficiency skills (`limitMult`: ×3, ×4, ×10). Past the limit, `workingShare` gives
  every agent the same cut. Nothing costs money to keep running, so the team can't stall.
- **Fixing:** each bug a sub-agent fixes pays `STAGE3_PAY` ($5). Tech debt slows fixing
  (`DEBT_FIX_PENALTY`: −40% at 100%) and makes new bugs (`DEBT_REGROWTH`: each fix creates
  debt/100 × 0.4 bugs). Bug fixers add debt; cleanup agents remove it. The command center shows
  **Bugs fixed a day** as "fixed / max" (`fixesPerDay` / `maxFixesPerDay`, max = no tech debt); tapping the
  row (`tr.tappable`, `explainDebt`) shows the formula with the current numbers. Stats rows are updated in
  place (`drawStatsRows`) so a tapped row isn't replaced by the 250 ms redraw.
- **Fix a bug by hand:** one bug, `HAND_FIX_SECONDS` (1.5 s) between taps. It pays like a stage 1 bug:
  Easy $80, Medium $140 or Hard $220, by the same weekly chances (`rollDifficulty`). The next one is
  rolled ahead (`s3.handBug`) so the button can say "Fix a Hard bug by hand · +$220". It always works, so
  you're never stuck without money.
- **Skill tree, stage 3 part** (`content.js`: `SKILL_CHAINS` names and jokes, `SKILL_BRANCHES` tuning,
  `buildSkills`): four branches of 24 skills (ids `throughput-1` … `-24`), each needing the one before.
  Each skill multiplies one effect (`skillEffects`: `fixMult`, `debtMult` + `cleanMult`, `managerMult` +
  `managerRank`, `limitMult`); prices grow ×2.3 a skill; Throughput and Scale skills are ×1.3 each.
  Quality's 24th skill sets debt to 0; Efficiency ends at a request limit in the trillions. **Merges:**
  skills 8, 16 and 24 also need skill p/2 of another branch (`MERGE_PLACES`, `mergeNeed`). **Every joke
  matches its skill's effect.**
- **Joke tiers** (endless, after a branch's 24 named skills; `s3.tiers`, `buyTier`): named like commit
  messages, `<prefix> <branch> <level>` (`tierName`, prefixes in `Jokes.TIER_PREFIXES`; Efficiency's
  first is "idk efficiency 1"), with a joke from that branch's `Jokes.TIER_JOKES` list matching its effect.
  Effects (`tierEffect`): Throughput fix ×2, Quality fix ×1.5, Scale hire ×2, Efficiency limit ×10. Price
  $1 trillion ×10 a level. Each needs the tier before it, and 60% of them also need a tier from another
  branch (`tierNeeds`, seeded so the tree is the same every game). A need is a skill id or
  `tier:<branch>:<level>` (`hasNeed`, `needName`). Old saves' Overclock / Exponential org chart levels
  become Throughput / Scale tiers (`migrateStage3`).
- **Negotiate harder** (`ENDLESS_SKILLS`, `buyEndless`): hiring cost ×0.5 a level, price ×4 from $1,000.
  A side branch off Scale skill 4, hidden ("???") until that's owned.
  The free `root` skill is drawn as the stage 2 Sub-agents node.
- **The ending:** the backlog hits 0 → `stageComplete`, an ending pop-up, and an end screen with stats
  and a **Do nothing** button (`doNothing`, +$250 each tap).

## Balance (v3.0)

The owner's v1.1 playtest took 22 minutes for ~290 simulated actions, so about 4.5 seconds per action.

- **Stage 1** (target 5–10 min): ~75–110 actions buying the stage 1 skills, ~75–95 buying none.
- **Stage 2** (target 5–10 min): ~73–92 actions skipping Efficiency, ~92–104 buying it.
- **Stage 3** (the owner chose ~33 min efficient, ~78 average): with joke tiers and merges (v3.3), an
  efficient player ~35 min, an average one ~45 min (Node simulation: efficient checks every second, up to
  5 purchases a second; average checks every ~15 s and buys up to 3 of the top options; both hire with
  Max once they can afford 10, and buy skills that only unlock others when nothing better is in reach).
  Hiring one at a time instead, the average player takes ~116 min.
- The per-skill ×1.3 (Throughput and Scale) and the tier prices ($1 trillion ×10) are the main dials:
  ×1.27 makes efficient play ~52 min; ×1.33 with tiers from $100 billion ×9 makes it ~19.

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
  the AI computer and buying the Sub-agents node ask first.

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
  `economy.js`) in `localStorage` before loading: e.g. `debt = 100` gives an outage on the next answer;
  `Economy.newGameAtStage2()` / `newGameAtStage3()` start later stages. Stage 3 needs real time: wait
  for the workday (20 s) in the test.
- The How to play pop-up has TEMPORARY "Testing: start at stage 2 / 3" buttons (see `TODO.md`).
