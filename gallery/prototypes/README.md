# Illustration queue

Work on one reference at a time. The first candle is approved. The salt variation is included in reconstruction testing. The examples below are proposed starting points.

1. Fire — candle flame, incoming oxygen and rising combustion products.
2. Water — surface wave and motion of a fluid parcel.
3. Fields — local vector and integral curve through a selected point.
4. Differential equations — slope field and initial condition.
5. Fluid mechanics — continuity through a constriction, then vortices.
6. Quantum mechanics — probability density in a well, then tunnelling.
7. Gravity — gravitational acceleration and orbit.
8. Relativity — light cone, simultaneity and proper time.
9. Field theory — a propagating scalar disturbance and local field values.
10. Membranes — vibrating modes and nodal lines.
11. Topology in a stated ambient space — open, closed, neither, and both.
12. Closure under addition — two members, their sum and a counterexample.
13. Compactness — finite subcover of an interval, then a failing example.
14. Convexity — two points and the entire connecting segment.
15. Variance — deviations from the mean and squared contributions.
16. Covariance — paired deviations and signs of their products.
17. RSS and TSS — compare residuals to deviations from the mean on the same observations.
18. Computing — revisit each algorithm. Show operands, the actual comparison, its result and the action it causes. Add a short local key only for unfamiliar notation.
19. Networks — routing, queues, congestion, packet loss and retransmission. Evaluate reusable imported and original SVG icons for hosts, switches and routers where shapes clarify roles.

## Acceptance process

1. Author one isolated SVG with code outside D Draw. Keep the prototype out of the published collection.
2. Iterate on this reference until Tomás explicitly approves the exact version. Freeze the source, opening pose and representative interaction states.
3. Decompose the approved visual into geometry, styles, variables, constraints and motion. Record missing operations. Add only general capabilities to D Draw.
4. Rebuild in the language and compare rendered output with the approved reference at the same sizes and poses, including interaction boundaries. Investigate every difference.
5. Exercise each new capability in two unrelated constructions and check revision recovery. Advance only after matching the reference and passing transfer checks.

## 01 · Fire

Approved by Tomás. Frozen source and outputs are in `01-approved.sha256`. The editable reconstruction is [fire.dd](../../sdk/examples/scenes/fire.dd). The airflow and contours are qualitative. Horizontal dragging changes the inclination. The curves show oxygen supply and major products of complete hydrocarbon combustion. They do not measure concentrations, temperature or flow speed. No D Draw compiler code runs here. Run `node fire.mjs` to refresh the standalone SVG and HTML using the vendored MathJax for the chemical symbols.

## 01b · Flame colors

Requested variation with an editable [salts.dd](../../sdk/examples/scenes/salts.dd) reconstruction. Run `node salts.mjs` to generate the interactive SVG and its HTML wrapper from the approved artwork. Each 5.8-second interval represents a separate idealized sample. The colors follow the [Ohio State flame test demonstration](https://u.osu.edu/cbcdemolab/files/2019/12/Flame-Tests.pdf). The candle, timing, brightness and saturation are illustrative. Real candle luminosity can mask emission colors. The study is a visualization, not an experimental protocol.

## Reproduction

From the repository root, run the following with the local SDK dependencies and Chromium installed.

```sh
node sdk/scripts/scene-library.mjs
node sdk/scripts/studio-build.cjs
node sdk/test-scene.cjs
node checks/scene-match.cjs
node checks/scene-runtime.cjs
node checks/scene-build.cjs
```

The match check compares 36 browser rasters at 640 × 470 on the same dark ground. It drives the original at neutral and both drag bounds, then samples the corresponding compiled geometry at four combustion and eight salt times. The expected differing pixel count is zero. This excludes the final 180 ms of each loop where the compiled flame cross-fades its periodic motion. The runtime check covers Studio and SDK parity, recovery, navigation, direct drag and nine sampled playback poses including particle visibility. It does not certify every intermediate frame or browser.

The build writes six portable SVGs and a two-card viewer to `output/scenes`. The two independent transfer probes [relay](../../sdk/examples/scenes/relay.dd) and [focus](../../sdk/examples/scenes/focus.dd) are compiler tests outside the collection. See [scene authoring](../../sdk/skills/math-diagrams/references/scenes.md).

## 02 · Water prototypes

Run `node water.mjs` to regenerate the four independent SVGs and `02-water.html`. These studies await visual review. The compiler does not generate them.

1. Horizontal drag moves the cart through its prescribed cycle. The acceleration follows the cart position with opposite sign. The sloshing modes have zero spatial mean and illustrative phase lag.
2. Growth, pinch-off, accelerating free fall and damped ripples are illustrative. The pool level is fixed.
3. Drag either piston. Circular bores have a diameter ratio of two. The large piston travels one quarter of the small piston stroke in the opposite direction. The motion is prescribed and the applied force arrow indicates the compression stroke only.
4. A planar contraction of constant depth carries a steady flux. Tracers advance uniformly in cumulative cross-sectional area integrated along the pipe. The velocity arrows have a length ratio of 2.5. This model omits viscous boundary layers.

### Water material and geometry

Tomás approved the water appearance. The revised drop and the simplified vessels remain prototypes. Omit decorative glass reflection strokes. A container wall, piston face or free surface has geometric meaning. A highlight parallel to a wall can look like another boundary.

For the compiler pass, define the liquid interior once as a closed region, which may have curved edges, holes or time-dependent boundaries. Keep the water palette and depth falloff in a reusable material asset. Combine the region with a level or moving surface and clip the fill and interface to the region. Use a shared depth coordinate across connected parts. Full conduits have no free surface. A drop uses its own evolving outline. The material itself should never infer the motion.

Try the existing scene gradient and clipping operations first. Check transfer with a partially filled curved flask and a channel around an obstacle. A specified fill level is distinct from a prescribed volume. For volume conservation, verify the occupied area in constant-depth sections or supply the actual cross-section law.

[Water feasibility and implementation order](../../docs/WATER-COMPONENTS.md) records the reusable materials, transfer checks and outstanding behavior. The four reference drawings remain independent SVG prototypes.

## 03 · Vector field

Run `node field.mjs` to regenerate the independent SVG and HTML reference. Awaiting visual review. The saddle field is F(x,y) = (x,−y). The selected trajectory is (a exp(t), b exp(−t)) in mathematical coordinates. It preserves xy and stays on one branch. The axes contain four half-ray trajectories and the origin is a stationary solution. Background arrows emphasize direction. The selected vector uses a constant length scale. The 3-unit screen tolerance lets a pointer land on either axis.

Tomás approved the field prototype before the next four studies. Keep the approved source as the visual reference.

## 04 · Four mathematical studies

Run `node quartet.mjs` to recreate four standalone SVGs and `04-math.html`. These studies are pending review. Diagram geometry and behavior are independent of D Draw. MathJax supplies label outlines. Drag the spatial views to orbit, shift-drag to pan, use the wheel to zoom and double-click to fit. Click an animated study to pause or resume. Focusable points respond to arrow keys.

1. Lorenz attractor. RK4 with step 0.005, parameters 10, 28 and 8/3, and initial states (1,1,1) and (1.001,1,1). The faint trail belongs to the first solution. Colored moving tails fade out and restart after 50 simulated time units. The trajectories are numerical approximations.
2. Circular mirror. Drag S. The reflected direction follows specular reflection at M. The gold envelope uses the derivative of the reflected ray family and includes only the portion before a second reflection. At the center the caustic degenerates to a point.
3. Poincaré disk. Drag A, B or C. Geodesics are circular arcs orthogonal to the boundary or diameters. Local Euclidean tangent angles equal hyperbolic angles. Angle marks are drawn at a finite radius. The background is a finite subdivision of ideal triangles.
4. Fixed circular membrane. The height is proportional to J₂(j₂₂ r) sin(2θ) cos(ωt) for unit radius. The two nodal diameters, interior ring at j₂₁/j₂₂ and fixed rim are drawn in gold. The vertical scale is exaggerated. Facets are sorted by mean depth, so grazing views can exhibit small ordering artifacts.

## 05 · Automata

Run `node automata.mjs` here to regenerate the eight standalone SVGs and `05-automata.html`. Run `node checks/automata-review.cjs` at the repository root to verify their 54 discrete poses and one static abstraction, source toggles, narrow layout and playback smoke test. These are review prototypes outside the compiler. See the [TikZ automata library](https://tikz.dev/library-automata) for initial arrows, accepting rings and split states with output.

In the first seven studies, click to pause or resume. Left and right step through configurations. Home restores the start. Clicking an input symbol seeks to a configuration immediately after reading it. Repeated clicks cycle through matching configurations. The underlined symbol is the most recently consumed one. Silent transitions preserve that position. The traces demonstrate specific words, with no arbitrary input evaluator.

1. Even parity of the number of ones. The double ring marks acceptance, independently of the current state tint.
2. Silent branching to two loops. The initial epsilon closure includes the starting state. Both branches survive the prefix of a's. The last c selects the lower branch.
3. Moore output counts ones modulo three, including the initial output before any symbols.
4. Balanced parentheses. Labels give input, popped string and pushed string. The top of the stack is above the bottom marker. Final-state acceptance requires exhausting the input.
5. Equal positive runs of a and b. The counter starts at zero and cannot decrement below zero.
6. Response time. Event a resets the clock. Event b after three units is accepted, after five it is rejected. The highlighted interval includes both ends. Playback slows at events.
7. Two explicit automata retain their own initial and accepting states. A wavy arrow labeled w represents a path from q₁ to p₀ in the combined construction. Its intermediate states are omitted. The playback shows one traversal, with the whole word treated as one visual step.
8. An opaque automaton. Only the initial and accepting sets are visible. The final region has a double contour. The example assumes disjoint sets.
