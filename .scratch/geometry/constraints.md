# Constraint and secant evidence

Delivery evidence for [04](issues/04-constraints.md) and [19](issues/19-branches.md) in the [geometry milestone plan](plan.md#work-order). The fixtures are inline and use the public SDK and standalone SVG controls. The arc start is an optional absolute angle in the declared interval. A swing is a signed displacement from that start. A secant branch follows the direction from the first line point to the second, so it needs no previous frame.

## Reproduction

Run from the repository root.

```sh
source ../.ddraw-import/env.sh
source ../.ddraw-import/browser-libs/env.sh
export PLAYWRIGHT_BROWSERS_PATH=$PWD/../.ddraw-import/pw
node sdk/test-constraints.cjs
node sdk/test-constraints-browser.cjs
node sdk/test-dynamic.cjs
node sdk/test-geometry-v2.cjs
node sdk/test-space.cjs
node sdk/test-motion.cjs
node sdk/test-revision.cjs
node sdk/test-spatial-browser.cjs
node sdk/test-lock-browser.cjs
```

All nine commands passed locally with Node 24.24.0 and Chromium 149.0.7827.0. Firefox and WebKit were outside this run.

## 04 · Attached geometry

- The first red run rejected the fifth arc argument. The passing sample starts two controls on the same 150°–270° arc at 240° and 180°. At half phase their signed swings reach exactly 150° and 270° within 1e-8. Both return to their independently specified starts. Out-of-domain starts and swing extrema fail validation.
- Chromium drags a segment control off its sloping segment and checks that its resulting position stays on the segment. An attempted drag of the midpoint leaves the geometry unchanged. The second control stays at its own start and the midpoint follows the moved control. Pointer and keyboard reach opposite segment endpoints, and Escape restores the original state. A separate semicircle test starts at 90°, moves along the arc by arrow key, then clamps off-arc drags to both endpoints.
- The spatial fixture uses `slide(H,-2,2)` with a horizontal plane, `P=(1,2,3)`, `F=foot(P,H)` and `M=mid(P,F)`. Pointer motion changes the signed offset h. The foot remains (1,2,h) and the midpoint has height (3+h)/2 within 1e-8. Home restores the initial observations. Paused script-free playback agrees with sampled SVG label positions within .01 SVG units at phases 0, .25, .5 and 1. Revising the initial plane from z=1 to z=0 yields foot (1,2,0) and midpoint (1,2,1.5). The revised artifact recovers exactly. A cross product using the moving foot is rejected with a diagnostic identifying the unsupported operation.

## 19 · Directed branches

- The second red run reported both roots as visible at tangency. The passing mathematical fixture reports visible, tangent, disjoint, tangent, visible as the horizontal secant traverses and retraces a radius-3 circle. At tangency both names return (0,3) within 1e-8. Swapping the two line points swaps the positions selected by the signs. Point definitions, quantities and traces using a conditional root fail with a source-line diagnostic.
- Chromium drags through contact to a disjoint line and reverses the same gesture. The roots and both radial segments disappear and return. The returned branch coordinates agree with their starting branches within .04 drawing units, which allows for pointer pixel rounding. A fresh document opened at slider fraction .75 reports tangent for both names, one shared point, and two distinct label positions. Script-free playback makes the two labels visible, hidden, then visible at 0, 3 and 6 seconds.
- The convention orders roots along the current directed line. A collapsed line has no direction and reports degenerate. Near contact the existing scale-relative tolerance merges the two roots. Conditional points can drive artwork. General dependent point graphs and readouts over missing roots remain unsupported. The updated conditional runtime changes embedded program bytes for interactive conditional constructions. The revision suite and freshly produced revisions passed, while exact recovery of artifacts compiled with the previous conditional program was outside this verification.

[Authoring reference](../../sdk/skills/math-diagrams/references/constraints.md) · [SDK tests](../../sdk/test-constraints.cjs) · [Chromium tests](../../sdk/test-constraints-browser.cjs)
