---
name: math-diagrams
description: Use D Draw to create, edit, verify and deliver scientific diagrams as interactive, animated or static SVGs and browser-ready HTML.
---

# D Draw

Prefer the local CLI for editable work. From the repository use `cd sdk`, or use the package directory containing `generate-cli.cjs` (Node 20+). Choose a registered ID or a supported JSON specification. Keep design settings separate. Omit grids, numbers, numerical readouts and function captions unless the brief needs them. Use whitespace between independent quantities.

```sh
node generate-cli.cjs capabilities --brief
node generate-cli.cjs revision-create vector a.svg a.json
node generate-cli.cjs revision-verify a.json a.svg
```

Replace `vector` with the requested recipe or spec. Use fresh filenames. Deliver the SVG and its editable manifest. For changes, [patch the manifest](references/revisions.md) with `revision-edit` and verify the new pair. Avoid reading large SVGs into context.

For a [sphere or cylinder cut](references/sections.md) use `'cut(sphere(2),1)'` as the revision input. Append `.radius` for a radius. Add `examples/animated.json` for script-free animation or `examples/still.json` for print. Read compact input with `revision-source a.json a.svg`.

Prefer [compact JSON](references/compact.md) for projections, sphere sections, tangents, secants and curve GIFs. For full [curves](references/curve-studies.md), [constructions](references/constructions.md) or [projection](references/projection.json), read only the relevant reference. Consult the [guide](GUIDE.md) for HTML, profiles, components, hybrid, diagnostics and visual checks. Unsupported intent requires [direct authoring](references/direct-authoring.md) or clarification. Review scripts before execution.

For static layered graphs in a full checkout, use `node cli.mjs graph.json` from the repository root. See `docs/SCIENTIFIC-CONNECTIVITY.md` there. Keep the JSON for edits.

With MCP alone, use `render_interactive` for one registered standalone SVG or `render_diagram` for a static catalog item. Their IDs differ.

Check mathematical invariants and warnings. Test interaction and the static poster in an available compatible viewer. Report skipped checks. Manifest verification alone proves integrity, not visual or mathematical correctness.
