# 04 · Keep derived geometry attached under drag

Status: ready-for-agent

**Blocked by** [03](03-sphere.md)

## What to build

Move a point constrained to a path and change a plane driving a perpendicular foot and midpoint.

## Acceptance criteria

- [x] Test independent starting positions, endpoints and attempted off-path drags with pointer and keyboard. A dependent point cannot move freely.
- [x] Verify the foot and midpoint under drag, sampling and playback. Unsupported dependencies produce an actionable error. Check reset and revision.
- [x] Attach the reproducible evidence, limitations and any decision to the [milestone report](../plan.md).

## Comments

Implemented for bundled review. See the [verification report and limitations](../report.md).
