# Ð-Draw website

[Home](https://tomasdelon.github.io/D-Draw/) · [Gallery](https://tomasdelon.github.io/D-Draw/#gallery) · [Playground](https://tomasdelon.github.io/D-Draw/#playground) · [Offline edition](https://tomasdelon.github.io/D-Draw/offline.zip)

Hover or focus a drawing and select `</>` to read its source. On touchscreens the button is always available. The program scrolls inside the same square. Escape or the picture button brings the drawing back. Choose **Edit** for a local change, or open the full program in the Playground.

Use the palette button to switch languages, set light or dark mode and adjust colors. The Playground keeps separate drafts for the French and US interval conventions in the current tab. Save a `.dd` file before reloading or changing the site language.

## Build from the repository root

Install the SDK development dependencies and browser engines as described in the [verification workflow](../.github/workflows/math-diagrams-sdk.yml). Run `node gallery/full.cjs` to build these local editions.

| Path under `output/gallery/` | Entry point |
| --- | --- |
| `D-Draw-Website.html` and `D-Draw-Web.html` | Self-contained website in English and Spanish respectively |
| `D-Draw-Gallery.html` and `D-Draw.html` | Same website starting on the gallery |
| `D-Draw-<iteration>.html` and `Novedades.html` | Only new drawings in the current batch |
| `site/` | Static files that load the font, compressed drawings and browser compiler on demand |

For a complete static distribution including Studio, the two companion atlases and the offline archive, follow the [staging steps](../docs/PRODUCTION-PLAN.md#gallery-deployment--recovered-02). The individual HTML files work directly from disk. The split build requires static hosting.

The inventory combines the scientific atlas, additional disciplines, standalone scenes, MathJax automata, verification drawings, mechanisms and editable Studio studies. Identical sources appear once. The MathJax set supersedes earlier automata drafts. Legacy lookup shortcuts, component libraries, hand-coded prototypes and private trials are excluded. The gallery is a browser for compiler examples, not a record of individual design approvals.

## Release verification

Run these checks against the generated files. Use the same Node version as the verification workflow for byte comparisons.

```sh
node checks/atlas-integrity.cjs
node gallery/check-full.cjs
node gallery/check-gestures.cjs output/gallery/D-Draw.html
node checks/atlas-editor.cjs
node checks/atlas-themes.cjs --all
node checks/atlas-website.cjs
node checks/latest.cjs
node checks/atlas-speed.cjs
```

The inventory report in `output/gallery/integrity.json` distinguishes identical artifacts from shared titles. The theme check compares SVG output from the shipped worker and the SDK. The website check exercises navigation, code panels, export, keyboard and touch interactions in Chromium, Firefox and WebKit. Set `DD_SITE` to the staging directory to repeat it against the packaged site.

Run `node checks/atlas-revisions.cjs --build` for the three revised studies without changing the last new-drawing batch. Use `node gallery/readme-media.cjs` with Chromium and FFmpeg to regenerate the README previews from the same scene sources.

# Scientific atlas

Run `node gallery/publish.cjs` for the smaller study collection. Open `output/gallery/Studies.html` in a recent browser with gzip DecompressionStream support. Everything needed at viewing time is in the file.

The top strip explains the dark profile. The section menu filters by discipline or by individual collection. Search matches source as well as titles. The only visible control in a tile is the source toggle at the upper right. Keep titles accessible through the tile name. Omit visible headings, legends, grids and numeric readouts inside drawings unless the author explicitly requests them or they are the object of study. The atlas unloads distant frames to bound playback overhead. Returning to a study after it unloads restores the initial pose.

## Selection

The publisher reads sources.json and the corresponding studies/<folder>/*.dd files, defaulting to review. Each card is compiled from its visible source, embedded into a portable revision and recovered before publication. Run `node gallery/check-collection.cjs` against the generated file to compare every payload and test representative mathematical invariants and gestures in Chromium. The source directive `liveMath()` asks the compiler to include interactive MathJax labels in the SVG. The official atlas does not supply a separate label renderer.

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

Run these commands from the repository root with the browser test environment enabled. The full evidence refresh runs the mathematical suites, checks the published source and SVG bytes, then opens the atlas offline at three widths and checks mouse navigation at two widths and standalone touch, keyboard and animation at three widths in both themes. The quick check compares the publication fingerprints and source records with the saved report. It does not rerun the suites.

```sh
node gallery/publish.cjs
node gallery/review-index.cjs --write
node gallery/review-evidence.cjs --write
node gallery/review-evidence.cjs
node gallery/check-intent-controls.cjs
node gallery/check-local-edits.cjs --references
node gallery/check-local-edits.cjs
node gallery/check-intent-browser.cjs
node gallery/check-touch-matrix.cjs
node gallery/check-circular-playback.cjs
node gallery/test-schedules.cjs
node gallery/publish.cjs --schedules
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

### Reading and interaction checks

[Review index](REVIEW.md) links each editable source to its intended reading. The second table gives a predicted observation, invariant and boundary case. Reviewers should record a discrepancy when the drawing cannot support the prediction. The table is a set of questions to investigate. It confers no approval. Each source needs one unique row in [reading-criteria.tsv](reading-criteria.tsv), keyed by its coverage ID or source ID. Use [reading-inputs.tsv](reading-inputs.tsv) for controls and visual conventions that cannot be read from a named point, tag or driver. Run `node gallery/review-index.cjs` to detect stale or missing records.

Open `output/gallery/Schedules.html` for the four examples of relational joins, transaction schedules, shared increments and logical clocks. Drag the highlighted row marker in the join, the second transaction, the second worker's read or the receive event. The reading tasks and their numerical checks stay outside the cards.

The full evidence run checks every standalone interactive document in Chromium using light and dark output at 375, 768 and 1120 CSS pixels. It tests keyboard zoom and reset, a two-finger pinch and every element marked with `data-handle`. It also checks that the inventory agrees with the published mouse run. For a focused rerun use `TOUCH_ONLY='^(C11-[BC]|C14-[BC])$' node gallery/check-touch-matrix.cjs`. A focused run cannot supply full release evidence. These are emulated inputs. Physical device behavior and native screen readers require separate review.

Run `node gallery/capture-references.cjs --check` to reproduce the twelve pinned PNG fingerprints. The [capture record](reference-captures.json) includes the browser version, platform, viewport, input hashes and gesture deltas. A different browser or font installation may rasterize differently. Inspect any differences before updating the record. The ordinary capture command writes the measured record into `output/gallery/references/capture.json` and leaves the pinned record intact.

For the script-free circular animation, run `MD_BROWSER=firefox node gallery/check-circular-playback.cjs` and repeat with `webkit`. Chromium is the default. The check loads the published tile and both standalone themes, then seeks through two cycles in each of the three viewport sizes.

### Keeping reading results across releases

A successful browser check supplies no reader verdict. Keep [human decisions](reading-decisions.json) separate from the generated evidence table. To identify a version, run `node gallery/review-evidence.cjs --fingerprints` and copy the matching record with its full source and SVG hashes. For a title-hidden reading, add `kind` equal to `reading`, the observed `status` (pass, partial, fail or inapplicable) and the reader's finding in `evidence`. Only a user's explicit decision on that version can supply a separate `user` record with status `approved` or `rejected`. The reader and the user may disagree.

Use one record per version and kind. Preserve old records when the drawing changes. Rebuilding the evidence restores matching decisions and leaves other versions unknown. The checker rejects missing evidence, duplicate decisions and partial hashes. It cannot authenticate who provided a decision. Run `node gallery/test-reading-decisions.cjs` to exercise these rules.

### Rechecking a small change

Save the verified publication before rebuilding, for example with `cp output/gallery/D-Draw.html output/prior.html`. Keep its matching EVIDENCE.md. After publication run `node gallery/review-evidence.cjs --write --changed-from output/prior.html` and then `node gallery/review-evidence.cjs`. This option repeats browser checks for changed interactive drawings and rechecks the full source inventory and mathematics. It requires the same HTML host, shared resources, order, metadata and animation. Use the full run if any of these or the test criteria change.

Run `node gallery/test-changed-cards.cjs` and `node gallery/test-navigation-evidence.cjs` to check the release filters. The independent boundary checks are `node gallery/test-spatial-boundaries.cjs`, `node gallery/test-applied-boundaries.cjs` and `node gallery/test-schedules.cjs`.

### Measuring input and paint

Run `node gallery/test-paint-trace.cjs` and then `node gallery/measure-interaction.cjs` on an otherwise idle machine. Open `output/gallery/performance.json` for the three repetitions per study. Keep the viewport, source hash, SVG hash, browser version and device fixed for comparisons.

The continuous gesture collects 48 animation frame callbacks without tracing. A separate gesture starts after reset. It sends 24 mouse moves with the button held, waits for each pose to settle and records browser input, handle changes and main-thread paint events. The paint samples exclude moves that left every handle in place. Compare their count as well as the times. Losing samples can otherwise make a broken control look faster. Use the SVG byte comparison in `node gallery/check-collection.cjs` to check that an optimization has preserved the compiled artwork.

The measured interval starts at the capturing pointer listener. It ends at the last same-thread paint completion after the changed pose in that isolated input window. The trace includes browser instrumentation overhead. It excludes device input latency before dispatch, GPU presentation and monitor scanout. Frame intervals come from a different gesture and should not be added to the paint timings.

### Glass surfaces during motion

Run `node gallery/publish.cjs --glass` to build the four-control review page in `output/gallery/Glass.html`. The seven affected gallery studies also include three camera-only examples.

Run `node sdk/test-shared-depth.cjs` for direct geometric checks. Rebuild Studio with `node sdk/scripts/studio-build.cjs` before `node checks/glass-orbit.cjs`. The latter compares the complete ordered SVG stage before and after the optimization in both themes. It checks old revision recovery in the SDK and Studio. The previous renderer is an equivalence reference. Analytical torus probes and `node checks/depth-pixels.cjs` provide separate checks.

Run `node gallery/measure-glass.cjs` without concurrent suites. The two versions alternate order over three rounds. Each gesture starts from a newly loaded figure and includes the first movements. The raw paint samples are in `output/gallery/glass.json`. These isolated movements serve a different purpose from continuous animation-frame measurements.

### Checking motion between poses

Run `node gallery/check-model-playback.cjs --models` in the offline Chromium environment to compare animated points and glyphs with the compiler sampler and exercise camera-only drawings. Without arguments the check runs eleven analysis studies. Pass individual source IDs to narrow the run. Use `node gallery/check-rotation.cjs` for script-free gear outlines, `node gallery/check-live-rotation.cjs` for direct manipulation and `node gallery/check-circular-playback.cjs` for the published circular velocity and acceleration drawing.

### Four drawings at a time

After verifying the publication, run `node gallery/review-pages.cjs` and open [Review.html](../output/gallery/Review.html). The source data and SVG bytes come directly from the verified atlas. The review host suppresses section titles. Use the left and right arrow keys on the page background or open a group by its fragment, for example `Review.html#12`. Click the margin first if a drawing has keyboard focus. The figure keeps its own controls. The document title reports progress.

Run `node gallery/check-review-pages.cjs` to exercise offline navigation, embedded SVGs, code toggles and narrow wrapping. A successful load never grants a reading decision or user approval.

For cross-engine circular motion, run `MD_BROWSER=firefox node gallery/check-circular-playback.cjs` and repeat with `webkit` and `chromium`. The test checks the observed SVG clock within 0.501 ms of each request before computing the expected pose.

### Checking label motion

Run `node gallery/check-motion-labels.cjs` to seek 49 poses per animated model export in Chromium. Pass one or more drawing IDs for a focused run. Each visible local glyph is checked against the outer SVG. Intersecting bounding boxes for fixed labels and pairs that intersect throughout the entire sweep fail the test. The report lists transitory crossings separately. The interactive starting pose is checked independently by `check-atlas.cjs`. Camera-only drawings and independent inputs beyond the timed path require separate gestures.

### Performance regression check

Run `node checks/atlas-speed.cjs` after the full build. Chromium intercepts
requests locally, scrolls through the selection, returns to the first drawings,
opens the full index and compiles a drawing. It checks document size, live
frame count, cached return navigation and loading the worker only on demand.
Pass a previous site directory to collect baseline measurements without
applying the new budgets. Frame intervals include the rendering cost on the
test machine. They are not measurements of Internet latency.

Publish the hashed `compiler-*.bin` alongside the hosted index. The editor
fetches that file on first compilation. Offline builds embed the worker.
While scrolling, new cards can show the same compiled SVG as a passive image.
The interactive document loads after scrolling settles. Leaving the viewport
releases its frame, so returning starts the drawing again. Source edits remain
available within the tab. The cache holds up to 12 MiB of decoded SVG blobs.
