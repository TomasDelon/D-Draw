# 21 · Repeat a construction under a transformation

Status: ready-for-agent

**Blocked by** [18](18-objects.md)

## What to build

Create a regular polygon, then use the same bounded repetition to build a family of rotated chords and a finite spiral.

## Acceptance criteria

- [x] Changing the count updates geometry and stable references. Check rotational closure and exclude accidental duplicate endpoints.
- [x] Enforce an expansion budget before rendering nested repetitions. A bad count reports a useful bound.
- [x] Record the source, reproduction steps, evidence and any remaining limits in the [delivery plan](../plan.md).

## Comments

Implemented for bundled review. See the [verification report and limitations](../report.md).
