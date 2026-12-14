# 18 · Compose named objects and expressions

Status: ready-for-agent

**Blocked by** [02](02-language.md)

## What to build

Define a surface once, mark a point on it and reference both from another construction.

## Acceptance criteria

- [x] Change one coefficient and verify all uses update. A rename preserves the output and an unrelated object stays fixed.
- [x] Reject cycles, unknown references and incompatible object types with a short location and repair. Keep single expressions concise.
- [x] Record the source, reproduction steps, evidence and any remaining limits in the [delivery plan](../plan.md).

## Comments

Implemented for bundled review. See the [verification report and limitations](../report.md).
