# Computing, engineering and electromagnetism studies

The ten files under `sdk/examples/worlds/{computing,engineering,electromagnetism}` compile directly as D Draw scenes. They share the compiler's existing geometric assets, sampled curves, recurrence, TeX and interaction primitives. No renderer recognizes the names of the studies. In the gallery, edit the source of a card or drag its subject.

## Computing

- **selection-pass**. Drag the candidate key. The first row marks the incumbent and the key it is tested against. The second row previews the swap for the prefix examined so far. The minimum index comes from a scan with a strict comparison, so the first equal minimum wins. Keep seven single-digit keys in this layout.
- **heap-order**. Drag an indexed array cell to connect a child and its parent in the tree. The displayed comparison is checked for all six non-root indices. The seven keys form a min-heap. An arbitrary edit to them need not preserve heap order.
- **weighted-routes**. Drag the amber edge weight vertically. Both routes light up at equal cost. The single branching decision exhausts this directed diamond, without implying a general shortest-path traversal.

## Engineering

- **gear-pair**. Scrub either gear. The two involute profiles share a module and a pitch contact. The input makes three turns per cycle while the output makes two in the opposite direction. Keep an integral number of output turns for a seamless cycle when editing the ratio. This is ideal kinematics without clearance, inertia or contact forces.
- **scissor-lift**. Pull the right lower pin along its guide. Equal rigid links share a midpoint, with the opposite end on the upper sliding guide. Height follows from the fixed diagonal. The range excludes the singular flat configuration.
- **bending-beam**. Drag the loaded tip vertically. The centerline is the small-deflection Euler–Bernoulli cantilever solution for a downward point load at the free end. The deflection is visually amplified. The beam edge strokes use constant vertical offsets. This is not a finite-strain or stress calculation.
- **rc-charge**. Drag the marker along the response curve. The circuit shows an initially empty ideal capacitor charging through a resistor from a constant source. The tangent at zero meets the source-voltage asymptote at one time constant. Arrow length tracks current and the plate signs brighten with charge. The time axis covers four seconds.

## Electromagnetism

- **flux-loop**. Drag the moving time guide. Dots denote outward field, crosses inward. Positive flux points out of the page and positive circulation is counterclockwise. The yellow curve follows the negative derivative of flux. The ring current neglects self-inductance. The two plots have separate vertical scales.
- **rotating-field**. Scrub inside the stator. The three equal-amplitude phase contributions follow equally spaced axes with matching temporal phase lags. The green vector is their sum, with constant magnitude equal to 1.5 times the individual peak. This ideal center-field construction omits saturation, slot effects and rotor dynamics.
- **plane-wave**. Orbit the view by dragging its background. The fields are transverse and in phase, with electric field along z and scaled magnetic field along negative y at a positive crest. Their cross product points along x. The animation uses illustrative space and time units. Plotting cB and E gives equal amplitudes in vacuum. Curves and arrows are transparent schematic overlays without hidden-line elimination.

## Reproduction

Run `node checks/worlds-engineering.cjs` to compile and recover the ten interactive revisions, enumerate the discrete choices and sample the continuous studies at 49 positions each. With the SDK's Playwright Chromium installed, run `node checks/worlds-engineering.cjs --browser`. Set `WORLDS_SHEET` to a PNG path for a contact sheet. The browser check uses reduced motion to isolate each pointer gesture from clock playback. It checks a graphical change and absence of page errors. Numerical tests exercise the underlying public scene programs independently. The checks do not certify every possible camera pose, user edit or display size.
