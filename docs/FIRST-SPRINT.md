# First sprint · one draggable tangent

**Decision to make at the end** · Can a single small mathematical recipe be edited by a learner, reused in a second host and exported without rewriting its geometry?

Use the existing `Tangent({ a, labels: 'auto' })` function. The point is P = (a, a²), the line is y = 2ax − a² and the catalog range is −1.75 to 1.75 in steps of 0.05. Keep the approved default static drawing untouched. For interactive motion, use stable line clipping across a = 1 so the original special-case crop cannot cause a jump.

| Order | Work | Deliverable and test |
| --- | --- | --- |
| 01 | Record the current result | Save representative renders at −1.75, −1, 0, 1 and 1.75 in both themes. Preserve the original default hash. Measure first render separately from a warm update |
| 02 | Centralize the tangent calculation | Both the displayed formula and the point use the same values. Verify that P lies on the plotted function and tangent for 101 sample values. Include zero and negative slopes |
| 03 | Invert the existing axes projection | Add a tested inverse to the same projection used for drawing. Round-trip world points through SVG pixels with nonuniform scale, CSS resize and cropped panels |
| 04 | Give each figure its own lifecycle | Mount, update, inspect, snapshot, restore, reset and destroy. Place two instances on the same page. Update one and confirm that the other is unchanged |
| 05 | Attach a point handle | Map a drag to a using the horizontal coordinate. Recompute the vertical coordinate exactly. Support keyboard steps, focus, touch, snapping and cancellation. Keep the hit area out of the SVG export |
| 06 | Use the gallery as the first host | Synchronize the existing slider and the handle in both directions. Test scroll, resize, cancellation, undo and reset. A multi-move drag is a single undo action |
| 07 | Embed in a simple card fixture | Mount the same component outside the gallery with no global IDs or app dependencies. Save and reopen the learner’s position. Show the static image when JavaScript is disabled |
| 08 | Reuse the state for motion | Sample a = 1.5 cos(2πt). At quarter-period intervals the slope is 3, 0, −3, 0. Export a poster SVG, 2× PNG and four-second 20 fps GIF using the current encoder. Decode it and check the four landmarks |
| 09 | Stress the abstraction | Add triangle apex and vector projection handles. Verify linked geometry and near-degenerate cases. Extract only the logic shared by at least two fixtures |
| 10 | Review, document and tag | Keep original snapshots green. Compare first-draft code and authoring effort on a new curve. Record visual and mathematical review separately before tagging 0.5 |

## First pull request

Limit the first pull request to steps 01–05 and one browser fixture. Likely changes are the projection and tangent code in `components/planar.mjs`, one small browser module, and focused Node and browser tests. Keep the viewer out of the Node import path. Use real pointer events at 390 and 1280 px. A test must move the point and verify the resulting slope, the changed formula and the rendered contact point.

## Stop conditions

If moving a point requires duplicating a formula in the player, revise the component boundary. If animated exports need a second mathematical implementation, return to the time sampler. If another host needs the full gallery to show a card, make the player independent before adding more controls.
