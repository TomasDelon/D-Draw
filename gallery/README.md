# Scientific atlas

Run `node gallery/publish.cjs` from the D Draw root. Open `output/gallery/D-Draw.html` in a recent browser with gzip DecompressionStream support. Everything needed at viewing time is in the file.

The top strip explains the dark profile. The section menu filters by discipline or by individual collection. Search matches source as well as titles. The only visible control in a tile is the source toggle at the upper right. Keep titles accessible through the tile name. Omit visible headings, legends, grids and numeric readouts inside drawings unless the author explicitly requests them or they are the object of study. The atlas unloads distant frames to bound playback overhead. Returning to a study after it unloads restores the initial pose.

## Selection

The publisher reads sources.json and the corresponding studies/<folder>/*.dd files, defaulting to review. Each card is compiled from its visible source, embedded into a portable revision and recovered before publication. Run `node gallery/check-collection.cjs` against the generated file to compare every payload and test representative mathematical invariants and gestures in Chromium. The gallery applies shared MathJax typesetting to SVG text at display time.

Run `node gallery/build.cjs` for historical reference files as well. Approved.html preserves the selection.json reference designs, including earlier JavaScript prototypes. The historic phase-slider collection is excluded from publication.

## Authoring

For a published drawing add a .dd file and register its ID, group, title and folder in sources.json. The historical inventory reads disciplines.json. The test inventory also consumes the SDK study list, direct replacements for historical figures, and the domain and network examples. It drops exact duplicate sources and skips the estuary example. It uses the requested mode where available and falls back to a still when an interactive export is unsupported. The mode filter uses the format actually built.

The historical build includes JavaScript prototypes for physical systems and definitions. The published D-Draw.html uses compiled .dd sources only. Physics source runs in Node and prints the SVG. Definition source evaluates to the SVG string. These twelve studies explore reusable motion and quantifier behavior before deciding what belongs in the language. The compiler has no dependency on this atlas. It does not interpret prose.

In Definitions, put inputs on the horizontal axis. A vertical guide connects each input to its image. Keep the excluded center open only for a punctured limit. Mark both ends of each neighborhood with MathJax, including c − δ and c + δ. Omit quantifier prefixes. Keep endpoint labels close to their brackets on the same row as the center. Prevent overlap in the initial view and between fixed labels. Allow temporary overlap during dragging so labels stay anchored. Show draggable rings only on hover, keyboard focus or active drag. Give computed bounds a lock cursor and no slider. When an input coincides with a bound, the point takes precedence. Drag either dotted blue boundary or the blue axis segment to adjust the tolerance. Hovering the interval reveals a resize cursor and a subtle edge highlight. The green interval follows the blue one. Use the arrow keys on a focused control for fine adjustments. The locked quantity is one valid witness for the displayed function. An existential quantifier alone does not imply uniqueness. In uniform continuity δ depends on ε alone and both x and y remain independently movable. The segment shows bounded examples of the definitions. Sampling the drawing cannot prove a universal claim.

## Mathematical type and intervals

Use TeX through the local MathJax renderer. Definition drawings carry their own SVG paths and no font dependency. The atlas paints older text labels with MathJax paths and retains the underlying nodes for authored interaction and layout. This presentation pass applies in the atlas. Standalone legacy SDK exports still use their original label renderer.

The interval selector defaults to French brackets. US mode uses parentheses for open ends. Closed ends use inward brackets or filled dots. A hollow point at the center excludes that input for the punctured limit. Changing convention reloads the compiled initial pose. The visual reference is [Bertault’s course, page 1](https://christophebertault.fr/documents/coursetexercices/Cours%20-%20Limites%20et%20continuite.pdf#page=1).

## Checks

Run `node --test gallery/test-*.cjs sdk/test-neutral-automata.cjs` for motion, inequalities, regeneration and state styling. Run `node gallery/check.cjs` after building with the SDK's Playwright Chromium installed. It exercises a subset of the atlas offline, including narrow layouts, drag, keyboard, filters and source switching. It does not certify every illustration's composition.

Run `node gallery/check-labels.cjs` to visit the complete atlas in batches and check legacy text slots against their MathJax outlines. This is an initial-frame test. It cannot certify every later value or pose.

## Design review

The historical build also emits Review.html with nine drafts. See [the curriculum plan](CURRICULUM.md) for what each one should communicate. The full atlas remains an inventory. The two sorting and permutation studies use editable JavaScript to emit looping SVG without runtime scripts. Run their source with Node. They are gallery experiments and add no compiler commands.

## Spring displacement

Matching dashed guides project the equilibrium and moving block centers onto a green double-headed dimension arrow. The label $x$ follows its midpoint. At equilibrium the arrow and label disappear. Drag the mass, use the arrow keys, or hold Shift for fine adjustment. Home or a double click on the mass returns it to equilibrium. The spring force acts at its attachment, the weight at the centroid and the normal reaction at the center of the contact surface. This is a manually positioned study of forces on a frictionless surface. The build also writes Spring.svg for standalone use.

## Mechanics reference check

Run `node gallery/publish.cjs --mechanics` for the four compiled reference studies in `output/gallery/Mechanics.html`. Run `node --test gallery/test-mechanics-language.cjs` for the physical checks and `node gallery/check-mechanics.cjs` for offline gestures and source controls. These are review drafts. Keep the approved historical designs separate until the replacement compositions are accepted.

### Local symbol review

Run `node gallery/publish.cjs` and `node gallery/check-collection.cjs`. The latter checks the compiled posters, optical branches and plotted quantities alongside source identity and gestures. Run `node gallery/publish.cjs --optics` and `node gallery/check-optics.cjs` for the four-card interaction review.

Inspect each card with the heading hidden. Check that the input, reference and consequence can be distinguished at rest and during motion. The inventory flags absent symbols. It cannot decide whether a symbol explains a relationship. Keep exceptions explicit for shape-only studies and standard skeletal notation.

## Source atlas and review batches

The source inventory includes review work. Inclusion does not record approval.
Keep the historical approval list independent. See [coverage](COVERAGE.md)
for individual proposal IDs. Regenerate it with `node gallery/coverage.cjs --write`.

From the repository root, run these checks in order on the same checkout.

```sh
node gallery/coverage.cjs
node gallery/test-atlas.cjs
node gallery/test-relations.cjs
node gallery/test-constructions.cjs
node gallery/test-mechanics-language.cjs
node gallery/publish.cjs
node gallery/check-collection.cjs
node gallery/check-atlas.cjs
node gallery/check-spatial-labels.cjs
node gallery/check-zoom.cjs
```

The last four commands require the SDK's Playwright Chromium installation.
The first browser check compares the embedded SVG bytes against a fresh
compilation. The second visits every card offline at 375, 768 and 1120 CSS pixels,
opens the source, returns to the drawing, checks interval variants and
drags a handle in each new atlas study. It fails on detected initial label intersections or clipping.
The third checks the movement of projected MathJax labels during orbit. It cannot certify legibility at every
pose or distinguish every intentional contact. The fourth checks wheel zoom, drag after zoom on cards with a model handle, the 0.5× and 4× limits, and background reset on every interactive drawing. Nested canvases can magnify the drawing while the outer viewport stays fixed.

Use `--M`, `--F`, `--I`, or `--C` on the publisher for a batch of four
studies in mathematics, physics, engineering or computing. Append a batch
number for later groups, for example `--F2`. The drawing language remains
the source of all geometry. Changing the interval convention loads a new
compiled drawing at its starting pose.

## Scope of the examples

The [review index](REVIEW.md) links each source to its controls, symbols,
test and content fingerprint. See [measurements and limits](IMPROVEMENT-RESULTS.md)
for the scope of the checks. Regenerate the focused batches with these commands.

```sh
node gallery/publish.cjs --pilot
node gallery/publish.cjs --lists
node gallery/publish.cjs --discrete
node gallery/publish.cjs --trace
node gallery/publish.cjs --memory
node gallery/publish.cjs --trees
node gallery/publish.cjs --paths
node gallery/publish.cjs --cases
node gallery/test-traces.cjs
node gallery/check-dependencies.cjs
```

Binary search, pair sums, three-way partition and breadth-first distances
now recompute from a movable key, target, pivot or origin. The list drawings use each to lay out an edited dataset. The heap links a tree and array through extraction and sifting. The heap and insertion examples retain item identities across swaps. Some traces illustrate a specific order
of events. See the trace column before changing their inputs.

The Kepler example solves for the second eccentric anomaly by bisection
and fills both sectors using the sampled orbital arcs. The induction diagram
smooths the field boundary. Gear outlines show pitch and relative angular
speed, without modeling involute tooth contact. Spatial sections use
a finite mesh. The double pendulum integrates an ideal conservative system
for six seconds. Its test checks energy drift for both launches.

### Publication evidence and planar review

Run these commands from the repository root with the browser test environment enabled. The full evidence refresh runs the mathematical suites, checks the published source and SVG bytes, then opens the atlas offline at three widths and checks navigation and animation at two widths. The quick check compares the publication fingerprints and source records with the saved report. It does not rerun the suites.

```sh
node gallery/publish.cjs
node gallery/review-index.cjs --write
node gallery/review-evidence.cjs --write
node gallery/review-evidence.cjs
node gallery/check-intent-controls.cjs
node gallery/check-local-edits.cjs --references
node gallery/check-local-edits.cjs
node gallery/check-intent-browser.cjs
node gallery/publish.cjs --plane
node gallery/check-plane-browser.cjs
```

Open `output/gallery/Plane.html` to review four constructions. [Reading tasks](REVIEW.md) and [test evidence](EVIDENCE.md) stay outside the cards.

### Four linked constructions

The [reading sheet](RELATIONS-REVIEW.md) keeps questions outside the artwork.
Run these commands from the repository root with the browser environment enabled.

```sh
node gallery/publish.cjs --relations
node gallery/test-relations.cjs
node gallery/test-eigen-boundary.cjs
node gallery/check-eigen-browser.cjs
node gallery/check-relations.cjs
```
