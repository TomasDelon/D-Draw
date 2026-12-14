# 05 · Follow torus and helicoid sections in linked views

Status: ready-for-agent

**Blocked by** [03](03-sphere.md)

## What to build

Use one height to move a plane and its planar section. Edit the height once to update both views.

## Acceptance criteria

- [x] For a ring torus compare both radii with R ± √(r²−h²), one circle at tangency and no stale circle outside. Test both signs.
- [x] For a bounded helicoid verify the segment direction from height and pitch and clip it to its domain. Orbit one view without changing the other.
- [x] Attach the reproducible evidence, limitations and any decision to the [milestone report](../plan.md).

## Comments

Implemented for bundled review. See the [verification report and limitations](../report.md).
