# Subject backlog · 24 work packages

All entries below are proposals. Each row gives three concrete teaching briefs, one reusable capability and a mathematical check. This is a backlog of 72 briefs. It includes extensions to existing figures. Count an existing example once and credit reuse separately. The first target is four worked pilots.

## How to add a subject

1. Write the learning question, the variable the learner can change and the conclusion the figure must make visible. Identify an edge case with a known answer.
2. Search the catalog and component reference. Classify the work as an existing example, a parameter change, a new composition or a missing primitive. Prefer a small recipe. Record which subject areas share the same underlying capability.
3. Separate mathematical inputs and derived values from drawing choices. Document domain, units, coordinate orientation, reference direction and approximations. Label schematic views and distinguish numerical samples from exact results.
4. Build a reference still in both themes. Add the most useful drag or parameter, then an animation if time or ordered steps carry meaning. For a static object, a reveal or a contrasting example may be clearer. Each package should demonstrate at least one manipulation and one meaningful sequence across its three briefs.
5. Test minimum, default, maximum and degenerate inputs. Check a mathematical invariant using the same values used for rendering. Verify labels, clipping, camera, units, color-independent cues and a compact card. For media, inspect decoded keyframes.
6. Write one concise JS example, searchable synonyms, a meaningful alt description, an optional teaching prompt and a fallback image. Ask another author to adapt it to a different input without opening the implementation. Record any missing signature or friction.
7. Track each brief as proposed, built, mathematically checked, visually reviewed and released. Promotion requires a runnable example, a test and a reference image. A list of names alone contributes zero to released coverage.

## Wave 1 · Four pilots

Build the first brief in each row. Use a single parameter, an origin and scale convention, a discrete step and a time axis across the four. The second and third briefs check whether the capability generalizes.

| ID and area | Three briefs, first one prioritized | Reusable capability | Required check |
| --- | --- | --- | --- |
| M1 · Calculus | **Draggable tangent** · secant approaching a tangent · signed integral with variable bounds | Point constrained to a graph, guides and interval shading | For x² at a, the slope is 2a. Split samples at poles |
| P1 · Mechanics | **Forces on an inclined plane** · mass on a spring · coupled masses on a pulley | Local axes, labeled arrows, angle and component projection | Weight components have magnitudes mg sin θ and mg cos θ along and normal to the incline. Check 0° and 90° |
| C1 · Automata | **Read a word through a DFA** · epsilon closure in an NFA · product automaton | Stable node IDs, active transitions, input cursor and history | One consumed symbol per ordinary transition. Compare accepted words with an independent predicate |
| E1 · Circuits | **RC charging curve and circuit** · discharge through a resistor · ideal voltage divider | Schematic connections linked to a time plot and cursor | For a step from zero, at t = RC the voltage is (1 − 1/e) times its final value. Verify units |

**Why these first.** The tangent and the force diagram share handles and projection. The automaton supplies a discrete event clock. The RC diagram links two representations of the same state. The sphere section in the core roadmap tests the camera independently.

## Wave 2 · Paths, vectors and connectivity

| ID and area | Three teaching briefs | Reusable capability | Required check |
| --- | --- | --- | --- |
| M2 · Linear algebra | Change of basis · projection onto a line · eigenvectors of a planar map | Transform a common grid, show related vectors and link panels | The projection residual is perpendicular to the target. Deal explicitly with a zero direction |
| P2 · Waves and optics | Snell’s law · two-source interference · thin-lens ray construction | Rays, angle marks, path-length difference and wavefronts | Enforce Snell’s law in a common angle convention. Handle total internal reflection |
| C2 · Graph algorithms | BFS queue · depth-first search tree · Dijkstra distance updates | Stable graph layout with synchronized queue or table | Each BFS level gives the unweighted distance. Dijkstra examples use nonnegative weights |
| E2 · Signals | Sampling a sinusoid · aliasing · finite discrete convolution | Linked traces, stems, moving kernel and time cursor | Confirm sample locations and compare a short convolution with direct sums |

## Wave 3 · Fields and surfaces

| ID and area | Three teaching briefs | Reusable capability | Required check |
| --- | --- | --- | --- |
| M3 · Multivariable analysis | Level sets and gradient · directional derivative · tangent plane to a surface | Scalar field, isolines, vector field and 3D tangent patch | At regular points the gradient is normal to the level curve. Handle a zero gradient separately |
| P3 · Electricity and magnetism | Two-charge field · equipotentials · magnetic field around a straight current | Field arrows, streamline integration, contour sampling and exclusion zones | Superpose fields before scaling arrows. Omit singular points. Test symmetry |
| C3 · Computer graphics | Bézier construction · orthographic versus perspective view · occlusion of a moving mesh | Control polygons, projected landmarks and depth ordering | Verify curve endpoints, projection of reference points and near-plane clipping |
| E3 · Structures | Simply supported beam · shear and bending diagrams · planar truss forces | Supports, dimensions, loads and linked signed plots | Check static force and moment balance. Show the sign convention and unit scale |

## Wave 4 · Data and discrete steps

| ID and area | Three teaching briefs | Reusable capability | Required check |
| --- | --- | --- | --- |
| M4 · Probability and statistics | Conditional probability tree · continuous density with movable interval · central limit simulation | Weighted branches, probability shading, bins and seeded samples | Probability mass sums to one. A fixed seed reproduces the sample. Distinguish density height from probability |
| P4 · Thermodynamics | Ideal gas isotherms · pressure-volume cycle · heat exchange between two bodies | Parametric paths with direction arrows, signed region and shared state labels | Isotherms satisfy PV = constant for a fixed amount of ideal gas. Clarify the sign of work |
| C4 · Data structures | Stack and queue · heap insertion · AVL rotation | Arrays, trees, stable identity, moved elements and before/after snapshots | Preserve element identity and in-order traversal for a rotation. Verify the final balance |
| E4 · Digital logic | Predicate truth table · combinational circuit · clocked register | Gate symbols, orthogonal routing, buses and timing traces | Enumerate the truth table. Sample inputs at the declared clock edge |

## Wave 5 · Dynamics and feedback

| ID and area | Three teaching briefs | Reusable capability | Required check |
| --- | --- | --- | --- |
| M5 · Differential equations and numerics | Phase portrait · Euler convergence · Newton iteration | Direction field, solution trace and ordered approximations | Mark equilibria accurately. Compare errors against a known solution and handle a zero derivative |
| P5 · Oscillations and fluids | Damped oscillator · standing wave · ideal incompressible flow in a changing pipe | Linked motion, phase space, amplitude envelope and field paths | Check conserved or decaying energy under the stated model and continuity of steady flow |
| C5 · Algorithms and optimization | Insertion sort · shortest edit path · gradient descent on a quadratic | Event log, table cell updates and trajectory over contours | Verify sorted permutation, recurrence values and loss evolution for a stated step size |
| E5 · Control systems | Feedback block diagram · second-order step response · pole motion | Directed blocks, summing junctions and linked complex/time planes | For the chosen stable unity-DC-gain example, verify the final value and damping regime |

## Wave 6 · Abstract objects and spatial reasoning

| ID and area | Three teaching briefs | Reusable capability | Required check |
| --- | --- | --- | --- |
| M6 · Geometry, algebra and topology | Complex multiplication · group action on a polygon · torus cycles and cuts | Rotation, symmetry actions, periodic parameter paths and surface markings | Angles add and moduli multiply. Cycle endpoints coincide for closed paths |
| P6 · Modern physics | Relativity light cone · wave packet · particle in a one-dimensional box | Space-time axes, animated superposition and probability density | Light rays have unit slope with ct and x on equal axes. Normalize the probability density |
| C6 · Systems and networks | Pipeline hazard · packet queue · message sequence between processes | Lifelines, resource lanes, dependency arrows and discrete timestamps | Causal order is preserved. Queue size equals arrivals minus departures and drops |
| E6 · Kinematics and design | Two-link arm · four-bar linkage · dimensioned orthographic views | Rigid links, constraints, joint handles and aligned views | Link lengths stay fixed. Indicate unreachable positions. Views agree on dimensions |

## Reuse decisions

| Shared behavior | First consumers | Implementation rule |
| --- | --- | --- |
| Constrained point and projection | M1, P1, M2, E6 | Reuse the same mapping between data and screen coordinates |
| Trace and time cursor | E1, E2, M5, P5 | Let a single sample determine every linked view |
| Ordered events | C1, C2, C4, C5, C6, E4 | Store discrete changes. Interpolate their visual emphasis only |
| Nodes, ports and connectors | C1, E1, E4, E5 | Share routing and label placement. Keep automaton and circuit semantics independent |
| Mesh and field sampling | M3, P3, C3, M6 | Share projection and sampling budgets. Make singularities and clipping explicit |
| Measurement and annotations | Every wave | Lay out after projection, check collisions and provide manual overrides |

After each wave, review one new prompt per discipline, publish the pass and failure cases, and reprioritize. If two briefs use identical geometry with different numbers, keep a single parameterized recipe. If a subject requires a numerical solver, begin with a validated function or imported samples and record the assumption. Add a dependency only after a measured need.
