# AI Dev Take Over

**Play it at https://zekeinc.github.io/AIDevTakeOver/** (hosted on GitHub Pages). On a phone, choose
**Add to Home screen** or **Install app** in the browser menu to install it.

A satirical incremental web game. You're a contractor who can't code, paid per bug fixed, working
towards fully automating your job with AI before anyone notices.

**Stage 1, Pre-AI.** Fix bugs with Dev Search: copy the error message, search, and pick one of
three answers. Each answer costs part of your workday and adds tech debt. Take classes, and save up to build a custom AI computer. You can't lose; playing badly just takes longer.

**Stage 2, AI (v2.0).** You built your own AI. Ask it about bugs (a few asks a day; then it's back to Dev Search), and
upgrade its speed, efficiency and accuracy until it can run sub-agents.

**Stage 3, AI with sub-agents (v3.0).** Hire sub-agents, buy skills, and let the workdays run on their own
until the whole backlog is gone: all 9,223,372,036,854,775,807 bugs.

Everything is bought in one skill tree that grows with each stage. The full design is in
[`GAME_DESIGN.md`](GAME_DESIGN.md).

Plain HTML, CSS and JavaScript: no dependencies, no build step. Works offline and installs to the home
screen. To run it locally:

```
python3 -m http.server
```

then open http://localhost:8000.

The live site updates from the `main` branch (Settings → Pages → Deploy from a branch → `main` / root),
1–2 minutes after each merge.
