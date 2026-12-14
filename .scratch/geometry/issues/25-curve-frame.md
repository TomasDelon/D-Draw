# 25 · Follow local geometry along a space curve

Status: ready-for-agent

**Blocked by** [06](06-visibility.md), [18](18-objects.md)

## What to build

Move a point along a helix and show its tangent, normal, binormal and osculating circle on demand.

## Acceptance criteria

- [x] Check unit lengths, mutual orthogonality and analytic curvature. Verify the circle touches at the selected point.
- [x] Use a curve with a stationary point or zero curvature. Omit undefined vectors with a diagnostic and avoid spurious flips on regular intervals.
- [x] Record the source, reproduction steps, evidence and any remaining limits in the [delivery plan](../plan.md).

## Comments

Implemented for bundled review. See [Geometry B evidence, reproduction and remaining limits](../report-b.md).
