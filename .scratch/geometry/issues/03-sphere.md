# 03 · Make sphere sections agree across views

Status: ready-for-agent

**Blocked by** [02](02-language.md)

## What to build

Move an inclined plane through a sphere, inspect the section from below and edit its initial offset.

## Acceptance criteria

- [x] Verify center on plane, r²+d²=R² and area πr² at both bounds and three interior offsets. Scaling all plane coefficients by two leaves the figure unchanged.
- [x] Check tangency, empty intersection, reversed normal and invalid normal. Preserve historical input limits and report unsupported cases explicitly.
- [x] Attach the reproducible evidence, limitations and any decision to the [milestone report](../plan.md).

## Comments

Implemented for bundled review. See the [verification report and limitations](../report.md).
