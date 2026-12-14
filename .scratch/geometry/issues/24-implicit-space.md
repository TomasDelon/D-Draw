# 24 · Cut a bounded implicit surface

Status: ready-for-agent

**Blocked by** [05](05-linked.md), [23](23-implicit.md)

## What to build

Explore a bounded level surface and its plane section without manually parameterizing the intersection.

## Acceptance criteria

- [x] Compare sphere and torus fixtures with analytic sections, then cut a new non-quadric surface. Check both panes against the same equation.
- [x] Measure refinement drift, timing and SVG size. Report ambiguous cells or budget exhaustion and keep the last verified state.
- [x] Record the source, reproduction steps, evidence and any remaining limits in the [delivery plan](../plan.md).

## Comments

Implemented for bundled review. See [Geometry B evidence, reproduction and remaining limits](../report-b.md).
