---
name: math-diagrams
description: Create, edit or verify scientific SVGs, interactive geometry, animations and GIFs with D Draw.
---

Start from the equation or constraint. From the SDK with Node 20+, run `node generate-cli.cjs help` to choose a topic. Run `node generate-cli.cjs help <topic>` for runnable syntax and its reference. Use fresh output filenames.

For MCP or authoring routes outside the drawing CLI, see [Additional authoring routes](references/routes.md).

Choose static, interactive or animated. For GIF use `node generate-cli.cjs gif source.dd out.gif`. Keep source and JSON. Recover imported files without executing them. Preserve manual changes.

Use equal scale and sparse symbols. Add numbers and grids on request. Check the math, labels, narrow view and motion limits. Report omissions. For errors run `node generate-cli.cjs review source.dd`.
