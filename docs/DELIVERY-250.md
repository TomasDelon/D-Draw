# Connected scientific drawings

Open derive-dark-interactive-svg.svg in a browser to select a term or use the equals sign to step through the equation. The animated version plays back without JavaScript. The same files are available in dark ink on paper or light marks on a dark background. The two placed PDFs compare transparent and white paper at two scales.

Open Drafting.html and Engineering.html for six drawings each. [The drafting reference](../sdk/skills/math-diagrams/references/drafting.md) covers local frames, dimensions, section geometry, fields and typed connections. Open Acoustics.html to see how echo delay changes with depth. Each sheet includes standalone SVG and source files in its companion directory.

Open Molecular.html for nine illustrations including a linked three-view molecule. Select an atom in any view, drag the right panel to orbit and press Home to reset. Drag A on the concentration plot to inspect both species. Controls.html shows feedback, poles, aliasing, filtering and routed wires. Mechanisms.html contains three script-free animations. The molecular, controls and mechanisms folders include editable sources and individual portable SVGs.

Open Topology.html for ten editable constructions. The last two animate the surviving length of a finite interval construction and the norm error of a Fourier approximation. The topology folder has each source and standalone SVG.

Open Light.html for 13 offline drawings of fields, ray optics, relativity, quantum states, reciprocal lattices and orbital transits. Drag the phase curve, Bloch sphere or signed orbital to rotate. The light folder contains editable source and SVG files.

For portable model views the compiler rounds serialized coordinate arrays according to projection scale. This reduced the tested sphere from 125488 to 95438 bytes. The topology check compares Studio and package output and recovers five pre-change interactive revisions. Other engines may differ in the last digits of transcendental calculations. Discrete readings refit when their step changes. Continuous camera motion retains label smoothing.

Open Mechanics.html for nine self-contained examples. Drag the point on the first curve to update its linked height reading. Rotate the force couple by dragging the background. The mechanics folder includes the editable sources and individual portable SVGs.

Open Roles.html for seven visual conventions and two views of a sphere. Studio.html is the offline editor. Open Connected.html for the four interactive acceptance studies. Drag the apex in the first drawing and the voltage marker in the second. Step the automaton with the arrow keys. Select an atom or a bond in the fourth. Science.html collects the executable reference examples. Both files embed their SVGs and can be copied individually. Open them as documents in a browser that permits scripts in SVG frames. The source for each study is in connected.json or the numbered science directory.

## Verified scope

The checkboxes in ILLUSTRATION-ROADMAP.md refer to the specific acceptance examples there. The older compatibility collection has its own assessment. Its 69 passing entries do not count as 69 roadmap tasks.

| IDs | Reproduction and scope |
|---|---|
| 010 | checks/offline-formats.cjs exercises the five compiler formats plus the optional Python adapter and FFmpeg CLI using the extracted SDK. Both 2-second clips decoded into 24 distinct frames. The browser contexts were offline. Node and FFmpeg used local files on a host with network access. |
| 019 | sdk/test-family-boundary.cjs checks the shared shorthand selection in drawing-family.cjs, explicit model opt-in and three mixed panel cases. A named plot that would silently switch the tested sphere or point construction now reports DD_FAMILY_CONFLICT. checks/previous-notation.cjs includes recorded pre-change mixed sources. |
| 021, 028 | checks/visual-roles.cjs renders seven editable references with ink, construction, context and focus. See roles-dark.png and roles-light.png. The last two views use one sphere and camera with either shaded exterior or transparent shell and highlighted section. Each fits its own visible bounds. Browser checks cover both themes at 365 and 720 pixels. |
| 022 | checks/print-strokes.cjs measures 42 dashed guides using computed stroke widths and screen transforms. With publicationProfile(mode,width), the guides measure 1.049 to 1.288 CSS pixels at 365, 640 and 960 pixels in screen and print media. Physical PDF placement is tracked separately under DD-243. |
| 023, 024, 031 | sdk/test-notation.cjs checks typed spans and recovery. checks/notation-ink.cjs measures the ink bounds of x^2, a fraction, H_2O and a charged calcium ion in two themes at three widths. It detects a wide-letter collision missed by estimated widths. The browser probe isolates text from the rest of the scene and reports truncation. See the model audit guide for font and clipping limitations. |
| 029 | sdk/test-network-design.cjs changes typography and vector settings together for directed graphs, current sources and truss loads. It compares head sizes, unchanged endpoints, upright electrical units and suppressed arrowheads. |
| 249 | checks/figure-size.cjs measures raw and compressed bytes, repeated script bodies, paths, style attributes and animation values for each of the 150 study and connected SVGs. Repetition can encode required motion. Optional path compression on the animated beam reduces 398,091 bytes to 276,191 without dropping frames. checks/compact-playback.cjs checks 19,107 locations over 193 phases per browser in Chromium, Firefox and WebKit. Maximum sampled displacement or length error was below 0.001 SVG unit. |
| 014 | sdk/test-intent-network.cjs checks persistent named edge and explicit bond targets through reordering, edits and linked views. Legacy positional bond aliases still depend on source order. |
| 015 | checks/apex-update.cjs counts DOM changes during one pointer move. Both incident members and both reactions update once, with the fixed member unchanged and reactions checked against equilibrium. |
| 017 | sdk/test-audit-drawing.cjs checks validity records for empty, tangent, multiple, coincident and uncertain results. Only reported solver states can be classified. |
| 025, 051 | sdk/test-depth-runs.cjs checks dense and foreshortened shafts and mixed force units. checks/vector-playback.cjs checks the entire arrow during script-free playback at two widths. |
| 041, 043, 044 | checks/handle-contract.cjs checks the independent polar controls, hover isolation, derived point rejection, keyboard, reset and four touch limits after zoom in Chromium at 365 and 800 pixels. Device coverage is emulated. |
| 046, 071, 073 | checks/mesh-orbit.cjs checks 6,145 curve points, 16 faces and a coincident vertex throughout rotation. sdk/test-projection-quality.cjs checks 48 turns and sag at fit scale. Refinement is bounded to depth 12 and 16,384 points. This test covers curve sampling and fixed mesh detail. |
| 074 | checks/mesh-crossing.cjs compares visible colors on opposite sides of two intersecting curved graphs in split mode, with both camera directions, two themes and opacities 1 and 0.62. |
| 075 | sdk/test-depth-runs.cjs checks dash offsets at five angles and groups matching phases. Contact went from 59 rear intersection paths to 18. Its interactive SVG measured 86,667 characters against 93,350 before grouping and 82,642 before the new visibility and control changes. checks/critical-geometry.cjs checks point visibility and opacity from both sides. |
| 076, 077 | checks/critical-geometry.cjs checks caps, empty cuts, tangent and two-ring cuts at two scales and 50 rendered saddle levels across two themes. |
| 078 | checks/critical-geometry.cjs checks 8,640 faces including closed sweep seams. checks/tube-depth100.cjs independently checks the nearest face in static and live SVG at three camera angles. Of 1,069 pixel comparisons including the original regression, two had a channel difference above 20 (maximum 27). The geometric order passed at all sampled crossings. |
| 032, 034 | checks/label-motion.cjs measures offsets from the projected points and segment midpoint through a complete pointer orbit and through script-free rotation and crossing playback. It checks visibility, proximity to the intended point and changes below 4.08 SVG units per sample including the seam. The largest measured change was 2.275 units across 129 live and 1,544 playback poses. A circle caption follows its half-length anchor. Smoothing is per update and a moving label may cross an unrelated stroke. |
| 033, 038 | The same Chromium check uses rasterized ink boxes against projected paths and markers for a vector, crossing segments, double and triple bonds, repeated panels and other fixtures. 32 still checks at 365 and 800 CSS pixels in light and dark verify uniform scaling and at least 11 CSS pixels of nominal type at the standard profile. Smaller embeds, custom typography and arbitrary zoom can fall below this target. |
| 035 | sdk/test-tracked-labels.cjs verifies deferral and a deferred-label diagnostic for an oversized two-panel label. The browser check confirms no stray ink. The greedy search can defer labels where another arrangement would fit. checks/previous-labels.cjs verifies 28 pre-change artifacts in Studio and the SDK, plus current export agreement. |
| 053, 161–163 | sdk/test-mechanics.cjs verifies the rendered shafts at both ends of a bar before and after removing a support at three positions. Planar and spatial projections reconstruct the vector. Opposite loads sum to zero with a nonzero moment. The same suite checks port balance, collision invariants and rolling with named quantities across 25 sampled states. Bare numbers still require compatible units. |
| 069 | checks/mechanics-browser.cjs checks the shared trajectory position, response plot and explicit two-decimal marker against the parabola after drag, reset and at 192 playback positions in offline Chromium. It compares nine Studio exports against the SDK and loads each in Mechanics.html. |
| 165–167 | sdk/test-mechanics.cjs checks the rolling contact, signed speed and rim radius, then symmetric and antisymmetric spring modes, uncoupled damping limits and mechanical energy. An unequal-mass oblique elastic impact preserves both momentum components and kinetic energy. The disc selector exposes only the moving body. The coupled model assumes equal masses and equal grounded springs and damping. |
| 168 | The same suite samples 513 barycentric positions with G=1. It checks period and ellipse membership, and sums signed triangles independently over each quarter period. The largest measured absolute area error was below 0.00023. This is a bound for this sample grid and eccentricity 0.6. High eccentricity requires finer sampling near periapsis. |
| 169, 170 | The ports operation balances signed rates on a rectangular control volume, including reversal and zero flow. For velocity (1,t) the measured streamline, pathline and streakline satisfy y=2x, y=x^2/2 and y=2x−x^2/2. All three follow the same parabola for velocity (1,x). The bounded integrator reports detected singularities, with no guarantee between probes. |
| 171, 172 | sdk/test-fields-light.cjs checks the potential and unscaled field of a softened dipole at 121 points against independent finite differences and symmetry. It checks normalized dot products below 0.13 on 96 interpolated contour segments at mesh resolution 24. checks/fields-light.cjs verifies both signs are visible, then drags named charges and checks the updated field. Arrow length is normalized for display. |
| 175–177 | The field and light suite checks Snell’s law, critical incidence, total reflection and reverse passage, then real, virtual and infinite images, the carrier fringe period and diffraction minima. The browser check distinguishes dashed virtual extensions. The models assume planar parallel layers, a thin paraxial lens and small-angle Fraunhofer diffraction. |
| 182–184 | A Lorentz boost preserves two intervals and gives the predicted time difference. Browser ink checks find exactly two copies each of A and B. Tests compare a complex phase winding against constant normalized density, check opposite unit Bloch vectors for orthogonal states and apply each Pauli operator twice. Wave normalization uses finite-interval trapezoidal quadrature. |
| 185–187 | Tests check transition signs and frequencies against three measured SVG line positions. Isovalue samples of x exp(−x²−y²−z²) preserve signs and the nodal plane within the tested box, with residual below 0.04. A skew lattice satisfies the reciprocal dot products and the illustrated one-dimensional band has the predicted midpoint and endpoint energies. |
| 189, 190 | The sky projection check recovers the orbital coordinates at three inclination and node pairs. Uniform-disk overlap distinguishes foreground, background, partial, central and tangent cases, including samples on either side of ingress and egress. Offline Chromium checks the planet position, projected width and flux marker at 97 synchronized poses. No limb darkening or stellar variability is modeled. |
| 072 | sdk/test-equation-camera.cjs checks constant orthographic separation and perspective convergence at four bounding radii, near-plane clipping of sites and trace markers, and animated visibility. The comparison uses the projected endpoint separation and the independently calculated bounding radius √3. |
| 194, 195 | sdk/test-molecular-geometry.cjs checks two bridge lengths and a fused ring for unique atoms, edge counts and angles over 30°. It compares a signed orientation under both reflection conventions and verifies rendered wedge and dash marks. The layout uses bounded interior arcs and can reject crowded inputs. |
| 196, 197 | The same test compares two resonance contributors with 18 valence electrons, and a mapped H₂ + Cl₂ → 2 HCl equation. Negative tests reject changed isotopes, misplaced charge totals, invalid electron counts and changed resonance connectivity. The SDK checks authored identities and closed-shell bookkeeping for a limited element set. It does not infer a reaction. |
| 198 | checks/molecular-browser.cjs selects two atoms from each panel at 365 and 940 pixels. It verifies selection and position through rotation, zoom and reset. Positions use explicit depths and bond depth order is approximate. |
| 199, 200 | sdk/test-crystal.cjs checks conserved total concentration and net rate at 65 times. The browser check drags the concentration marker and verifies both labeled readings move together. The skew cell has three distinct sites and eleven visible images. Removing the center or a periodic corner removes one representative and the corresponding images. |
| 201, 202 | sdk/test-routed-wire.cjs checks two bends and a crossing exactly at a corner without changing the solved nets. The long source plate stays on the positive side at 16 orientations. Routed wires reject third terminals and collinear overlaps. Authors still route around other component symbols. |
| 207, 209, 210 | sdk/test-control-systems.cjs checks summing signs, singular feedback, signed aliases, discrete convolution with impulse and rectangular inputs, complex poles, a repeated real pole and separated decay rates. checks/control-browser.cjs compares visible labels and conjugate poles at two widths. State trajectories use a constant real two-by-two matrix. |
| 215, 216 | checks/mechanism-motion.cjs checks the two slider branches at 193 positions each, gear clearance at sampled vertices, signed ratios and pulley tangency. It seeks 291 browser frames including between SMIL samples. The pitch circles impose ideal rolling. Sinusoidal teeth illustrate motion without modeling contact forces or machining tolerances. The mechanism sources are ordinary compositions in checks/fixtures/mechanisms. |
| 026 | checks/marker-roles.cjs follows a selected accepting state across three DFA and NFA steps in both themes. The inner acceptance ring contrasts with the fill and activity uses an outer ring. checks/handle-contract.cjs separately checks hover and drag cues. |
| 027 | sdk/test-quiet.cjs checks twelve scientific constructions and six charts in both themes. Numerical scales and statistical legends require explicit commands. To replay 24 historical SDK and Studio revisions, extract the sdk directory from 4a7ab58 and pass its path to checks/marker-roles.cjs after building Studio. |
| 030 | [Blind visual baseline](VISUAL-BASELINE.md) covers 12 drawings at 365, 640 and 1024 px. It records weaknesses including the tangent label at the vertical axis. |
| 238 | checks/author-comparison.cjs replays two independent responses to [six frozen briefs](../checks/author-briefs.md) and checks the rendered endpoints of each dependency. |
| 245 | sdk/test-motion-preference.cjs and checks/motion-preference.cjs verify reduced-motion stills, HTML media selection, live keys and earlier revision recovery. |
| 057 | checks/connected-access.cjs exercises touch and keyboard after zoom in the truss, divider, automaton and molecule at 365 and 720 pixels. It includes a spatial molecule with orbit and reset. checks/gesture-audit.cjs covers 32 further fixtures at both widths with mouse and emulated touch. Zoom uses the wheel. Physical devices remain untested. |
| 244 | sdk/test-description.cjs and checks/description-browser.cjs verify opt-in relationship and control descriptions, identical visible pixels and changing automaton state. checks/orca-state.cjs captured the parity sequence O, O, E and reset to E through Orca 46.1 in Firefox 151. Polite announcements sometimes lagged by about five seconds. This checks logged speech, without measuring physical audio. |
| 060, 239 | [Held-out authoring results](AUTHOR-TRIAL.md) separate omissions, compiler errors, mathematical checks, gestures, visual review and revision recovery. |
| 080 | checks/paint-comparison.cjs compares SVG and Canvas at three mesh densities in three offline browsers. See [the rendering decision](ENGINE-TRADEOFFS.md) for timings and pixel checks. |
| 246 | checks/orca-equation.cjs verifies real focus and Orca speech output in Firefox for standalone SVG and inline HTML. See the host notes below. |
| 045, 059 | checks/family-cost.cjs measures 24 representative drawings across standalone families. All 22 interactive cases reached 0.5× and 4×, panned and returned to their original center and scale on a background double click. Data and panel posters were measured as static. See family-cost.json for the raw trials. |
| 047, 056 | checks/echo-profile.cjs compares projected positions to the public sampler at 97 backward seeks and live browser frames crossing six seconds. It checks both ray endpoints within 0.02 drawing units, the depth within 0.13 and the delay marker within 0.16. checks/vector-playback.cjs checks visibility through both seams. checks/label-motion.cjs bounds label offsets during camera motion and playback. |
| 048 | checks/loop-default.cjs checks the visible frame index before and after the return for a derivative, a damped pendulum and a square-root continuation. Each returns through the same states by default. An explicit .once() holds the last frame. Reverse playback represents replay, not forward physical evolution. |
| 054, 085 | checks/branch-geometry.cjs checks the printed paths on both sides of two removable holes and verifies each projected arm of two semicubical cusps in both themes. The lab, level, locus, map and data tests cover poles, missing observations, excluded intervals and branch cuts. Finite probes can miss other discontinuities. |
| 058 | checks/offline-formats.cjs checks a radius against circular motion at the initial position in static and live SVG, then all 24 corresponding positions in script-free SVG and a decoded GIF. The tolerances at 320 pixels wide are 0.1 and 1.5 pixels respectively. |
| 247 | checks/cost-limits.cjs rejects oversized expressions, patches and durations and compiles smaller replacements. For heat and wave systems the suggested minimum integration count succeeds, one fewer step fails and automatic stepping reproduces the repaired solution. |
| 227, 228 | sdk/test-derivation.cjs checks linked scalar lengths, vectors and squared terms with a shared derive syntax. checks/derivation-browser.cjs selects terms by pointer and keyboard in both themes and compares 98 visible stage samples with the sampler. Authors supply and verify the identity. |
| 233, 234 | sdk/test-author-source.cjs checks CRLF offsets, a failed second instance, the shared definition, ambiguity, named model lowering and paint declarations. A shared dash repair compiles in two modes and retains both midpoint relationships. Ambiguous token spans can remain null. |
| 235 | The same test checks inspect --details against a constrained planar point, a slider, an arc, a circular track and a linked model tangent. Coordinates describe the authored parameters. Active inequalities may locally reduce the feasible motion. |
| 240 | The upgrade edit shortens planar point declarations and checks expanded equality. Three SVG modes retain identical bytes, comments and original source recovery through undo. Existing point(...) drawings still compile. |
| 243 | checks/print-placement.cjs checks transparent and white corner pixels and ink in eleven poster families. Chromium places a planar diagram at 320 and 640 CSS pixels. Poppler at 96 dpi confirms the backing, ink placement and doubled span. Neither PDF contains an image object. |
| 063, 066 | sdk/test-drafting.cjs and checks/drafting-browser.cjs cover shared points on the hinged parts and upright dimension text as local frames move. |
| 065, 070, 229 | sdk/test-drafting.cjs checks bounded tiling, independent styling and rejection of unsupported local path commands. Artwork uses sampled absolute path coordinates. |
| 067, 068, 217 | checks/drafting-browser.cjs compares section and projected edges with moving dimensions across 49 frames. Five raster comparisons check hatch coverage and spill with a one-unit tolerance. |
| 079, 225 | sdk/test-cut-fields.cjs checks axial separation and layer order along two transects. Order is sampled at 129 stations. |
| 218 | sdk/test-drafting.cjs checks the field range, units and provenance. checks/drafting-browser.cjs follows 12 face colors through camera motion. The supplied values are fixed per facet. |
| 219, 220, 226 | sdk/test-port-balance.cjs checks typed connections, mass and power accounting, shape changes and execution order. These are supplied rates and algebraic balances. |
| 221, 222 | checks/engineering-browser.cjs drags equipment at two viewport widths and checks the leader and link endpoints. sdk/test-drafting.cjs checks that display scaling preserves the measurement and uncertainty. |
| 223, 224 | checks/engineering-browser.cjs seeks 25 frames of the shared plane, contours and profile. sdk/test-cut-fields.cjs checks Mercator seams and local scale on a unit sphere. |
| 230 | checks/echo-profile.cjs combines a moving transducer, a sampled seabed and a linked delay plot using the existing package. For 49 phases at each of 1.50 and 1.48 metres per millisecond it checks that delay times sound speed equals twice the vertical depth. The idealized model assumes uniform speed and vertical backscatter. |
| 151, 154, 155 | checks/topology-connected.cjs checks the paired directed edges of torus and Möbius fundamental domains, a cycle over F₂ before and after filling a hole, and the same tangent frame across overlapping charts at 25 states. |
| 153 | sdk/test-spatial-parity.cjs compares projected tangent directions with the last painted tube face at trefoil crossings and both crossings of a Hopf link. The link reverses depth when viewed from below at both 0° and 37° azimuth. Coverage is limited to the tested projections. |
| 156–158 | checks/topology-connected.cjs measures absolute quarter-circle path error falling from 0.0401 to 0.000631 between resolutions 4 and 32. It compares paraboloid curvature to its analytical value, checks π/2 holonomy and preserved length around an octant, and verifies boundary orthogonality in the disk model. |
| 159, 160 | The same check compares the sampled Fourier error against √(π(4−k)) and reads all six visible animation steps. sdk/test-intervals.cjs checks length and separation at each finite step. Chromium reads all ten forward and reverse measure frames. Refinement stops at the requested depth, with a 4096 interval limit. |
| 008 | [Compiler exceptions](COMPILER-EXCEPTIONS.md) inventories both named proofs, the specialized locus and 69 historical keys. checks/compiler-exceptions.cjs verifies the catalog and replacement source index. |
| 001, 004, 011–013, 052, 203, 211 | sdk/test-connected.cjs checks separated component paths in both orientations, signed 9 mA, truss positions, reaction sums, singular recovery, ground and multiple sources. checks/connected.cjs exercises the moving joint and divider in Chromium. |
| 002, 003, 006, 191–193 | sdk/test-graph-layouts.cjs checks circle clearance at 16 and 64 nodes. sdk/test-molecule.cjs and sdk/test-domain-extensions.cjs check symbols, placeholders, explicit charge, isotope tags, valence warnings, trees, a distant branch and the extreme spacing diagnostic. Science studies 29–35 expose the edited cases. Chemistry diagnostics are conservative. |
| 007, 018, 020 | The SDK default test includes test:networks. sdk/test-domain-extensions.cjs converts 80 cm plus 1 m and rejects mixed dimensions. checks/connected-legacy.cjs covers eight older sources in three modes. |
| 009 | checks/connected-baseline.cjs saves eight original and regenerated static drawings in both themes. reference/baseline.json records source, checksums and intended widths. The original engine is d75b77a. No human preference is inferred. |
| 005 | sdk/test-timeline.cjs checks the public animation meaning, playback clock and revision recovery. The metadata is separate from the artwork. Construction is the conservative default for compiled drawings and the clock never establishes elapsed physical time. |
| 016, 037 | sdk/test-networks.cjs crosses two straight wires, reroutes one and removes the crossing. Voltages stay at 9 and 0 V and current stays at 9 mA. The gap is for interior crossings of wire runs. Collinear overlaps and component bodies remain outside this check. |
| 036, 039, 121–123, 125, 129 | sdk/test-graph-clearance.cjs checks lanes, loops, pinning, identity, constrained order, tie and weight cases, lattice reachability and hypergraph membership. checks/graph-clearance.cjs compares 32 browser label boxes to their routes. See studies 41 and 45–49. Local swaps can leave crossings and crowded labels. |
| 128, 135–137 | sdk/test-automata.cjs compares three patterns against 63 words each, checks distinguishing suffixes, prefix states and an alternating path. checks/automata-browser.cjs checks 40 steps in interactive and animated SVG. See studies 42–44. The subset panel has a 32-row limit. |
| 042 | Study 69 separates the angle and radius. sdk/test-independent.cjs checks the shared animation timeline. checks/independent-controls.cjs exercises both handles, the radial stop, arrow keys and Home at two widths. |
| 248 | checks/connected-cache.cjs compares two themes, edits and reversals on five models with a fresh renderer at five phases. All 150 SVG strings matched, with object reuse in 136 cases. A failed edit precedes each group. |
| 040, 049, 050, 236 | sdk/test-inset.cjs checks a tracking inset with one shared handle. sdk/test-intent-network.cjs covers eight editable inventories, conflicts, renames, generated bonds, recovery and parent undo. |
| 055 | checks/depth-pixels.cjs compares the raster against a second render with the segment removed. Elevations ±90° and ±8°, opposite segment slopes, two themes and four materials give 64 samples. This catches a swapped front and rear even when metadata claims the correct order. |
| 061, 062, 064 | sdk/test-outlines.cjs checks tangent continuity, winding and parameterized instances. Science studies 14–15 cover the arc and clipped ring. |
| 082, 084, 086, 088–090, 102, 112, 119 | sdk/test-coordinate-geometry.cjs and sdk/test-model-algebra.cjs check sampled conics, polar coordinates, oblique bases, real and complex spectra, SVD, 4D sections, Bayes and discrete Markov updates. See studies 10–13 and 17–18. |
| 081, 083, 087 | sdk/test-branches.cjs checks perpendicular feet and equal circumradii through obtuse configurations, clips a segment crossing a projective horizon and checks rank collapse. sdk/test-coordinate-geometry.cjs checks circle inversion through its pole. sdk/test-lab-map.cjs rejects inverse motion at collapse. The separate checks/gesture-audit.cjs run on 32 local orbit fixtures passed all 64 viewport combinations, including the rank-one inverse drag. |
| 091, 092, 094, 145 | Studies 70–74. sdk/test-branches.cjs validates interval membership, derivative bounds, area reversal and missing intervals, and real branches of factored y^2 equations across edits. checks/branches-browser.cjs checks both moving studies by drag and by seeking script-free playback. Integrals use the visible interpolant, with partial coverage reported. |
| 096, 098, 099 | sdk/test-branches.cjs compares the gradient, normal and directional slope on a saddle and both square-root continuation windings at 33 phases. Tests inspect the sampled reciprocal, square-root and logarithm grids for forbidden connections. Off-grid singularities remain subject to numerical sampling limits. |
| 093, 095, 100 | sdk/test-series.cjs checks the sine approximation and its derivative at four centers, geometric series error at every truncation and the sign of a circular integral around a simple pole. See studies 66–68. |
| 124, 126, 127, 131–134, 140 | sdk/test-graph-execution.cjs, sdk/test-networks.cjs and sdk/test-graph-table.cjs check traversal, tree weight, conservation, cut, cursor, table and reachable sets. The connected DFA edit changes one transition. Studies 37–40 include editable network executions. |
| 130, 141–144 | Studies 50–56 use the existing graph renderer. sdk/test-discrete.cjs checks prime products, signed residues, all cells for addition and multiplication modulo 5, 6, 8 and 11, and inverse and zero-product witnesses. It checks permutation and partition counts, rotation and reflection classes and a dihedral action including identity, closure, inverses and stabilizers. The word figures show representatives. The full orbits are in observations.collection. The field examples cover prime moduli only. |
| 138, 139, 149, 150 | Studies 57–61. sdk/test-languages.cjs compares the stack machine with its defining language on 127 words, checks negative and scrolling tape positions, a cycle and a step cutoff, two parses and 14 parses, proof dependencies and a recursive rewrite cutoff. Grammars are bounded and nonnullable. Proof rules record assertions. No validity or undecidability claim follows from a cutoff. |
| 146–148 | Studies 62–65. sdk/test-finite-relations.cjs checks path types, finite composite equality and a counterexample after one edit, deduplicated membership, differences and intersections, implication, and existential and universal interpretations. Predicate arguments are unary over one finite universe. checks/languages-browser.cjs covers 116 offline steps across studies 57–61 and 64–65, including the selected token span, memory, rule symbols, and active truth rows. |
| 097, 103–106 | Studies 75–80. sdk/test-oriented-fields.cjs checks circulation convergence, signed flux, reversal, and all eight tangent heads across three SVG formats. sdk/test-numerical-studies.cjs checks logistic attractors, oscillator error reduction, second-order boundary convergence, fixed heat and wave boundaries and rejection of unstable time steps. Quadrature depends on the sampled geometry and consistent face orientation. |
| 101, 107–110 | Studies 81–84 and 90. sdk/test-methods.cjs covers iteration failure modes, interpolant residuals, active hull vertices, conditioning and two RK4 trajectories. checks/branches-browser.cjs checks the stationary trajectory during a seed drag and script-free playback. Optimization is linear on a planar convex hull. |
| 111, 113–118, 120 | Studies 85–89. sdk/test-statistics.cjs checks normalized counts, independent replay of stopped walks, sample means, regression and covariance, mixed-law quantiles and one-sided atom inclusion, and normal intervals. checks/branches-browser.cjs verifies the fitted line and covariance axes change when one observation moves. Continuous mass is uniform on one interval. Intervals assume independent normal data with known population deviation. |
| 152, 164, 206 | sdk/test-model-complexes.cjs, sdk/test-kinematics.cjs and sdk/test-model-logic.cjs cover simplicial edges, differentiated trajectories and transport delays. sdk/test-domain-extensions.cjs exercises public rendering. See studies 21, 24, 27 and 28. |
| 173, 174, 178–181, 188 | sdk/test-physical-models.cjs checks relative circulation, induction polarity, linear and circular fields, signed cycle work, heat flux, null events and thermal limits. See studies 3–9. |
| 204, 205, 208 | sdk/test-response.cjs verifies analytic RC and RL responses, phasor magnitude and phase, and the linked frequency marker. See studies 25–26. |
| 212–214 | sdk/test-beam.cjs checks equilibrium, moment, a shear jump, derivative and endpoint constraints, six rendered alignments, and principal stresses. See studies 1–2. |
| 231, 232, 237 | sdk/test-authoring-map.cjs runs nine examples from skills/math-diagrams/references/start.md inside the package and checks name scope and operator precedence. Use 1.5*10^(-3) for scientific notation in model expressions. |
| 241, 242 | checks/connected-visual.cjs and checks/connected.cjs exercise offline HTML and SVG. The table below describes the supported contexts. |

The DD-250 reproduction log is restore.log. A bare repository restored from D-Draw-full.bundle passed git fsck. A full source archive built the same SDK tarball byte for byte with npm offline and reproduced the older revisions. Build from the repository root because Studio also reads root scripts. This verifies local reproducibility on the tested host. GitHub synchronization remains pending.

## Output contexts

| Artifact | Reader | Limits |
|---|---|---|
| .dd | Text editor, then the included Node CLI | Editable source. Extract the tarball and run node package/generate-cli.cjs help. |
| Static SVG | Browser, image element or vector editor | No script needed. Font fallback can change text metrics. |
| Interactive SVG | Standalone document or permitted frame | Requires JavaScript for gestures. Embedded image elements disable it. Some static scenes only offer camera gestures. |
| Animated SVG | Viewer with SVG animation support | Script-free. Generated for the 19 guide studies with a driver, camera or supported execution. Time in a trace denotes progression through states unless a physical model defines it. |
| HTML and inline module | HTML document or trusted application | A compiled vector ran in a local document. Its ES module mounted in a shadow tree. Both require browser JavaScript for interaction. |
| GIF and MP4 | Local CLI, then any compatible player | FFmpeg with librsvg, palettegen and paletteuse for GIF and libx264 for MP4. |
| PNG and captured SVG | renderStatic adapter | Python with Playwright and local Chromium. The vector captures decoded at 1200 by 693 and 520 by 300 pixels respectively. |
| PDF | Host printing | No native PDF encoder. Physical output remains unverified. |

The compatibility checks also recovered 68 earlier revisions in Node. Offline Studio matched 24 new exports and recovered 28 previous portable documents in the focused comparison. The broader Studio round-trip suite passed 600 cases.

## Reproduce from a checkout

Set PYTHON to the Playwright Python interpreter and CHROMIUM_PATH to the local Chromium executable when they are outside the default locations. The test checkout also needs the three Playwright browsers and FFmpeg on PATH.

Use Node 24, the project test dependencies and Chromium installed for Playwright. From the project root run the following in a fresh output directory.

```sh
mkdir -p output/dd/release output/dd/prior
git archive d75b77a sdk | tar xf - -C output/dd/prior
(cd sdk && node scripts/studio-build.cjs && npm pack --silent --pack-destination ../output/dd/release)
(cd sdk && npm test && npm run test:drawings && npm run test:composition) >output/dd/suites-final.log 2>&1
tar xf output/dd/release/*.tgz -C output/dd/release
export DDRAW_SDK="$PWD/output/dd/release/package"
(
 set -e
 for name in connected-guides connected-visual connected connected-motion connected-trial
 do node "checks/$name.cjs"
 done
 mkdir -p output/dd/prior-labels
 git archive 0205634 sdk | tar xf - -C output/dd/prior-labels
 node checks/previous-labels.cjs output/dd/prior-labels/sdk
 mkdir -p output/dd/prior-world
 git archive a5ec654 sdk | tar xf - -C output/dd/prior-world
 node checks/topology-connected.cjs output/dd/prior-world/sdk
 node sdk/test-spatial-parity.cjs
 node sdk/test-equation-camera.cjs
 node checks/molecular-browser.cjs
 node checks/control-browser.cjs
 node checks/mechanism-motion.cjs >output/dd/mechanism.log
 node sdk/test-author-source.cjs
 node sdk/test-derivation.cjs
 node checks/derivation-browser.cjs
 # The PDF check needs pdftoppm from Poppler on PATH.
 node checks/print-placement.cjs >output/dd/placed.log
 node checks/family-cost.cjs
 node checks/drafting-browser.cjs
 node checks/engineering-browser.cjs
 node checks/echo-profile.cjs
 node checks/loop-default.cjs
 node checks/branch-geometry.cjs
 node checks/cost-limits.cjs
 node --test sdk/test-{lab,lab-locus,lab-map,lab-level,data-figure,finite-run}.cjs
 node checks/fields-light.cjs
 node checks/mechanics-browser.cjs
 node checks/label-motion.cjs
 mkdir -p output/dd/prior-notation
 git archive d813010 sdk | tar xf - -C output/dd/prior-notation
 node checks/previous-notation.cjs output/dd/prior-notation/sdk
 node checks/notation-ink.cjs >output/dd/ink.log 2>&1
 node checks/notation-studio.cjs output/dd/prior-notation/sdk >output/dd/notation-studio.log 2>&1
 (cd sdk && node test-studio.cjs) >output/dd/studio-export.log 2>&1
 node checks/offline-formats.cjs >output/dd/offline-formats.log 2>&1
 for name in visual-roles print-strokes figure-size
 do node "checks/$name.cjs"
 done
 (for engine in chromium firefox webkit
 do STUDIO_BROWSER=$engine node checks/compact-playback.cjs
 done) >output/dd/compact-playback.log 2>&1
 node checks/connected-legacy.cjs "$PWD/output/dd/prior/sdk"
 node checks/depth-pixels.cjs >output/dd/pixels.log
 node checks/connected-baseline.cjs "$PWD/output/dd/prior/sdk"
 node checks/connected-cache.cjs >output/dd/cache.log
 node checks/graph-clearance.cjs
 node checks/automata-browser.cjs
 node checks/languages-browser.cjs
 node checks/branches-browser.cjs
 mkdir -p output/dd/prior-paint
 git archive 138d3bf sdk | tar xf - -C output/dd/prior-paint
 node checks/previous-paint.cjs "$PWD/output/dd/prior-paint/sdk"
 for name in handle-contract apex-update vector-playback mesh-orbit
 do node "checks/$name.cjs"
 done
 node checks/critical-geometry.cjs >output/dd/critical15.log
 (cd sdk && npm run test:depth && node test-tube-orbit.cjs) >output/dd/depth15.log 2>&1
 (node checks/mesh-crossing.cjs && node checks/tube-depth100.cjs "$DDRAW_SDK") >output/dd/tube-order.log 2>&1
 node checks/independent-controls.cjs
 node checks/networks.cjs
 node checks/domain-coverage.cjs
 node checks/scientific-parity.cjs
) >output/dd/release-checks.log 2>&1
node checks/connected-edits.cjs >output/dd/edits.log
bash checks/connected-restore.sh >output/dd/restore.log 2>&1
python3 checks/connected-kit.py
```

The accumulation in partials now evaluates each term once per sample. For x^n with n from 0 to 64 and 513 sample positions in [0,.95], this cuts expression evaluations from 1,100,385 to 33,345. All coordinates matched the previous implementation. Five warm local trials gave median kernel times of 85.9 ms before and 6.4 ms after. This measurement excludes SVG serialization and browser painting.

checks/connected-legacy.cjs rebuilds 24 earlier network revisions and five additional pinned artifacts for wire crossings and self loops. The guide checks loaded 115 frames, including 44 with animated exports, tested static text boxes at 365 and 800 pixels, and reproduced 274 changed artifacts. checks/connected-motion.cjs compared 32 phases in Chromium. Text boxes cannot detect every line collision, occlusion, aesthetic issue or transient artifact. The test scripts use DDRAW_SDK where supported. Unit tests run against the checkout. The archive includes checksums, the output logs and the compiled package.

## Cost of representative drawings

Measurements use the package built for 4a7ab58. Three fresh Node processes per case measured package loading plus creation of a revision and a subsequent source replacement. The first figure in each case includes loading the SDK after loading the two small fixture files. Startup of the Node executable is excluded. On this host the median cold cost per case ranged from 5.75 to 151.95 ms. The median edit cost ranged from 2.16 to 139.98 ms. Peak process memory includes Node and the loaded SDK. Per-case medians ranged from 59,588 to 130,896 KiB. The smallest raw SVG was 1,717 bytes and the largest was 991,887 bytes. Gzip sizes ranged from 534 to 137,453 bytes.

In headless Chromium at 720 by 420 CSS pixels, a 48-move camera pan at maximum zoom produced p95 animation frame intervals of 16.7–16.8 ms. This measures camera translation. Orbit, solver updates, physical touch latency and expensive redraws can take longer. The recipe case replaces one named recipe with another. The remaining cases change drawing input. This sample covers the public drawing families, with no claim about every possible source.

## Remaining scope

The graph and molecule front ends still have separate object models. Two independent parameters currently cover a single planar view of Cartesian points, polar points, vectors and segments. Other model scenes have one independent driver. A 2D charge drawing cannot establish a spatial conformation. The beam model assumes simple supports and a linear load envelope. A general multi-driver solver, full chemical semantics, arbitrary mesh occlusion, and all-domain accessibility have not been verified.

The [authoring trial](AUTHOR-TRIAL.md) covers six bounded tasks. The package is a development build. No publication is implied. Open accessible-automaton.svg, linked-molecule.svg or tangent-clearance.svg as standalone documents for interaction. Open motion.html for an offline example that follows the host motion preference.


### Screen-reader host check

Run in a dedicated Linux X11 test display with an isolated D-Bus session,
AT-SPI registry, xdotool and Orca. Start Orca with
`orca --debug-file "$PWD/orca.log"`. Once it is running, use
`DDRAW_ISOLATED_X11=1 ORCA_LOG="$PWD/orca.log" node checks/orca-equation.cjs`.
The check sends native X11 key events to the foreground window, so keep
personal applications outside that display.

Orca 46.1 with Firefox 151 announced Highlight A and Highlight B as unpressed
toggle buttons. It announced pressed after each Return, then Next equation,
step 1 of 2 and step 2 of 2 as push buttons. Both dark standalone SVG and
light inline HTML passed. The test focuses the first term programmatically
and checks subsequent Tab order, activation, focus transfer and speech
generator output. This host used Xvfb and a local session bus adapter for
the AT-SPI address. No audible synthesis or physical device was tested.
The headed WebKit GTK trial failed to open the test document.


### Authoring syntax experiment

Two separate Terra Low sessions received the same six exercises in
checks/author-briefs.md. They wrote one arm each without compiler feedback.
Both produced all six correct originals and six correct edits on the first
attempt, with zero repairs or omissions. Each edit only appended a segment.
The verification script recovers each source, checks for three visible
points and compares both endpoints to independent formulas for ten poses
per version, including both opposite corners of the allowed drag rectangle.

Inline originals used 291 drawing-language tokens in total, versus 333
for named points. Adding a second segment cost 93 versus 42 tokens. The
tokenizer counts identifiers, numeric literals and individual punctuation
marks. These are language tokens. Model billing tokenizers can differ.
Prefer inline expressions for one use and names for shared dependencies.
This small controlled comparison provides no estimate for unseen domains
or a different model.

### Motion preferences

Run checks/motion-preference.cjs with the path to the SDK from 9a73f6e.
Repeat with STUDIO_BROWSER set to chromium, firefox and webkit. The seven
documents were captured at two times with reduced motion and compared to
static renderings. Each HTML picture stayed still and selected the animation
when the preference changed. The linked equation remained keyboard operable.
All three engines passed. Chromium and Firefox also checked Studio recovery.
A bare image embed may ignore the enclosing document preference. Use the
motionPicture helper for HTML. Embedded static posters increase file size.
