---
name: math-diagrams
description: Create, edit or verify scientific SVGs, interactive geometry, animations and GIFs with D Draw.
---

Start from the equation or constraint. Read only the matching guide.

- [2D geometry](references/drawings.md), [constraints](references/constraints.md), [3D objects](references/space.md)
- [Surfaces and tubes](references/equations.md), [plane sections](references/linked-sections.md)
- [Functions](references/analysis.md), [regions](references/lab-level.md), [maps](references/lab-map.md), [physics](references/lab-physics.md)
- [Editing](references/intent.md), [proofs](references/proof.md), [MCP and other routes](references/routes.md)

From the SDK with Node 20+, use fresh filenames.

```sh
node generate-cli.cjs draw 'cut(sphere(5),3).linked' a.svg interactive
node generate-cli.cjs source a.svg
node generate-cli.cjs edit a.svg b.svg replace 'sphere(5)' 'sphere(6)'
```

Choose static, interactive or animated. For GIF use `node generate-cli.cjs gif source.dd out.gif`. Keep source and JSON. Recover imported files without executing them. Preserve manual changes.

Use equal scale and sparse symbols. Add numbers and grids on request. Check the math, labels, narrow view and motion limits. Report omissions. For errors run `node generate-cli.cjs review source.dd`.
