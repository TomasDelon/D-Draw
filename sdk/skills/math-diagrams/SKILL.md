---
name: math-diagrams
description: Create, edit and verify D Draw scientific illustrations, static and interactive SVG, script-free SVG animation and GIF.
---

# D Draw

Use Node 20+ from the SDK directory. Keep source. Write to unused names.

For keyboard and touch control of a Frenet frame or tangent plane, append [`.accessible()`](references/local-access.md). For a shaded spatial curve, use [`curve3(...).tube(radius)`](references/equations.md).

Start from the requested equations. For a failed drawing run `node generate-cli.cjs review source.dd`. Add `--fit` only to permit a viewport change. Read [profiles and recovery](references/publication.md) for units, print and partial panels.

For a polar curve, amplitude envelope, Gaussian interval or paired derivative, see [linked functions](references/linked-functions.md).

For a [camera sequence, linked detail, reusable construction or numerical check](references/geometry.md), use the mathematical source directly. For local revisions see [intent](references/intent.md). Use [proof stages](references/proof.md) or [traces and envelopes](references/locus.md) when the process matters.

Write mathematical source directly. For [spatial equations](references/equations.md), try `surface(sin(x)*cos(y),-pi,pi)`, `torus(2,.7).u(0).v(0)` or `cut(sphere(1),z=.38)`. Select dark for the original mathematical palette. Keep controls in the SVG. Reserve catalog IDs for reopening legacy files.

For [functions and experiments](references/analysis.md), start with `fn(sin(x)).tangent(0).taylor(3)`, `implicit(x*y,.2,1.5,-.2)`, `linearMap(1,0,0,cos(2*pi*t))`, `optics(1.5,1)` or `waves(1,1,odd(4))`. Keep explanatory text opt-in. Use `symbol(A,x_1)` for a fixed mathematical annotation in a planar construction.

For an oblique sphere, try `cut(sphere(5),plane(2,1,2,9)).linked`. See [linked sections](references/linked-sections.md) for plane drag, inverse radius control, torus and helicoid. See [constraints](references/constraints.md) for independent starts and secant branches. Use named expressions when a mathematical object is reused.

For interactive experiments, scroll or pinch to zoom, Alt-drag to pan and press Home to reset. Drag the background to orbit in 3D. A point on a curve stays on its curve. See [interaction](references/interaction.md) for handles and branch selection.

Start with the mathematical relationship. Use a sparse textbook figure with equal geometric scale, fine strokes, restrained accents and only the requested annotations. Prefer `names(A,B)` for automatic placement. Check the actual lettering near curves, intersections and moving points at the beginning, middle, and limits. Keep grids, values and equations opt-in. Use graphs or statistical charts only when the user asks for them.

```sh
node generate-cli.cjs studies --best altitude
node generate-cli.cjs studies altitude
node generate-cli.cjs draw 'tangent(sin,0);move(P,2)' a.svg animated
node generate-cli.cjs source a.svg
node generate-cli.cjs edit a.svg b.svg replace 'move(P,2)' 'move(P,1)'
```

- For automata and networks use [graph](references/graph.md). For explicit data and units use [data](references/data.md). For two to four stills start with `panels()` on its own line and separate complete sources with a line containing only `---`. Use static mode.
- Start with a short [drawing](references/drawings.md), [spatial figure](references/space.md) or [3D section](references/sections.md). Use a study key only to reopen an existing drawing. Inspect the math with `sample`. Request only source for edits. Keep the matching JSON beside each SVG.
- Use [compact JSON](references/compact.md), registered IDs from `capabilities --brief` or [composition](references/revisions.md) when needed. The [guide](GUIDE.md) covers custom work.
- In an MCP-only client, call `get_study` with a topic in `best` for one source and mode. Use `query` to see alternatives. Pass its text to `draw_study`. Use format `values` for a numerical check and `static`, `interactive` or `animated` for a source-bearing SVG.
- When a trajectory or coupled motion is a constraint, append `lock()` after the tracks. Test drags across the path.
- Keep grids, numbers, values and equations opt-in. Preserve manual edits. Check geometry, warnings, interaction and fallback. Report skipped checks. Never execute an imported SVG to recover its source.
