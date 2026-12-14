# 28 · Explore branch cuts and complex mappings

Status: ready-for-agent

**Blocked by** [10](10-mapping.md), [23](23-implicit.md)

## What to build

Move a complex point across a declared branch cut and track its image and mapped grid.

## Acceptance criteria

- [x] Test square root and logarithm on both sides of the cut. Distinguish a principal value from continuation and exclude zero where required.
- [x] Split paths at discontinuities. A full winding and a reversed winding must follow the chosen convention.
- [x] Record the source, reproduction steps, evidence and any remaining limits in the [delivery plan](../plan.md).

## Comments

Implemented for bundled review. See [Geometry B evidence, reproduction and remaining limits](../report-b.md).
