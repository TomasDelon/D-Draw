# Orbit figure gesture audit

Run from the D Draw repository root.

```sh
source ../.ddraw-import/env.sh
source ../.ddraw-import/browser-libs/env.sh
export PLAYWRIGHT_BROWSERS_PATH="$PWD/../.ddraw-import/pw"
node checks/gesture-audit.cjs
```

The check reads all 32 `.dd` files under `output/orbit/figures` and compiles each with the checkout SDK for 365 × 183 light and 720 × 360 dark. It opens the resulting SVG documents in offline Chromium, sends real pointer and keyboard input, and checks rendered geometry and read-only diagram observations. Every case verifies anchored wheel zoom, Alt-drag pan without a model change, gesture release, and Home restoring the camera and model. The same source is compiled separately for each configuration. The check fails on case failures, browser exceptions, or HTTP(S) requests.

## Result

All 64 figure/view combinations passed on the working SDK in Chromium 149.0.7827.0 and Node 24.24.0. The final run reported no case failures, page errors, or HTTP(S) requests. A rejected edit counted as a pass only when the comparison confirmed that the relevant geometry or model value stayed fixed.

## Editability in the interactive SVG

| Sources | Editable inputs exercised | Linked and constrained behavior exercised |
| --- | --- | --- |
| `cycle-level-annulus` | Inner radius | Hole and fill follow radius. Radius clamps to zero and the fixed outer radius. |
| `cycle-level-between` | Left integration bound | The right bound stays fixed while fill updates. The handles meet at zero area when dragged past one another. The right bound is also a handle in the renderer. |
| `cycle-level-cassini`, `cycle-level-circle`, `cycle-level-saddle` | Level sampled by pointer position | Contours redraw and the sampled coordinates clamp at the domain edge. Expressions stay fixed. |
| `cycle-level-lens` | Separation | Disk overlap vanishes when disjoint. Negative separation clamps to coincident disks and restores full overlap. |
| `cycle-level-{quartic,sphere,torus}-cut` | Plane height from the projected plane and right panel, plus orbit | Height changes both contours. Shift-orbit reprojects the left pane while preserving the flat section. Requested height clamps at the bounding cube. The section solver can retain a previous verified contour on unresolved requests. |
| `cycle-local-helix`, `cycle-local-stationary` | Sample point on the fixed curve, plus orbit | Point selection uses the projected curve. The local construction redraws with the point. |
| `cycle-local-{rank-loss,saddle,wave}` | Surface sample in projection and domain, direction in the directional stage, plus orbit | Domain edits move the projected point and clamp at the boundary. Direction drag preserves the sample point. A drag in the derived panel away from controls leaves the figure unchanged. |
| `cycle-maplab-{collapse,shear,stretch}` | Domain point, image point through the inverse, and a matrix column tip | Forward and inverse drags update the linked pair. A column edit moves the image. Collapsing to rank one rejects image inversion. Background drags leave the map unchanged. |
| `cycle-maplab-log`, `cycle-maplab-root` | Domain point | The image follows the domain input and rejects a direct drag. Branch choices are authored in the source. |
| `cycle-maplab-square` | Domain point, alternate preimage, and image through the authored branch | Direct and inverse edits update the corresponding points. Background drag leaves the map unchanged. |
| `oblique-sphere` | Section plane and signed inverse rim, plus orbit | Plane drag updates both views. Orbit preserves the flat view and height. Inverse drag reaches the equator and reuses the established positive branch when dragged inward. |
| `ring-section` | Section plane and keyboard height, plus orbit | Height updates the linked pane and clamps at 0.88. The flat rings have no height inverse. |
| `physicslab-beats`, `physicslab-odd-harmonics` | Phasor tip and waveform time | Either changes phase in both views. A drag confined to the coefficient display leaves the construction unchanged. |
| `physicslab-critical-angle`, `physicslab-reversed-media` | Incidence via incident beam | Reflection follows incidence. The critical-angle sample loses its transmitted ray while the reversed-media sample retains transmission. A drag off the incident beam leaves the rays unchanged. |
| `physicslab-pendulum`, `physicslab-damped-pendulum` | Bob angle | Rod length stays fixed, and the phase portrait recomputes. A drag confined to the phase portrait leaves the simulation unchanged. |
| `physicslab-oscillator`, `physicslab-saddle-flow` | Flow seed and trajectory tracer | The tracer scrubs along the existing trajectory without moving the seed. Off-tracer dragging selects a seed with domain clamping. |
| `punctured-curve`, `sine-jet` | Sample abscissa | The tangent follows the sample, with a Taylor curve in sine-jet. Moving the punctured-curve sample out of its visible range suppresses the local construction. Near the puncture, the original hole persists. |

Some gestures have broad hit areas. The level sampler, region and function plots use pointer coordinates beyond their visible handles. The right pane of a level-3 cut can change height. An off-tracer flow drag reseeds the trajectory. The pendulum portrait check covers a drag that stays within the portrait. The rendered portrait rescales after a bob edit, so the audit checks its path rather than expecting its time-zero marker to move.

The audit samples desktop mouse and keyboard interaction, including a narrow viewport. It does not cover touch, additional browsers, all branch crossings or singularities, or exact pointer placement at the puncture. Coverage is for temporary edits in fresh interactive SVG documents.
