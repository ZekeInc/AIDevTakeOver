# AI Dev Take Over

A satirical incremental web game. You're a contractor who can't code, paid per bug fixed, working
towards fully automating your job with AI before anyone notices.

**v1.0: stage 1, Pre-AI.** Fix bugs with Dev Search: copy the error message, search, and pick one of
three answers. Each answer costs part of your workday and adds tech debt and suspicion. Pay your
expenses, survive surprise performance reviews, and save up to build a custom AI computer.

Stages 2 (AI) and 3 (AI with sub-agents) are designed in [`GAME_DESIGN.md`](GAME_DESIGN.md).

Plain HTML, CSS and JavaScript: no dependencies, no build step. Works offline and installs to the home
screen. To run it locally:

```
python3 -m http.server
```

then open http://localhost:8000.

To play on GitHub Pages: Settings → Pages → Deploy from a branch → `main` / root. It will be at
https://zekeinc.github.io/AIDevTakeOver/.
