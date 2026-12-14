# 27 · Transform a basis, shapes and area together

Status: ready-for-agent

**Blocked by** [07](07-profile.md), [18](18-objects.md)

## What to build

Apply one parameterized linear map to vectors, the unit circle, a lattice and an oriented area patch.

## Acceptance criteria

- [x] Check image coordinates, determinant area scaling, orientation reversal and collapse at rank loss.
- [x] Compare shear and anisotropic scaling. Show real eigenlines only when mathematically meaningful, with repeated eigenvalues handled explicitly.
- [x] Record the source, reproduction steps, evidence and any remaining limits in the [delivery plan](../plan.md).

## Comments

The throwaway prototype on branch `prototype/geometry-b-collapse` tests whether dragging an image can still select a unique input at rank loss. Keep the last domain point and permit direct input changes at collapse. Resume inverse drag only when full rank returns.

Implemented for bundled review. See [Geometry B evidence, reproduction and remaining limits](../report-b.md).
