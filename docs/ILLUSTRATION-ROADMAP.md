# D Draw illustration roadmap

This proposed backlog follows the [compiler and visual audit](COMPILER-AUDIT.md) of c200d1c. It is separate from the historical 150 tasks. 125 acceptance checks are recorded in [the delivery report](DELIVERY-250.md). The other 125 entries remain open. Some involve extending or proving a capability that already works in narrower cases.

**Goal.** An author specifies meaningful objects and relationships, the reader sees the science, and another AI can revise a single fact without redrawing the rest. An unfamiliar illustration should usually require a new source file. Add compiler behavior when a reusable mathematical operation, constraint, representation or interaction is genuinely missing.

**Limits.** No finite list covers every possible illustration or proves a language optimal. Support arbitrary paths, regions, text, glyphs, meshes, images supplied by the author and compositions as the general fallback. Identify which objects are illustrative, computed, approximate, unverified or imported. Never convert a picture into a claim of simulation or proof.

**Order.** P0 protects meaning and establishes the shared language. P1 delivers reusable capabilities across disciplines. P2 expands specialist coverage after the first real examples work. Take one demonstration through all the relevant sections at a time. Avoid building every infrastructure item before drawing anything.

**First four demonstrations**

1. A moving loaded truss with linked reaction vectors and a plot. Exercise tasks 001–030, 041–050 and the statics tasks as needed. Check the three numerical targets in the audit.
2. A divider with parallel branches, a draggable resistance and a linked voltage graph. Preserve topology when routing changes. Check the 9 mA and 6 V examples.
3. A finite automaton with an input word, a trace and a transition table. Switching between views must preserve the state identity and input index.
4. An editable heterocycle with a skeletal view, explicit hydrogen view and connectivity graph. Verify atom mapping, charge and bond order across views.

**Completion rule.** Each row states a deliverable and an observable check. For rendering work, require an original, a changed parameter and a failure or limit case. Check relevant modes, inspect at actual output size, recover the source and verify the edit. Record unsupported modes explicitly. For scientific features, use an independent known result. For aesthetics, record reviewer observations. Passing a unit test or compiling an SVG alone cannot close a row.

## Work index

60 P0, 150 P1, 40 P2. The identifiers group related tasks and do not dictate implementation order.

| IDs | Priority | Area |
|---|---|---|
| 001–010 | P0 | Trust and baseline |
| 011–020 | P0 | Shared objects and compiler |
| 021–030 | P0 | Mathematical visual identity |
| 031–040 | P0 | Layout and annotation |
| 041–050 | P0 | Interaction, motion and editing |
| 051–060 | P0 | Scientific and visual verification |
| 061–070 | P1 | General illustration vocabulary |
| 071–080 | P1 | Spatial geometry and rendering |
| 081–090 | P1 | Geometry, trigonometry and linear algebra |
| 091–100 | P1 | Analysis, calculus and complex variables |
| 101–110 | P1 | Differential equations, numerics and optimization |
| 111–120 | P1 | Probability, statistics and data |
| 121–130 | P1 | Graphs, combinatorics and algorithms |
| 131–140 | P1 | Automata, formal languages and computation |
| 141–150 | P2 | Algebra, number theory, logic and foundations |
| 151–160 | P2 | Topology, manifolds and advanced mathematics |
| 161–170 | P1 | Classical mechanics and fluids |
| 171–180 | P1 | Electromagnetism, optics, waves and thermodynamics |
| 181–190 | P2 | Modern physics and astronomy |
| 191–200 | P1 | Chemistry and materials |
| 201–210 | P1 | Electrical engineering, signals and control |
| 211–220 | P1 | Mechanical, civil and process engineering |
| 221–230 | P2 | Interdisciplinary extensions and scientific explanation |
| 231–240 | P1 | AI authoring, pedagogy and diagnostics |
| 241–250 | P1 | Packaging, accessibility and maintenance |

## 001 · Trust and baseline (P0)

- [x] **DD-001** Reproduce the two-terminal circuit collision. Separate source and resistor routes while retaining 9 mA.
- [x] **DD-002** Correct circular graph fitting. Give 64 state circles clearance or a useful density diagnostic.
- [x] **DD-003** Separate chemical symbols from placeholders. Reject Xx as an element and allow an explicit generic site.
- [x] **DD-004** Expose solver validity. A singular bridge clears stale forces and explains the failure.
- [x] **DD-005** Classify every animation. A bond highlight never claims elapsed chemical time.
- [x] **DD-006** Separate physical scale from page layout. A distant branch preserves local geometry or offers an inset.
- [x] **DD-007** Harden the default test command. A deliberate network regression fails the standard contributor check.
- [x] **DD-008** Inventory compiler exceptions. Identify all fixed examples and the operations needed to express each.
- [x] **DD-009** Freeze visual references. Record original and regenerated SVGs with source, theme and intended size.
- [ ] **DD-010** Inventory supported output paths. Verify requirements in an offline environment for each advertised format.

## 011 · Shared objects and compiler (P0)

- [x] **DD-011** Share named points across families. A force originates at a truss joint without repeated coordinates.
- [x] **DD-012** Expose scalar results as inputs. A voltage probe feeds a plot without copying a number.
- [x] **DD-013** Share directed vectors. A reaction and a geometric arrow use the same endpoint.
- [ ] **DD-014** Preserve source identity. Reordering declarations keeps surviving selectable objects identifiable.
- [ ] **DD-015** Track dependencies. Moving an apex updates incident bars and reactions once.
- [x] **DD-016** Separate physical objects from projected marks. Rerouting a wire leaves electrical nodes unchanged.
- [ ] **DD-017** Represent validity explicitly. Empty, tangent, multiple and uncertain solutions remain distinguishable.
- [x] **DD-018** Check dimensions. Reject adding a length and a duration while accepting cm plus m.
- [ ] **DD-019** Centralize family selection. Adding a plot cannot silently switch the surrounding parser.
- [x] **DD-020** Retain old readers. Rebuild pinned legacy sources byte for byte or offer a named migration.

## 021 · Mathematical visual identity (P0)

- [ ] **DD-021** Define roles for ink, construction, focus and context. Seven reference figures communicate the same hierarchy.
- [ ] **DD-022** Normalize strokes by intended display size. Fine guides survive 365 px placement and print.
- [ ] **DD-023** Unify mathematical typography. Match italic variables, upright units and upright chemical symbols.
- [ ] **DD-024** Align scripts, fractions and operators. Check baseline consistency for x^2, H2O and a charged ion.
- [ ] **DD-025** Standardize arrowheads. Preserve a visible shaft on short, dense and foreshortened vectors.
- [ ] **DD-026** Make marker meanings unambiguous. Active, selected, accepting and draggable states stay distinct.
- [ ] **DD-027** Restore quiet defaults. No unsolicited legends, long labels, values, controls or decoration.
- [ ] **DD-028** Select material by purpose. Compare a solid exterior with a transparent section of the same object.
- [ ] **DD-029** Provide reusable profile overrides. One change updates labels and arrows in three families.
- [ ] **DD-030** Approve a blind visual baseline. Record preferences and defects at mobile, document and presentation sizes.

## 031 · Layout and annotation (P0)

- [ ] **DD-031** Measure actual glyph bounds. Catch overlaps missed by estimated widths in both themes.
- [ ] **DD-032** Anchor labels to geometry. A symbol stays closest to its intended point, curve or edge.
- [ ] **DD-033** Avoid covering critical marks. Labels leave arrow tips, bond multiplicity and intersections legible.
- [ ] **DD-034** Smooth moving labels. Measure offset speed through a full orbit and a crossing.
- [ ] **DD-035** Resolve impossible label layouts. Defer optional labels or return diagnostics instead of clipping.
- [x] **DD-036** Route multiple connections. Reciprocal, parallel and self edges have distinct paths.
- [x] **DD-037** Distinguish crossings from junctions. Moving a wire across another cannot create a connection.
- [ ] **DD-038** Fit diagrams responsively. Preserve aspect ratio and minimum readable glyph size without stretching.
- [x] **DD-039** Provide local layout hints. Pin one label or bend and leave other decisions automatic.
- [x] **DD-040** Support magnified detail views. An inset follows a selected region without duplicating its model.

## 041 · Interaction, motion and editing (P0)

- [ ] **DD-041** Declare independent controls. Derived points stay fixed unless an inverse rule exists.
- [x] **DD-042** Support multiple bounded drivers. Change angle and length independently without breaking dependencies.
- [ ] **DD-043** Explain permitted motion visually. Hover reveals handles subtly and dragging isolates one active handle.
- [ ] **DD-044** Use meaningful drag domains. Reach every valid extremum and reject forbidden positions.
- [ ] **DD-045** Unify camera gestures. Check bounded zoom, pan and background double-click fit in every interactive family.
- [ ] **DD-046** Preserve full detail while dragging. No tessellation or resolution change on press, movement or release.
- [ ] **DD-047** Share one timeline. Compare direct samples, scrubbing and playback at the same declared times.
- [ ] **DD-048** Choose an honest loop. Use a continuous cycle, reversible return or explicit hold for nonclosing motion.
- [x] **DD-049** Expose structured inspection. All eight network studies list objects, dependencies and editable properties.
- [x] **DD-050** Make revisions local and reversible. Change one resistance, detect conflicts and recover the exact parent.

## 051 · Scientific and visual verification (P0)

- [ ] **DD-051** Check the displayed result against the solver. Verify rendered arrow direction, endpoints and units.
- [x] **DD-052** Check topology from drawing geometry. Detect the superposed battery and resistor automatically.
- [ ] **DD-053** Test physical invariants. Check balance, conservation and dimensional consistency across sampled states.
- [ ] **DD-054** Test discontinuities. Never bridge known poles, cuts, missing samples or excluded boundaries.
- [x] **DD-055** Check occlusion independently. Pixel-test crossings from front, back and grazing directions.
- [ ] **DD-056** Check animation seams. Detect a one-frame jump, hidden tail or detached label.
- [ ] **DD-057** Test keyboard and touch. Reach, move and reset each supported control after zoom.
- [ ] **DD-058** Compare output modes. Validate static SVG, live SVG, script-free SVG and decoded GIF where supported.
- [ ] **DD-059** Measure practical cost. Record cold compile, edit, drag p95, memory and compressed bytes per family.
- [ ] **DD-060** Run an independent authoring trial. Terra Low and Luna Low solve unseen originals and edits with separate scoring.

## 061 · General illustration vocabulary (P1)

- [x] **DD-061** Compose open and closed paths. Join lines, arcs and Bézier segments with tangent continuity.
- [x] **DD-062** Support compound regions. A hole remains empty after reflection and clipping.
- [ ] **DD-063** Add local coordinate frames. Rotate a group without rotating upright symbols.
- [x] **DD-064** Provide safe reusable symbols. Instances share geometry and retain independent parameters.
- [ ] **DD-065** Support repetition over named sets. Generate a lattice with a declared expansion limit.
- [ ] **DD-066** Resolve constraints across groups. Shared boundaries remain coincident during edits.
- [ ] **DD-067** Offer masks and clipping. Cut a hatch at a moving boundary without visible spill.
- [ ] **DD-068** Expose dimensions and leaders. Witness lines follow a revised length or angle.
- [ ] **DD-069** Compose aligned panels. One scalar controls a trajectory, a plot and a numerical marker.
- [ ] **DD-070** Provide a bounded custom illustration fallback. Import safe local vectors as clearly identified artwork.

## 071 · Spatial geometry and rendering (P1)

- [ ] **DD-071** Unify camera coordinates. A model point and a mesh vertex coincide through a full rotation.
- [ ] **DD-072** Support orthographic and perspective views. Check parallel lines and near-plane clipping of traces.
- [ ] **DD-073** Choose mesh density by projected error. Smooth a tight spiral without changing detail during drag.
- [ ] **DD-074** Resolve intersecting surfaces. Compare opaque and translucent layers under viewpoint reversal.
- [ ] **DD-075** Classify hidden paths and points. Split at silhouettes with continuous dash phase.
- [ ] **DD-076** Compute geometric cuts. Distinguish caps, empty slices, tangencies and multiple components.
- [ ] **DD-077** Handle topology changes. Reconnect contours at a saddle without drawing a false bridge.
- [ ] **DD-078** Improve tubes and sweeps. Closed curves retain continuous frames and crossing order.
- [ ] **DD-079** Support exploded and sectional views. Preserve axes and alignment through separation.
- [ ] **DD-080** Benchmark a heavier renderer only if necessary. Compare an identical scene, quality and offline fallback before adoption.

## 081 · Geometry, trigonometry and linear algebra (P1)

- [x] **DD-081** Generalize Euclidean constructions. Preserve perpendicularity and equal lengths under obtuse configurations.
- [x] **DD-082** Support conic definitions. Recover the focus-directrix ratio at sampled points.
- [x] **DD-083** Add inversion and projective constructions. Map a circle through the pole to a line with an explicit excluded point.
- [x] **DD-084** Link polar, Cartesian and parametric views. A shared angle drives the unit circle and sine trace.
- [ ] **DD-085** Generalize loci and envelopes. Show distinct branches at a cusp or tangent limit.
- [x] **DD-086** Expose basis and coordinate changes. Reconstruct the same vector in two oblique bases.
- [x] **DD-087** Visualize linear maps and rank loss. A circle can collapse to a segment with inverse motion disabled.
- [x] **DD-088** Link eigenvectors and eigenspaces. Handle repeated and complex eigenvalues without invented real axes.
- [x] **DD-089** Show decompositions. Recompose an SVD and bound the reconstruction residual.
- [x] **DD-090** Represent higher-dimensional projections. Slice a tesseract and distinguish projected crossings from adjacency.

## 091 · Analysis, calculus and complex variables (P1)

- [x] **DD-091** Compose piecewise definitions. Show open and closed endpoints without connecting jumps.
- [x] **DD-092** Teach limits and continuity. Link epsilon and delta bands to a valid local interval.
- [x] **DD-093** Generate derivatives and local approximations. Recenter a Taylor polynomial and check value and slope.
- [x] **DD-094** Show integration and signed area. Split at roots and undefined intervals and retain orientation.
- [x] **DD-095** Visualize convergence. Compare partial sums with a pointwise or uniform error measure.
- [x] **DD-096** Link multivariable derivatives. Match gradient, tangent plane and directional section.
- [x] **DD-097** Support line and surface integrals. Reversing orientation changes the signed contribution.
- [x] **DD-098** Map complex curves and grids. Preserve poles and principal branch cuts.
- [x] **DD-099** Represent analytic continuation. A winding of square root exchanges sheets correctly.
- [x] **DD-100** Draw residues and contours. Compare opposite contour orientations around a simple pole.

## 101 · Differential equations, numerics and optimization (P1)

- [x] **DD-101** Link direction fields and solutions. A dragged seed changes only its own trajectory.
- [x] **DD-102** Add equilibrium and stability marks. Verify classifications for a saddle, center and sink.
- [x] **DD-103** Show bifurcation diagrams. Separate attracting branches from transient samples.
- [x] **DD-104** Display numerical integration error. Compare step sizes with an analytic oscillator.
- [x] **DD-105** Support boundary-value studies. Check endpoint conditions and spatial convergence.
- [x] **DD-106** Visualize PDE evolution. Flag unstable discretization and show prescribed boundary conditions.
- [x] **DD-107** Show root-finding iterations. Handle zero derivative, divergence and bracket loss.
- [x] **DD-108** Expose interpolation and approximation. Compare spline and polynomial residuals at control sites.
- [x] **DD-109** Illustrate constrained optimization. Match feasible sets, active constraints and optima.
- [x] **DD-110** Visualize iterative solvers. A change of conditioning changes convergence while preserving the solution.

## 111 · Probability, statistics and data (P1)

- [x] **DD-111** Represent finite sample spaces. Counts and probability masses sum correctly.
- [x] **DD-112** Show conditional probability. Recompute normalized branches after changing a prior.
- [x] **DD-113** Link density, cumulative probability and quantiles. Shaded mass agrees with the CDF difference.
- [x] **DD-114** Represent discrete and mixed laws. Mark jumps and atoms separately from density.
- [x] **DD-115** Explain sampling distributions. Reproduce repeated samples with a fixed seed.
- [x] **DD-116** Visualize uncertainty. Distinguish confidence, prediction and credible intervals explicitly.
- [x] **DD-117** Support regression diagnostics. Match fitted values and residuals under a moved observation.
- [x] **DD-118** Represent multivariate distributions. Align covariance axes with a scatter cloud.
- [x] **DD-119** Animate Markov processes. Preserve total probability and flag nonstochastic rows.
- [x] **DD-120** Show stochastic paths. Reproduce increments, stopping conditions and ensembles independently.

## 121 · Graphs, combinatorics and algorithms (P1)

- [x] **DD-121** Decouple graph topology and layout. Redraw the same graph as a tree, layer diagram or circle when applicable.
- [x] **DD-122** Expose stable vertex and edge identities. A selected parallel edge survives a label edit.
- [x] **DD-123** Support automatic layout with constraints. Preserve fixed vertices while reducing crossings elsewhere.
- [x] **DD-124** Add traversal traces. Compare BFS and DFS discovery order on the same cyclic graph.
- [x] **DD-125** Show weighted path algorithms. Validate zero weights, ties, disconnected nodes and negative-edge diagnostics.
- [x] **DD-126** Represent spanning trees and cuts. Check edge count and total weight against a known optimum.
- [x] **DD-127** Visualize network flow. Verify capacity, conservation and the final cut.
- [x] **DD-128** Support bipartite matching. Highlight a valid augmenting path and update the matching.
- [x] **DD-129** Draw hypergraphs, posets and lattices. Remove transitive Hasse edges without changing reachability.
- [x] **DD-130** Show combinatorial generation. Count permutations, partitions and symmetry classes without duplicate objects.

## 131 · Automata, formal languages and computation (P1)

- [x] **DD-131** Expose the input cursor. Match consumed prefix, active state and highlighted transition at every step.
- [x] **DD-132** Validate deterministic machines. Check duplicate symbols, missing edges and declared alphabet.
- [x] **DD-133** Represent nondeterminism. Highlight every reachable state after a symbol.
- [x] **DD-134** Support epsilon closure. Resolve silent cycles without infinite playback.
- [x] **DD-135** Illustrate determinization. Relate each subset state to the original graph.
- [x] **DD-136** Show minimization. Check language equivalence on bounded words and distinguishable pairs.
- [x] **DD-137** Connect regular expressions to machines. Compare matching examples with accepted words.
- [x] **DD-138** Visualize grammars and parsing. Link derivations, parse trees and token spans including ambiguity.
- [x] **DD-139** Model stack and tape machines. Show push, pop, head position and bounded nontermination.
- [x] **DD-140** Link transition tables and diagrams. Editing one transition updates both forms and the execution trace.

## 141 · Algebra, number theory, logic and foundations (P2)

- [x] **DD-141** Illustrate divisibility and factorization. A prime factor tree multiplies back to its input.
- [x] **DD-142** Represent modular arithmetic. Align congruence classes with a residue wheel.
- [x] **DD-143** Visualize groups and actions. Verify identity, inverse, orbit and stabilizer counts for a finite action.
- [x] **DD-144** Show rings and finite fields. Distinguish units and zero divisors with checked operation tables.
- [x] **DD-145** Draw algebraic curves. Preserve singularities and real branches through parameter edits.
- [x] **DD-146** Support category diagrams. Check composable arrows and distinguish asserted from verified commutativity.
- [x] **DD-147** Represent sets and relations. Verify membership in set differences and overlapping regions.
- [x] **DD-148** Illustrate propositional and predicate logic. Link a formula to evaluated rows under explicit interpretations.
- [x] **DD-149** Show proof structure. Bind premises, rule labels and conclusions without embedding named theorems.
- [x] **DD-150** Represent recursion and computability. Bound expansion and distinguish truncation from termination.

## 151 · Topology, manifolds and advanced mathematics (P2)

- [ ] **DD-151** Represent identifications and quotient spaces. Edge arrows match the gluing map of a torus or Möbius band.
- [x] **DD-152** Support triangulated complexes. Compute Euler characteristic with shared edge identities.
- [ ] **DD-153** Draw knots and links. Preserve overcrossings under changes of projection.
- [ ] **DD-154** Show homology representatives. Check cycle boundaries and distinguish a filled hole.
- [ ] **DD-155** Link surface charts and tangent spaces. Verify chart transitions on an overlap.
- [ ] **DD-156** Represent curvature and geodesics. Compare a great circle with a mesh approximation and report error.
- [ ] **DD-157** Show parallel transport. Verify holonomy around a spherical triangle.
- [ ] **DD-158** Represent non-Euclidean models. Preserve geodesic orthogonality at a disk boundary.
- [ ] **DD-159** Illustrate functional analysis. Link basis truncation and norm error in a function space.
- [ ] **DD-160** Visualize measure and fractal constructions. Show refinement depth and finite approximations explicitly.

## 161 · Classical mechanics and fluids (P1)

- [ ] **DD-161** Separate body geometry from applied forces. Isolate one body and preserve all external force anchors.
- [ ] **DD-162** Resolve force components. The projected components reconstruct the original vector.
- [ ] **DD-163** Generalize force couples and moments. Opposite forces can yield zero resultant and nonzero torque.
- [x] **DD-164** Draw kinematics. Match velocity and acceleration to trajectory derivatives.
- [ ] **DD-165** Link rigid-body rotation to motion. A rolling contact has zero instantaneous ground velocity.
- [ ] **DD-166** Support springs, damping and coupled modes. Verify limiting cases and phase relationships.
- [ ] **DD-167** Illustrate collisions. Compare momentum and kinetic energy before and after impact.
- [ ] **DD-168** Visualize gravitation and orbits. Check equal swept areas for a two-body example.
- [ ] **DD-169** Draw fluid control volumes. Balance inlet, outlet and accumulation flux.
- [ ] **DD-170** Distinguish streamlines, pathlines and streaklines. Show their divergence in an unsteady field.

## 171 · Electromagnetism, optics, waves and thermodynamics (P1)

- [ ] **DD-171** Compose charge and field sources. Equal opposite sources give the expected symmetry.
- [ ] **DD-172** Show potential and equipotentials. Sample field orthogonality where the gradient is nonzero.
- [x] **DD-173** Represent magnetic fields. Reverse current and verify the direction of circulation.
- [x] **DD-174** Link flux and induction. Confirm polarity change when the flux derivative reverses.
- [ ] **DD-175** Support multi-interface ray optics. Check refraction, critical incidence and total reflection.
- [ ] **DD-176** Draw lenses and image construction. Preserve virtual rays and handle an image at infinity.
- [ ] **DD-177** Illustrate interference and diffraction. Fringe spacing follows wavelength and aperture.
- [x] **DD-178** Represent polarization and wave superposition. Check linear and circular limiting cases.
- [x] **DD-179** Link thermodynamic state diagrams. Match signed cycle area to work under the declared convention.
- [x] **DD-180** Represent heat transfer and transport. Verify boundary flux and energy balance in a simple slab.

## 181 · Modern physics and astronomy (P2)

- [x] **DD-181** Generate spacetime diagrams. Preserve light cones under a change of inertial frame.
- [ ] **DD-182** Show relativistic simultaneity. Label events consistently across frames.
- [ ] **DD-183** Visualize wavefunctions and densities. Distinguish complex phase from normalized probability.
- [ ] **DD-184** Represent quantum states and operators. Check Bloch vector length and orthogonal states.
- [ ] **DD-185** Illustrate spectra and transitions. Match energy differences to displayed frequencies.
- [ ] **DD-186** Draw orbitals and nodal surfaces. Preserve sign and nodes at a declared isovalue.
- [ ] **DD-187** Represent periodic solids and bands. Link real and reciprocal lattice directions.
- [x] **DD-188** Visualize statistical ensembles. Normalize populations and expose limiting behavior.
- [ ] **DD-189** Link celestial projections. Maintain coordinate transformations across sky and orbital views.
- [ ] **DD-190** Draw light curves and transits. Align ingress, egress and projected overlap.

## 191 · Chemistry and materials (P1)

- [x] **DD-191** Validate atom identity and charge. Differentiate elements, isotopes, placeholders and formal charges.
- [x] **DD-192** Check common valence rules. Flag unsupported cases and preserve explicit hydrogen counts.
- [x] **DD-193** Generate 2D coordinates from connectivity. Draw an unseen branched molecule without authored coordinates.
- [ ] **DD-194** Support fused and bridged rings. Shared atoms retain one identity and readable angles.
- [ ] **DD-195** Add stereochemical marks. Wedge and dash orientation survives reflection with declared semantics.
- [ ] **DD-196** Represent resonance and electron bookkeeping. Track lone pairs and total formal charge.
- [ ] **DD-197** Map reactants to products. Check atom and charge balance for an authored educational equation.
- [ ] **DD-198** Link molecular geometry views. A selected atom stays selected in skeletal, Lewis and spatial views.
- [ ] **DD-199** Visualize energy, kinetics and equilibrium. Link a parameter change to a labeled energy or concentration curve.
- [ ] **DD-200** Represent unit cells and defects. Repeated boundary atoms count once per lattice convention.

## 201 · Electrical engineering, signals and control (P1)

- [ ] **DD-201** Separate electrical nets and wire routes. Corners and crossings cannot silently merge terminals.
- [ ] **DD-202** Add reusable oriented component symbols. Rotating a source preserves terminal polarity.
- [x] **DD-203** Extend DC analysis. Verify multiple sources, current sources and reference nodes.
- [x] **DD-204** Support transient RC and RL circuits. Match analytic charging and decay time constants.
- [x] **DD-205** Link sinusoidal steady state and phasors. Compare magnitude and phase to an impedance calculation.
- [x] **DD-206** Draw digital logic and timing. Match truth tables and declared propagation delays.
- [ ] **DD-207** Compose feedback block diagrams. Check summing signs and closed-loop transfer conditions.
- [x] **DD-208** Show frequency response. Link a selected frequency across Bode and complex-plane views.
- [ ] **DD-209** Illustrate sampling, convolution and filtering. Verify alias frequencies and impulse responses.
- [ ] **DD-210** Represent state space and stability. Match eigenvalues, trajectories and pole locations.

## 211 · Mechanical, civil and process engineering (P1)

- [x] **DD-211** Link supports, loads and reactions. A moved joint propagates through the force balance.
- [x] **DD-212** Add distributed loading. Match equivalent force and centroid.
- [x] **DD-213** Generate shear and bending diagrams. Verify jumps, boundary values and derivative relationships.
- [x] **DD-214** Illustrate stress and strain. Check principal directions and Mohr circle invariants.
- [ ] **DD-215** Represent mechanisms and linkages. Maintain rigid lengths and branch continuity at toggles.
- [ ] **DD-216** Draw gears, belts and pulleys. Preserve signed speed ratios and no-slip constraints.
- [ ] **DD-217** Support orthographic and sectional drawings. Match projected edges, hatching and dimensions across views.
- [ ] **DD-218** Display mesh-based analysis results. Preserve units, scale and provenance of supplied numerical fields.
- [ ] **DD-219** Draw flow and instrumentation networks. Use typed ports and distinguish material from control connections.
- [ ] **DD-220** Support energy and material balances. Reconcile source, sink and accumulation terms with stated assumptions.

## 221 · Interdisciplinary extensions and scientific explanation (P2)

- [ ] **DD-221** Compose annotated measurement setups. A measurement arrow stays attached after equipment moves.
- [ ] **DD-222** Show dimensions and uncertainty together. Preserve units and uncertainty when changing display scale.
- [ ] **DD-223** Link spatial fields to selected slices. One plane drives a 3D cut, contour map and line profile.
- [ ] **DD-224** Represent coordinate projections and maps. Mark distortion and handle projection seams.
- [ ] **DD-225** Draw geological or material cross sections. Preserve ordered layers through an oblique cut.
- [ ] **DD-226** Represent computational pipelines. Show data shape changes and distinguish data flow from execution order.
- [ ] **DD-227** Support reusable derivation stages. Rearrange an identity without a theorem-specific compiler branch.
- [ ] **DD-228** Link equations to objects. Selecting a term identifies exactly the geometry it controls.
- [ ] **DD-229** Allow author-supplied symbols and artwork. Style instances without editing original path data.
- [ ] **DD-230** Test an unseen hybrid discipline. Build a new illustration by combining existing objects without compiler edits.

## 231 · AI authoring, pedagogy and diagnostics (P1)

- [x] **DD-231** Publish a compact capability map. Distinguish public drawing syntax, helper functions and legacy recipes.
- [x] **DD-232** Specify a small canonical grammar. Pin precedence, scientific notation, names, scopes and ASCII powers.
- [ ] **DD-233** Preserve source locations through lowering. A failed expansion points to the exact author statement.
- [ ] **DD-234** Offer verified repairs. A suggested correction compiles and preserves the intended relationship.
- [ ] **DD-235** Explain degrees of freedom. Inspection names free variables, constraints and dependent objects.
- [x] **DD-236** Expose semantic edits across families. Rename a node or change one bond without text substitution.
- [x] **DD-237** Provide progressive disclosure. One short example runs and links to detailed limits.
- [ ] **DD-238** Compare alternate syntax empirically. Measure first-pass accuracy, tokens, repair turns and edit locality.
- [ ] **DD-239** Grade low-cost authoring independently. Freeze unseen briefs and distinguish omissions from incorrect output.
- [ ] **DD-240** Retire redundant spellings safely. Preserve legacy reading and offer reversible source upgrades.

## 241 · Packaging, accessibility and maintenance (P1)

- [x] **DD-241** Preserve the offline contract. Verify no network requests from exported drawings or documentation examples.
- [x] **DD-242** Publish a format matrix. Explain supported viewing contexts, scripts, fonts and optional tools.
- [ ] **DD-243** Keep static output publication ready. Check transparent and paper backgrounds and scaled PDF placement.
- [ ] **DD-244** Provide accessible descriptions. Expose state, relationships and controls without visible legends.
- [ ] **DD-245** Respect reduced motion. Preserve a meaningful still and keyboard access when motion is suppressed.
- [ ] **DD-246** Test assistive technology. Verify focus order and announcements on real host combinations.
- [ ] **DD-247** Bound computational cost. Reject oversized expressions, meshes, timelines and unstable systems with remedies.
- [x] **DD-248** Reuse unchanged work. Compare cold and incremental output byte for byte after edits.
- [ ] **DD-249** Keep compiled artifacts small. Measure duplicated scripts, paths and style declarations per figure.
- [x] **DD-250** Make releases reproducible. Rebuild a clean package, recover older revisions and publish exact test evidence.
