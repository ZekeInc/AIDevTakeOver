# To do

- **Remove the temporary "Testing: start at stage 2 / 3" buttons** before release (`#start-stage2` and
  `#start-stage3` in `index.html`, their handlers in `game-app.js`, `.test-tool` in `style.css`,
  `newGameAtStage2` / `newGameAtStage3` in `economy.js`).

- Playtest stage 1 and tune the numbers (`economy.js` and `content.js`) so it lands in 10–15 minutes.
- More jokes in `jokes.js`.
- Playtest all three stages: 5–10 min, 5–10 min, ~45 min efficient (60–75 total on average).
- Offline progress for stage 3 (designed, not built).
- Decide the open questions at the end of `GAME_DESIGN.md` (the AI's name, the final title).

- **Hire several at once (proposed):** late in stage 3, Negotiate harder makes agents cost $1, so hiring
  one tap at a time is slow. A "Hire 10" / "Hire max" button would help (the balance simulation assumes up
  to 5 purchases a second).
