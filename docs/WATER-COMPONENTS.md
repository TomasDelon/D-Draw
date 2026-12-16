# Water studies · feasibility and decomposition

The four [hand-authored references](../gallery/prototypes/water.mjs) define the target. The water appearance was approved. This pass tests which relationships can be expressed now. It does not replace the four references or certify a complete visual match.

## What to keep outside the compiler

The [water palette](../sdk/examples/assets/water.dd) provides a vertical bulk gradient, an interface stroke and a radial bead gradient. The [level asset](../sdk/examples/assets/level.dd) takes an arbitrary clip region, a fill, an edge color and a horizontal extent with top and bottom ordinates. It draws one clipped rectangle and one clipped line. Any other material can supply the paints. Both are plain D Draw. No parser, runtime or SVG instruction was added.

There are three different uses of a shape.

- For a partially filled vessel, specify the closed **interior** for clipping. Draw the wall separately so its opening has no stroke. Clip both the fill and the interface. An obstacle can subtract an area with a mask. Use the same gradient across the connected region.
- For a closed conduit or two coupled chambers, fill the entire occupied path. Do not invent a free surface. A single level cannot represent pistons at different heights.
- For a detached drop, the outline itself moves and changes shape. Paint it with the bead gradient. A clipping plane on a fixed vessel cannot express detachment.

A specified height is not a volume fraction. In a curved flask, a half-height fill is generally not half the capacity. Geometry alone does not determine the depth of a 2D section, connectivity to a source, trapped air or spill behavior. Require explicit physical assumptions before computing a conserved volume. Never flood every disconnected compartment implicitly.

## Inventory by reference

| Study | Already expressible in scene source | Reusable artwork or material | Missing proof or operation |
| --- | --- | --- | --- |
| Moving cart | Group translation, floor fade, open walls, circles, axle spokes, rolling angle, local MathJax acceleration label, signed arrow and fade, sinusoidal modes | Water, metal and marker paints. Extract a wheel with axle anchor only if reused | Build the 101-point free surface once and use it for the wet region and its edge. Drag the cyclic phase through either direction of travel |
| Drip | Bézier nozzle, grouped highlights, time gates, neck and bulb controls, quadratic descent, clipping, ring ellipses, decaying amplitude via a positive base raised to a power | Bead, metal, nozzle with lip anchor. Keep timing in the source | Switch from attached to detached contours without joining them. Reuse a 161-point wave as air clip, water boundary and stroke. Verify residual liquid and loop seam |
| Press | Stepped cavity, single connected fill, piston heads and rods, mass, contact force, travel ratio, chevrons, local symbols | Parametric piston with center, face and load contact points. Reuse the metal gradient | Two drag targets must control the same time with different gains and opposite signs. Check load contact, return and both endpoint poses |
| Contraction | Smooth wall functions, masks, repeated dots, two sections, arrowheads and labels | Water and end fade. Keep section law and speed comparison in the source | Share both sampled walls with the pipe and streamline geometry. Invert accumulated section area for tracer positions without integrating per particle per frame |

**Geometric details.** Rounded rectangles can use quadratic corners. The SVG shorthand S expands into a cubic using the reflected control point. No dedicated hydraulic, faucet, ripple or glass command is justified. The existing scene label renderer supports vector and index marks. Compare its metrics with the prototype's MathJax output before deciding if a typography change is needed.

## Smallest next extensions, in dependency order

1. **Sampled contours.** Bind a bounded sequence of points once and allow it to participate in an open stroke, a closed path, a reversed segment and a clip. Today's path accepts literal commands. Repetition emits separate objects and cannot splice a variable sequence into a path. The default 256-copy loop is also smaller than a 321-point wall. Do not globally raise that limit. Cache static coordinates and account for emitted bytes and repeated animation frames. Transfer to a shaded function integral and a ribbon between two curves.
2. **Direct time manipulation.** Existing handles update a scalar while the live clock runs. For a periodic position, hold the clock while dragging, invert displacement on the current monotone branch, then resume there without a jump. Preserve reduced motion. The tank travels 88 units about center. Press displacements obey Δright = −Δleft / 4 because circular bore diameters are in ratio 2. Transfer to a wheel crank and a pendulum. Test after zoom, release, reversal and reset.
3. **Monotone table lookup.** Accumulate positive weights once at fixed abscissae, binary-search by cumulative fraction and interpolate the abscissa. Reject an empty total and define behavior for plateaus. The existing statistical quantile handles atoms and uniform density, not this varying profile. Transfer to arc-length traversal and a variable-width vessel with specified constant depth. The duct uses a planar model, so weight by gap, not squared diameter.
4. **Only then reconstruct and compare.** Freeze timing and poses. Match the body, local marks, contact points and occlusion at native and narrow sizes. Inspect drag bounds, the drip just before and after detachment and impact, both press reversals and tracer entry/exit. Check script-free playback independently of interactive playback. Compare generated SVG size, frame cost and portability before adding any study to the collection.

## Reproduction and limits

Run from the repository root with the local SDK dependencies and Chromium installed.

```sh
node sdk/scripts/scene-library.mjs
node sdk/scripts/studio-build.cjs
node sdk/test-scene.cjs
node checks/water-feasibility.cjs
node checks/scene-runtime.cjs
node checks/scene-match.cjs
```

[Feasibility check](../checks/water-feasibility.cjs) separates three kinds of evidence.

- **Prototype measurements.** The cart's integrated cross-sectional area varies by less than 10⁻⁷ square drawing units over 80 phases. The drop reaches y = 324 at phase 0.79. Two tracer displacements give a throat/inlet speed ratio of 2.5. These are checks on the target animation, not evidence that the SDK reproduces it.
- **Partial reconstruction.** The press liquid alone compiles from editable source. Six poses satisfy the stroke ratio and match the entire isolated reference fill pixel for pixel at 640 × 440. These samples do not cover the press hardware.
- **Transfer.** A [curved flask](../sdk/examples/scenes/flask.dd) accepts a direct level drag. A [masked channel](../sdk/examples/scenes/island.dd) keeps the obstacle dry as the level crosses it. Both recover source in static, interactive and animated SVG. The SDK test also substitutes another paint. Studio checks compare all three outputs with the SDK. The separate pixel-match suite remains scoped to fire and salts.

## Reconstruction and transfer results

The inventory above records the initial feasibility pass. The four complete reconstructions now live alongside four transfer drawings in [the editable sources](../sdk/examples/scenes/). Only the named sources in the water build are included. The reference SVGs remain outside the compiler.

| Source | Relationship | Interaction or scope |
| --- | --- | --- |
| tank | Sampled surface with constant integrated area, rolling cart and acceleration | Drag the cart through its prescribed cycle. The sloshing modes are illustrative. |
| drop | Shared surface coordinates for the pool, stroke and air clip | Pinch-off and impact are prescribed, including visual recoil. |
| press | Signed strokes of 107 and −26.75 for circular bores | Drag either piston or the load. The input force shows the compression phase. |
| flow | Inverse cumulative gap table with 640 cells | Steady planar flux with a speed ratio of 2.5. |
| vessels | Same depth and hydrostatic pressure in three connected branches | Drag the common free surface. The vessels are open to equal ambient pressure. |
| jet | Horizontal ideal discharge with range squared equal to four times head times fall height | Drag the surface. Each chosen head is maintained during the flight. The stream is a schematic band. |
| float | Water area stays fixed as a changing load alters draft | Drag the load or block. Quasi-static equilibrium with constant out-of-plane depth. The changing load height represents a change of mass. |
| standing | Two wavelengths across a closed tank with four fixed nodes | Drag the central antinode. The vertical scale is exaggerated. |

Run the following after building the library and Studio. All commands are local.

```sh
node checks/scene-build.cjs --water
node checks/water-gallery.cjs
node checks/scene-match.cjs
node checks/scene-runtime.cjs
(cd sdk && npm test)
```

The build produces `output/water/index.html` plus 24 recoverable SVGs. The vessels have no automatic motion. The HTML embeds the interactive artifacts and the exact source used to compile each. A script-free animated export reproduces clock-driven motion at sampled instants, without drag gestures.

The offline Chromium raster check compares 28 poses of the four originals at 640 × 440 including release, impact and both press reversals. The gallery test covers two widths, source toggles, seven drag/reset cases and motion in seven script-free SVGs. These comparisons do not establish parity at every time or in every browser. The four new studies await visual review.
