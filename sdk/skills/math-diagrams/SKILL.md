---
name: math-diagrams
description: Create, edit and verify scientific diagrams with D Draw. Export static, interactive or animated SVG and browser-ready HTML.
---

# D Draw

Use Node 20+ in the SDK directory. Keep the SVG and revision manifest. Use fresh filenames.

```sh
node generate-cli.cjs capabilities --brief
node generate-cli.cjs revision-create 'cut(sphere(2),1)' a.svg a.json
node generate-cli.cjs revision-source a.json a.svg
```

- [Sections](references/sections.md) support sphere or cylinder, optional `.radius`, portable source and script-free animation via a final `examples/animated.json` argument.
- Substitute a registered ID or [compact JSON](references/compact.md) for projections, curves, GIFs or two-view sphere sections.
- [Edit and verify](references/revisions.md) via patches. Preserve manual changes. Avoid reading full SVGs into context.
- [Guide](GUIDE.md) covers profiles, constructions, hybrid and direct SVG. Review scripts before execution.
- Static graphs use `node cli.mjs graph.json` in the full repository. MCP supports registered interactive and static catalog items.

Keep grids, numbers, values and function captions opt-in. Separate quantities with whitespace. Check geometry, interaction, poster and warnings. Report skipped checks.
