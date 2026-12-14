# 12 · Verify offline SVG and GIF against samples

Status: ready-for-agent

**Blocked by** [08](08-labels.md), [09](09-analysis.md), [11](11-motion.md)

## What to build

Export the same changing figure as still, directly interactive, script-free animated SVG and GIF.

## Acceptance criteria

- [ ] Test animated SVG as a document and embedded image offline. Compare decoded GIF and SVG geometry at the first frame, extrema, near tangency, between keys and across the loop.
- [ ] Verify inert fallback, no network requests, no animation scripts and no external UI. Record browser and encoder versions, frame counts, sizes and unsupported combinations.
- [ ] Attach the reproducible evidence, limitations and any decision to the [milestone report](../plan.md).

## Comments
