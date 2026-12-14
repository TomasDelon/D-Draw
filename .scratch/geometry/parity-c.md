# Scientific compatibility ledger

This ledger records evidence for [issue 14](issues/14-spatial-migration.md) and [issue 15](issues/15-planar-migration.md) in the [geometry milestone](plan.md). It reconciles the 59 [attached-gallery originals](../restoration/inventory.md) by catalog ID and covers the ten later additions from the [preserved-behavior inventory](inventory.md).

Run from the repository root.

```sh
node checks/scientific-parity.cjs
```

The check emits the table below to standard output and exits with an error if a required assertion fails. It compares assignments with the attached inventory and the portable catalog, checks root catalog SVG for all 59 attached originals, and checks portable historical SVG for all 69 entries. Five representative current gallery revisions survive a portable SVG round trip. Three pinned planar revisions from [the historical compatibility fixture](../../checks/fixtures/geometry-2e57dce.json) rebuild and recover with their recorded revision IDs. The archived studies remain callable by explicit key and stay out of automatic best-study selection by title.

- **Verified** means a direct editable source passed the row's mathematical assertions and exports for the stated scope. It allows presentation differences.
- **Partial** means a direct editable source passed the listed checks and the row identifies a missing or unverified behavior.
- **Legacy** means the historical render passed and this check has no verified direct source for the entry.

The direct pass blocks imports of the study registry, gallery parser and historical scene registry. It runs two authored parameter choices per direct row, checks the edited poster or sampled result, and round-trips the first source through an interactive revision. Applicable rows also export a script-free animated SVG. The static matrix/eigenvector variants, Taylor snapshots and fixed-plane projection skip animated export. Spatial equation tests evaluate the parsed model with the checkout's equation evaluator and compare it with independent identities. These are checks of model geometry and export availability. SVG acceptance here checks markup boundaries and finite poster output. Trefoil crossing tests confirm projected coincidence and depth order for three analytic crossing pairs in the top view. The [spatial check](spatial-recovery.md) also tests the top and bottom tube crossings. Arbitrary-angle occlusion remains open.

The planar projection and triangle checks sample named points and measurements at the start, edited midpoint and end. The emitted point names occur once per sampled frame. The animated variants omit numerical readouts because the current script-free export rejects them. The triangle's attached dimension and brace layout remains open. Linked motion checks use SDK sample phases and check for native animation elements in exports. Pointer gestures, browser playback, label overlap and visual equivalence remain unverified in this run.

The complete run passed with **30 verified, 17 partial and 22 legacy** entries. An existing screenshot reference difference for the root orthogonal-projection figure is outside this check, which verifies that the root output is callable and has finite SVG markup.

The [linked-function check](../../checks/linked-signals.cjs) separately exercises seven constructions in offline Chromium, including the tangent’s clearance from coordinate labels. The cycloid uses the existing rolling construction. A legacy classification records a gap in direct authoring and keeps the original available.

| Origin | ID | View | Study | Status | Evidence and remaining gap |
|---|---|---|---|---|---|
| Original | trefoil | 3D | Trefoil knot | verified | An editable shaded tube preserves closure and the three top-view crossing pairs. |
| Original | mobius | 3D | Möbius strip | verified | The strip reverses across its seam and its single boundary closes after two turns. |
| Original | torus-cycles | 3D | Torus and fundamental cycles | verified | The held angles produce independent closed meridian and longitude circles. |
| Original | torus-knot | 3D | Torus knot (2,3) | verified | A named torus and curve share radii. Two and three full windings close on the torus. |
| Original | klein | 3D | Klein bottle | legacy | The historical immersed surface is callable. No direct self-intersection or seam check. |
| Original | triangulated-sphere | 3D | Triangulated sphere | legacy | The original diagonal mesh remains callable. The editable sphere grid does not establish triangle connectivity. |
| Original | torus-slice | 3D | Horizontal sections of a torus | verified | The surface and linked slice preserve both radial components and annular area. |
| Original | paraboloid | 3D | Elliptic paraboloid | verified | Three editable normal segments attach to the quadratic mesh and follow the analytic normal. |
| Original | saddle | 3D | Hyperbolic paraboloid | verified | Two axial profiles have opposite quadratic signs. |
| Original | sphere-grid | 3D | Sphere | verified | Latitude rings and meridians lie on the authored sphere at both radii. |
| Original | cone | 3D | Circular cone | verified | Generatrices are straight and the horizontal rings scale linearly with height. |
| Original | helix | 3D | Circular helix | verified | Radius, pitch and the editable axial segment agree at two pitches. |
| Original | cylindrical-helix | 3D | Curve on a cylinder | legacy | The historical surface and curve retain depth ordering. No direct combined replacement was checked. |
| Original | lissajous | 3D | Spatial Lissajous curve | verified | An editable shaded tube follows the three oscillations and closes. |
| Original | sphere-geodesic | 3D | Great-circle geodesic | partial | The exact great-circle locus is present. The original two marked points and geodesic labeling are absent. |
| Original | frenet | 3D | Frenet frame | verified | Helix position, all three frame vectors and curvature agree at two phases and pitches. |
| Original | helicoid | 3D | Plane sections of a helicoid | verified | The linked line section follows height with direction πh and constant half-length. |
| Original | tangent-plane | 3D | Tangent plane | verified | Gradient, partials and unit normal follow the selected point on the paraboloid. |
| Original | sphere-section | 3D | Plane section of a sphere | verified | The editable horizontal cut yields the expected radius and area across two heights. |
| Original | orthogonal-projection | 3D | Orthogonal projection | partial | Exact point-to-plane foot and named segment. Original spanning-vector overlay is omitted. |
| Original | eigenvectors | 2D | Eigenvectors and eigenvalues | partial | The two eigenvalues and coordinate eigenvectors agree. The original typeset matrix and vector names are absent. |
| Original | projection-line | 2D | Projection onto a moving line | verified | An editable line moves the perpendicular foot, attached right-angle marker and distance. |
| Original | tangent | 2D | Derivative and tangent | verified | The point and tangent slope agree with the quadratic derivative at two authored inputs. |
| Original | taylor | 2D | Taylor approximation | partial | The editable series agrees with sine at cubic and quintic order. Each source shows one approximation. |
| Original | critical-points | 2D | Stationary points | verified | Two labeled extrema on the cubic agree with the analytic roots of the derivative and their classifications. |
| Original | fourier | 2D | Fourier partial sum | partial | Square-wave normalization and odd terms agree. The original square-wave reference overlay is missing. |
| Original | complex-plane | 2D | Polar form of a complex number | legacy | Historical Cartesian and polar annotations remain callable. No exact editable labeled replacement was checked. |
| Original | complex-square | 2D | Complex squaring map | verified | The linked domain and image tracers agree throughout a winding, including the mapped grid probe. |
| Original | roots-unity | 2D | Roots of unity | partial | All roots and polygon closure agree for orders six and nine. Individual complex-root labels are absent. |
| Original | slope-field | 2D | Slope field | legacy | Historical direction field and three analytic solution curves remain callable. No direct combined replacement was checked. |
| Original | phase-portrait | 2D | Harmonic oscillator | partial | The linked trajectory follows the exact oscillator solution. The original simultaneous seed curves or energy contours are absent. |
| Original | newton | 2D | Newton iteration | partial | Editable tangent implies the correct next iterate. The intercept and iteration labels are absent from this source. |
| Original | normal-area | 2D | Normal probability | verified | Central Gaussian probability and symmetric endpoints match tabulated one- and two-deviation intervals. |
| Original | probability-tree | 2D | Probability tree | legacy | Archived branch probabilities and path products remain callable. |
| Original | regression | 2D | Least-squares regression | legacy | Archived fitted line and residuals remain callable. |
| Original | histogram | 2D | Histogram and density | legacy | Archived normalized bins and reference density remain callable. |
| Original | shortest-path | 2D | Weighted graph | legacy | Archived weighted path and weight labels remain callable. |
| Original | euler | 2D | A bipartite graph | legacy | Archived K₃,₃ connectivity remains callable. No direct reconstruction was checked. |
| Original | automaton | 2D | Deterministic finite automaton | legacy | Archived parity automaton remains callable. No direct equivalence check for its displayed transitions. |
| Original | pascal | 2D | Pascal's triangle | legacy | Historical coefficients remain callable. No direct recurrence model was checked. |
| Original | sierpinski | 2D | Sierpiński triangle | legacy | Historical recursive mesh remains callable. No direct recursion check. |
| Original | normal | 2D | Gaussian density | partial | The normalized density and mean marker are editable. The original typeset density formula and numbered ticks remain absent. |
| Original | ball | 2D | Open ball | legacy | Historical membership diagram remains callable. No direct replacement for its open-boundary and membership annotations. |
| Original | integral | 2D | Definite integral | partial | Linked fill and readout follow the x² integral. The original exact fraction typography is missing. |
| Original | matrix | 2D | Linear transformation | partial | The shear and transformed basis agree. The original typeset matrix is missing. |
| Original | probability | 2D | Set intersection | legacy | Historical conditional-probability diagram and formula remain callable. The lens alternative covers geometry only. |
| Original | recursion | 2D | Recursive tree size | legacy | Archived tree sizes and labels remain callable. |
| Original | cassini | 2D | Cassini ovals | partial | The constant-product curve changes from two components to one. The foci labels and contact rendering remain unverified. |
| Original | gradient | 2D | Contours and gradients | legacy | Historical multi-contour arrows remain callable. No direct simultaneous contour and gradient check. |
| Original | damped-flow | 2D | Trajectories of a damped oscillator | partial | The linked trajectory follows the exact oscillator solution. The original simultaneous seed curves or energy contours are absent. |
| Original | inequality-region | 2D | A disk cut by a parabola | legacy | Historical intersection of inequalities remains callable. No direct clipped-fill replacement was checked. |
| Original | rose | 2D | A rose in two coordinate systems | verified | The signed radial trace and planar point agree, including negative radii and crossings of the origin. |
| Original | sphere-slice | 3D | Latitude on the unit sphere | partial | Named sphere and selected point reproduce latitude and longitude. The original shared controls and horizontal panel are absent. |
| Original | studio-lens | 2D | The intersection of two disks | partial | The editable disks have correct overlap area and contact transitions. Two marked boundary intersections are missing. |
| Original | derivative | 2D | A function and its derivative | verified | A shared symbolic derivative drives the moving tangent and the linked ordinate, including zero slope. |
| Original | asymptote | 2D | A translated reciprocal | legacy | Historical split paths and labeled vertical asymptote remain callable. No direct replacement with a movable pole was checked. |
| Original | triangle | 2D | A right triangle with measurements | partial | Both editable legs drive a right-angle marker, three lengths and area. Original dimension and brace layout is missing. |
| Original | parity | 2D | An automaton for even parity | legacy | Archived Workbench parity diagram remains callable. No direct graph state-machine parity check. |
| Original | parse-tree | 2D | An expression tree | legacy | Archived expression tree remains callable. No direct parse-tree reconstruction was checked. |
| Addition | catenoid | 3D | Catenoid | verified | The marked waist and cosh profile agree at two waist radii. |
| Addition | hyperboloid | 3D | A doubly ruled hyperboloid | legacy | The historical surface and two generator families remain callable. No direct generator check. |
| Addition | monkey-saddle | 3D | Monkey saddle | verified | The degenerate center and three alternating rising and falling directions agree. |
| Addition | viviani | 3D | Viviani’s curve | verified | The figure eight lies on both the sphere and tangent cylinder and meets itself where the cylinder is tangent to the sphere. |
| Addition | spherical-spiral | 3D | Spherical spiral | verified | The spiral starts and ends at opposite poles and keeps its authored angular winding on the sphere. |
| Addition | cone-spiral | 3D | Conical spiral | verified | Radius and height grow linearly while the curve winds on the cone. |
| Addition | diffraction | 2D | Single-slit diffraction | partial | Minima and the removable limit agree. The editable quotient deliberately leaves a hole at the central maximum. |
| Addition | cycloid | 2D | Cycloid | verified | The rolling center, contact, tracer and circumference agree through two complete arches. |
| Addition | beats | 2D | Beats | verified | The displacement agrees with the sum of both cosine terms. The direct amplitude form draws both signed envelopes. |
| Addition | damped-wave | 2D | Damped oscillation | verified | Exponential decay, displacement and both signed envelopes agree throughout the original interval. |
