# Approved reference migration

The selection at 86dbbf6 identifies 39 historical questions. The archived
Approved.html contains 31 JavaScript studies, four D Draw programs and four HTML studies. The
polarization renderer at b808370 uses the approved mist setting. Individual
sign-off commits for the other poses are unknown. The reference manifest pins
the actual source bytes instead of guessing those dates.

Run `node checks/approved-sources.cjs path/to/Approved.html` to validate the
archive against the manifest and the current compiler inventory. Use the
archived file as evidence only. A candidate is a starting point for comparison.
No row asserts visual parity. A dash means no matching source was established.

| Reference | Candidate ID | Visual and interaction checks still required |
|---|---|---|
| Convergence of a sequence | sequence-tail | Discrete tail, strict band edges, drag tolerance |
| Limit of a function | punctured-limit | Puncture, projections, locked witness, axis drag |
| Continuity at a point | point-continuity | Filled center, both endpoint labels, tolerance drag |
| Uniform continuity | uniform | Shared input width across movable centers |
| Lipschitz continuity | world-lipschitz-cone | Cone boundaries through moving base point |
| Unit circle projections | unit-circle-projections | Coordinate projections through quadrant crossings |
| Projection onto a closed segment | segment-projection | Check both clamped ends and two-axis dragging |
| Even parity | even-parity | State rings and trace on repeated ones |
| Binary words ending in 01 | ends-01 | Three-state trace, including rejection after a second 1 |
| Spring displacement | spring | Ghost block, two center guides, double arrow at reversal |
| Pendulum at release | pendulum | Force origins and label continuity across vertical |
| Frictionless incline | incline | Normal at contact, weight at center while tilting |
| Velocity in free flight | studio-flight | Check velocity components, trajectory and launch control |
| Rolling without slipping | rolling | Contact velocity at zero and at the top |
| Slider-crank velocities | lab-crank-slider | Check velocity directions through dead centers |
| Four-bar linkage and coupler curve | four-bar-trace | Track one assembly branch and coupler trace |
| Harmonic oscillator | studio-physicslab-oscillator | Compare equilibrium, spring rendering and release |
| Coupled springs | lab-coupled-energy | Compare modal motion and individual mass controls |
| Squaring on the complex unit disk | studio-cycle-maplab-square | Disk boundary, doubling angles and inverse drag |
| Photon emission | study-emission | Check transition timing, light decay and changed levels |
| Reflection and transmission at a glass interface | scene-glass-interface | Compare incident control and critical-angle behavior |
| Converging thin lens | studio-lens | Check principal rays and crossing the focus |
| Angles on a common arc | arc-inscription | Two moving points on the same arc, not limited to diameters |
| Focal distances | ellipse-foci | Preserve both distances under ellipse traversal |
| Probability between movable bounds | normal-mass | Independent bounds and continuous shading |
| Binomial mass and mean | binomial-mean | Discrete bars and expected value under changes in probability |
| Stable merging of two runs | lab-stable-merge | Verify left-first ties and identity after rewind |
| Area under shear | area-preserving-shear | Check base, height and area under signed shear |
| From secant to tangent | secant-limit | Compare moving secant and coincident endpoint limit |
| Tetrahedral methane | tetrahedral | Orbit, tetrahedral angles and depth sorting |
| Formic acid dimer polarization | formic-response | Signed mist at two hydrogen bonds during rotation and field reversal |
| Caffeine polarization | caffeine-response | Project density through rings and check atom occlusion under orbit |
| Dimethylamino-nitrostilbene polarization | stilbene-response | Reverse axial response, compare field at rotated poses |
| Lithium and 12-crown-4 polarization | crown-response | Preserve coordination and screen-relative field when rotating |
| Two coherent sources | lab-twin-ripples | Check node motion as separation changes |
| Fourier epicycles | harmonic-chain | Trace five rotating terms and keep the phase linked |
| Sections normal to a cube diagonal | example-retired-GC17 | Test plane drag through vertex, triangular and hexagonal sections |
| Two rulings of a saddle | saddle | Verify both straight generators track the same point |
| Cubic Bézier construction | cubic-construction | Show three interpolation levels and control-point drag |

## Recovered study checks

Run `node checks/recovered-01.cjs`. The finite automaton uses a three-state
trace. The test compares every prefix of every binary word of length zero
through six with the suffix definition. The segment test probes both sides
of each endpoint, both endpoints, and the interior at three heights. These
are functional checks. They do not grade the presentation against the older
JavaScript drawing or establish approval for a replacement.
