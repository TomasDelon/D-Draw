# 20 · Drag a dependent object through a permitted input

Status: ready-for-agent

**Blocked by** [19](19-branches.md)

## What to build

Drag the rim of a sphere section to vary height when the author explicitly permits that inverse relationship.

## Acceptance criteria

- [x] At radius 4 on a sphere of radius 5 preserve the selected positive or negative height branch. Prevent an ambiguous jump at the equator.
- [x] When inversion is ambiguous without a chosen branch, leave the input unchanged and indicate why. Ordinary dependent points remain locked.
- [x] Record the source, reproduction steps, evidence and any remaining limits in the [delivery plan](../plan.md).

## Comments

Implemented for bundled review. See the [verification report and limitations](../report.md).
