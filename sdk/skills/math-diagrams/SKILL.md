---
name: math-diagrams
description: Create, edit and verify D Draw scientific illustrations, static and interactive SVG, script-free SVG animation and GIF.
---

# D Draw

Use Node 20+ from the SDK directory. Keep source. Write to unused names.

```sh
node generate-cli.cjs studies --find altitude
node generate-cli.cjs studies altitude
node generate-cli.cjs draw 'tangent(sin,0);move(P,2)' a.svg animated
node generate-cli.cjs source a.svg
node generate-cli.cjs edit a.svg b.svg replace 'move(P,2)' 'move(P,1)'
```

- Start with a short [drawing](references/drawings.md), [spatial figure](references/space.md) or [3D section](references/sections.md). Reuse a study by key. Inspect the math with `sample`. Request only source for edits. Keep the matching JSON beside each SVG.
- Use [compact JSON](references/compact.md), registered IDs from `capabilities --brief` or [composition](references/revisions.md) when needed. The [guide](GUIDE.md) covers custom work.
- In an MCP-only client, call `get_study` with a topic in `query`, then with a key. Pass its text to `draw_study`. Use format `values` for a numerical check and `static`, `interactive` or `animated` for a source-bearing SVG.
- When a trajectory or coupled motion is a constraint, append `lock()` after the tracks. Test drags across the path.
- Keep grids, numbers, values and equations opt-in. Preserve manual edits. Check geometry, warnings, interaction and fallback. Report skipped checks. Never execute an imported SVG to recover its source.
