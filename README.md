# AI Dev Take Over

**Play it at https://zekeinc.github.io/AIDevTakeOver/** (hosted on GitHub Pages). On a phone, choose
**Add to Home screen** or **Install app** in the browser menu to install it.

A satirical incremental web game. You're a contractor who can't code, paid per bug fixed, working
towards fully automating your job with AI before anyone notices.

**Stage 1, Pre-AI.** Fix bugs with Dev Search: copy the error message, search, and pick one of
three answers. Each answer costs part of your workday and adds tech debt and suspicion. Pay your
expenses, survive surprise performance reviews, take classes, and save up to build a custom AI computer.

**Stage 2, AI (v2.0).** You built your own AI. Ask it about bugs, pay for its power and usage, and
upgrade its speed, efficiency and accuracy until it can run sub-agents.

Stage 3 (AI with sub-agents) is designed in [`GAME_DESIGN.md`](GAME_DESIGN.md).

Plain HTML, CSS and JavaScript: no dependencies, no build step. Works offline and installs to the home
screen. To run it locally:

```
python3 -m http.server
```

then open http://localhost:8000.

The live site updates from the `main` branch (Settings → Pages → Deploy from a branch → `main` / root),
1–2 minutes after each merge.
