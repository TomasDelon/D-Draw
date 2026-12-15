# Compiler and atlas review

The [plan](IMPROVEMENT-PLAN.md) is the baseline. The [review index](REVIEW.md) links 249 editable sources, reading tasks, available symbols, controls and tests. The 192 proposal briefs describe intended coverage. The 57 other entries have individual [review questions](reference-questions.tsv). Read the brief and the implementation separately. In particular M02-B now lets the reader change tolerance and derives the threshold. Prior approval of a visual reference does not approve any new version.

## Evidence by batch

| Source | Reader action and dependent result | Evidence and limits |
|---|---|---|
| F06-A | Change the near arc. The opposite arc uses a bracketed solve for equal time. The focus closes both fills. | Two shoelace areas checked against the ellipse integral, convergence from 64 to 128 segments and a solve at three eccentricities. The highlights encode a shared elapsed time. |
| M02-B | Change ε, then pick two indices in the alternating tail. N is derived. | For each integer tolerance 1 through 5, the first valid threshold is at most 8. The extrema occur at N and N+1 because the magnitudes decrease and signs alternate. The diameter is 4/N + 4/(N+1). Equality requires advancing again. Seven equality tests include distant indices. The drawing shows only 13 terms. Coincident handles can be separated with the keyboard. |
| C01-A | Change the key or step. Discarded halves follow the current comparison. | All 15 keys on the displayed row, including exterior misses. The public drawing was also checked at lengths 1, 2, 4, 6, 8 and 17 for termination, shrinkage and rendered cell count. The author must supply sorted values and set the key range to match them. |
| C02-C | Move through extraction, exchange and sift. Tree and array share one list. | Seven heaps cover a singleton, one remaining child, tied children, repeated maxima and two descents. The order list tracks identities through each exchange. Both sets of captions are compared with the list. The visible numerals alone cannot distinguish equal keys. The input must be a max heap. The tested layout spans one through seven entries under the model expansion budgets. |
| C02-A | Lift the final item, exchange it with larger neighbors, then lower it. | Six lists include a singleton, equal keys, a new minimum and an already sorted row. Identity follows the inserted item and ties retain their order. |
| C01-B, C02-B, I10-A, I08-C | Change a target, pivot or discrete input independently of the other control. | 19 targets and nine pivots include misses, duplicate values and empty partitions. See the SDK and touch checks for control behavior. |
| C05-A, C05-B, C05-C, C06-B | Inspect distance layers, competing routes, edge choices and transitions. | Four origins checked on a connected graph. C05-B compares two route costs. C05-C sorts weights and merges connected components. Its cost matches exhaustive spanning-tree enumeration in four weight configurations. This batch does not certify arbitrary disconnected graphs or arbitrary automata. |
| C03-B, C03-C, C13-B | Follow opening indices on the stack, the two list heads and the evicted page. | Three balanced words, both list chains at every step and two input streams. The cache has two slots. |
| C04-A, C04-B, C04-C, C07-A | Compare roots, shared prefixes, a promoted median and operator grouping. | Fixed layouts for selected structural changes. Four edits place the new key on either side of the promoted median. |
| C07-C, C08-C, I06-C | Move between nested scopes, trace matched letters and reverse the input across switching thresholds. | Two nested rectangles, two four-letter sequences and a two-threshold relay. |
| M07-C, M08-A, M16-B, M19-B | Follow permutation cycles, tile a rectangle, check mean coverage and rotate the objective. | Two orientations of the three-cycle, six rectangle tilings checked cell by cell, inclusive endpoints and four tied optima. The tile list must have exactly the required length. |

None of the 249 sources now calls `waypoint`. The [trace tests](test-traces.cjs) check mathematical properties after edits. Fixed examples such as a single tree rotation remain deliberately scoped. Removing a command alone cannot certify a construction.

Detailed dependency inspection covered 212 models with 215 variables. Every reported handle appeared in the dependency set and had an affected panel. The [focused checks](../sdk/test-intent-dependencies.cjs) include the tolerance witness, expanded lists and both support reactions. Dependencies are conservative across simultaneous updates.

## Reproduction

Run from the repository root with the local browser environment and SDK development dependencies installed.

```sh
node sdk/test-model-state.cjs
node sdk/test-intent-dependencies.cjs
node gallery/check-dependencies.cjs
node gallery/test-traces.cjs
node sdk/test-model-values.cjs
node sdk/test-model-each.cjs
node gallery/test-list-layout.cjs
node gallery/test-computed.cjs
node gallery/test-atlas.cjs
node gallery/test-relations.cjs
node gallery/test-constructions.cjs
node gallery/test-mechanics-language.cjs
node gallery/review-index.cjs
node gallery/publish.cjs
node gallery/check-collection.cjs
node gallery/check-atlas.cjs
node gallery/check-standalone.cjs --all
node gallery/check-spatial-labels.cjs
node gallery/capture-references.cjs
node sdk/scripts/studio-build.cjs
node gallery/check-computed.cjs
node gallery/test-author-trial.cjs
(cd sdk && npm run test:depth)
node checks/depth-pixels.cjs
node gallery/measure-interaction.cjs
```

- **Standalone symbols.** The 206 SVGs with embedded dd-mark references matched the gallery at time zero. Chromium compared 848 visible marks by reference and bounding box in SVG coordinates, with tolerance 0.1. The standalone viewport was 768 by 600 and the gallery width was 375. The other 43 entries use different representations and are outside that comparison. Playback must be synchronized before comparing animated labels.
- **Recovery.** All 249 published sources rebuilt and recovered through the compiler. The collection check matched the published bytes and ran 168 numerical checks and 16 gestures. The atlas suite sampled 174 studies at 21 phases per study. These are selected invariants.
- **Interaction.** The offline Studio comparison covers 26 sources in both themes and three SVG modes, with simulated tablet touch and reset on interactive output. The spatial label test uses pointer capture and 72 local movement events for each of five complete orbits. It checks visibility, stability relative to the projected anchor and return to the start.
- **Reference images.** The reference script records 12 standalone renders in output/gallery/references. Inspect the zero spring extension, rolling contact, coincident inputs and aligned Gaussian centers. At rolling contact the rim velocity must vanish. At equilibrium the spring should have neither a force arrow nor a nonzero dimension.
- **Authoring.** Terra Low used 123, 175 and 123 bytes on the three originals. Luna Low used 121, 165 and 124. Each edit retained its original byte count. Terra compiled all three. Luna used choice for the first axis, which originally failed on the third brief and its edit. Accepting that spelling fixed both without changing the submissions. All 12 now pass source recovery, sampled numerical checks, keyboard movement and reset. This is a replay after one compiler correction. The authors did not independently grade visual quality.

## Remaining scope

The compiler routes model statements by the outer operation and inline display calls and protects literal tag symbols during driver substitution. A unified typed parser, complete public dependency inspection, certified isolation of arbitrary roots and a single visibility implementation across all renderers are still open. Root finding assumes continuity and checks 32 subintervals for competing roots before bisection. The diagnostic suite includes endpoint-plus-interior roots and multiple sign changes. Nearby roots and unsampled tangencies can escape detection. Discrete interaction is bounded to three axes and 512 poses in a single planar panel. Playback sweeps the primary axis.

A full title-hidden human review, per-version user approval, manual classification of every exceptional pose and a full device, theme and animation matrix remain open. The browser checks test visible marks at rest separately from moving labels. They cannot establish that an unfamiliar reader understands a drawing.

## Performance and publication

The trace pass rechecked 18 cards at both widths, including all 16 reviewed sources. All 249 cards passed at 1120 and 375 CSS pixels. Seven SVGs changed when separating integer labels from the earlier screen label runtime. Those seven were checked again at both widths, along with all five orbit checks and full source reproduction.

The final measurement used linux arm64 and headless Chromium 149.0.7827.0 after stopping concurrent suites. Each row gives the range over three runs. Cold compile includes SDK loading in a fresh Node process. The frame intervals are measured with requestAnimationFrame after synthetic motion. Dispatch to frame is a proxy for responsiveness and excludes display presentation. No mesh resolution changes during drag.

| ID | SVG bytes | Cold ms | Median frame ms | p95 frame ms | p95 dispatch to frame ms |
|---|---|---|---|---|---|
| spring | 798083 | 224.6–232.1 | 16.6–16.7 | 16.9–17.0 | 16.9–17.0 |
| F07-C | 272211 | 263.1–266.4 | 16.7–16.7 | 16.8–16.9 | 16.8–16.9 |
| M12-A | 110086 | 125.5–131.1 | 16.6–16.6 | 17.6–17.9 | 18.1–19.7 |
| M12-C | 160875 | 152.3–159.0 | 16.3–16.6 | 19.8–20.9 | 19.8–25.1 |
| C01-A | 61411 | 160.4–168.9 | 16.7–16.7 | 16.9–17.0 | 16.9–17.0 |

The reference targets are a 16.7 ms median and 33.3 ms p95. Earlier concurrent measurements of the linked torus M12-C reached 121 ms p95 in one trial and 25–46 ms in a different three-run set. Timing is sensitive to competing work. The isolated run cannot establish the same performance under load or on a physical phone.

## Incremental rendering and linked panels

The session reuses the fitted renderer for phase changes. For source edits, initial object reuse follows actual object lookups including a named circle rim. An unrelated symbol spelling no longer counts as a reference. A changed source still rebuilds the frame schedule and fitting. A one-entry depth cache reuses fixed camera mesh paths only for one spatial viewport, with no inset or orbit. Changing any occluder invalidates that group. The compiler cache is not serialized into the interactive SVG.

At M12-C phases 0.13 and 0.37 the second panel previously used a different offset depending on seek history. The depth wrapper projects one panel at a time and numbered the sole local viewport zero. Both pinned labels now retain the authored offset of (17, −16). This was the only SVG payload change across the 249 cards relative to 1d15387. The interactive, animated and static historical revisions recovered in Node and offline Studio. A burst of 100 pointer moves followed by release in the same frame reached the same final pose as a single move. Both labels retained their offsets after reset.

The session check compares seven seeks including a repeated seek for each of 212 model drawings against fresh public SDK samples. It passed all 1,484 comparisons. The five browser orbit checks, two viewport checks for M12-C, default SDK tests, depth tests, revision and foundation suites passed. These checks cover selected poses, not all continuous inputs.

### Time to sample an existing model

Each cell gives the range of median milliseconds across three paired Node runs on Linux arm64. The second pair reversed run order. Each run excludes the initial pose and measures six subsequent samples. Both paths use the same SDK and sources. All seven SVG hashes agreed in every pair. This measures SDK generation time, not browser frame time, fresh process startup or arbitrary source edits.

| Source | New session per position | Retained session |
|---|---:|---:|
| spring | 28.08–29.47 | 0.85–0.89 |
| moving-load | 20.99–22.54 | 0.68–0.73 |
| F06-A | 38.01–39.98 | 1.17–1.23 |
| M02-B | 6.76–7.09 | 0.29–0.31 |
| C05-C | 11.56–12.17 | 0.23–0.24 |
| C08-C | 8.13–8.23 | 0.12–0.13 |
| M12-C | 24.73–25.45 | 7.04–8.86 |

```sh
node gallery/check-session.cjs
node gallery/check-panel-offsets.cjs
node sdk/scripts/studio-build.cjs
node gallery/check-panel-browser.cjs
node gallery/measure-session.cjs --fresh
node gallery/measure-session.cjs
```

## Reference review and publication evidence

[Publication evidence](EVIDENCE.md) separates byte reproduction, mathematical checks, pointer tests, layout probes, reading and approval. The fingerprints refer to the uncompressed SVG and the source embedded in the HTML. Unknown reading and approval cells make no claim about a reader or a different revision. The math links identify selected checks, including tests of the source equations. They do not certify every rendered detail or all states between samples.

The height in `triangle-altitude` previously stopped before either end of the base. Its apex can now travel from −5 to 5 over a base from −3 to 3. The dashed extension reaches the nearer endpoint only outside the base. Node checks both endpoint coincidences. Chromium checks the projection, extension and angle marker during a drag through both exterior regions and back at 375 and 1120 px. This additional browser check uses the four-card page and is separate from the atlas gesture count.

In `pythagorean-squares`, each directed side generates its own exterior square. Tests change the legs to (2,5) and (5,5) in addition to the original (4,3), then check orientation, perpendicularity, length and area. The other two cards retain their constructions. Tests compare signed areas under the shear and check midpoints and opposite sides in Varignon’s parallelogram.

The reference suites cover planar constructions, projected spatial geometry, applied studies and additional model examples. Spatial coordinate checks do not test occlusion. A finite number of motion samples cannot establish global continuity.

[Wheel zoom](check-zoom.cjs) passed on all 248 interactive cards at 375 and 1120 CSS pixels in offline Chromium. The check measures the active canvas transform because the outer viewBox can remain fixed. At both widths every interactive card enlarged under a wheel gesture, reached 4× and 0.5× and returned to 1×. Saturation uses scripted wheel events. Reset dispatches a double click on a hit-tested background at minimum scale. On the 202 cards exposing a model handle, a mouse drag moved the first handle after enlargement and preserved zoom. The check does not exercise every handle, every background position or physical touch.

Five previously static cards now use the compiler's interactive output with unchanged drawing sources. The [orbit check](check-space-orbit.cjs) first failed on the oblique sphere section. It now verifies rotation and a stable released pose in all four space() drawings, including the cube diagonal, spatial projection and sliding plane. The [animation check](check-circular-playback.cjs) seeks to 193 positions spanning two cycles at each width. It checks the circular position within a chord error bound, both arrows' origins, tangent velocity, inward acceleration and repeat agreement.

The publication checks covered 249 cards at 375, 768 and 1120 CSS pixels. For the format change, the checks were rerun on the five changed cards at all three widths and the five navigation cases at both widths. The other 244 published rows matched the previous run exactly. The evidence table merges results by drawing ID and distinguishes zoom, handle motion and playback. The full refresh runs these checks on the collection from scratch.

The full standalone comparison again matched 848 marks in 206 SVGs. Run `node gallery/check-standalone.cjs --all` after rebuilding the atlas.

## Dependency checks for simultaneous updates

`advance(1,set(a,u),set(b,b+1))` used to mark both values as dependent on u. Inspection now follows each update separately. For `set(b,a)`, b only receives the new dependency on the following round. An earlier point keeps the inputs it read even when the value is overwritten later. This affects inspection only. The SVG evaluator already applied simultaneous writes.

Run `node --test sdk/test-intent*.cjs`, `node gallery/check-dependencies.cjs` and `node gallery/check-dependency-edits.cjs`. The latter changes authored non-clock driver initial values to their endpoints, leaving the other drivers alone. It compares expanded objects and values at the authored initial pose. A phase-zero sample can instead select the start of playback. The run covered 401 endpoint edits and 3,360 changed object or value observations. Every observed change had a reported dependency. Endpoints cannot detect all interior effects. Computed iteration counts and list updates can overestimate dependencies.

## Split surface visibility

The earlier split renderer drew a polygonal shell but queried an ideal glass sphere for points and curves. At resolution 4 the point (0.36, 0.91, 0) fell outside the visible octagon and was incorrectly marked rear. A second issue appeared at resolution 5, where nearly collapsed triangles at a pole could send a pivot down its own partition branch. The current partition ignores numerically collapsed triangles, keeps the pivot in its own plane and bisects large groups before using facet planes. Existing work and fragment limits still apply.

The [depth checks](../sdk/test-split-visibility.cjs) compare the projected equator against regular polygon support lines at three resolutions from above and below. A tilted plane and a sphere provide independent samples of three possible layer orders. The test deliberately skips rays too close to the theoretical shell to infer depth from its inner and outer bounds. A resolution sweep checks that bounded work still permits the tested scenes. The [browser check](../checks/split-visibility.cjs) compares the ordered shapes after a pointer release to a fresh still at the corresponding angles in both themes. Rebuild Studio first. Both SDK and Studio recovered a pre-change revision in each SVG mode.

The portable renderer keeps exact mesh vertices, indexed locally per pose. In the interactive dark volume example this cut the SVG from 1,259,706 to 1,037,564 bytes and gzip from 155,906 to 140,792 bytes. Full precision without indexing used 2,236,498 bytes. Only volume changed in the 249-card build. A two-width pointer test exercises its radius and camera independently. These results apply to the model split renderer. They do not establish visibility in arbitrary dense meshes or other projection engines.

```sh
node sdk/scripts/studio-build.cjs
node checks/split-visibility.cjs
node sdk/test-split-visibility.cjs
(cd sdk && npm run test:depth)
node gallery/publish.cjs --relations
node gallery/check-relations.cjs
```

## Four linked constructions and compiler diagnostics

The [reading sheet](RELATIONS-REVIEW.md) records the free variable, consequence and boundary case for each of the four drawings. The eigenvector example used to stop at u=0.85, where both eigenvalues are positive. The control now reaches u=1.75. The browser check drags through reversal and steps back by keyboard to the collapsed image at u=1. At that pose the grid is a line and the zero image has no arrowhead. The next step restores the upward arrow. Reset restores the initial pose. Only the eigenvector SVG changed in this publication.

The relation checks also compare the Gaussian product peak, the footprint of the solid and pairs of arguments across the uniform continuity interval. The review questions now distinguish a sliding section from a change of orientation, and a radius control from its dependent height.

The compiler shares operation metadata for driver routing, presentation actions and point annotations. The [offline check](../checks/model-calls.cjs) compares six exported SVGs and six structured errors between Node and Studio. A missing point and an argument of the wrong type have distinct diagnoses. A spelling correction is proposed only when one candidate compiles the entire static source. The check covers named and inline vectors and lighting on a surface. A shared table does not yet cover the signatures of every numerical operation.

```sh
node gallery/test-eigen-boundary.cjs
node gallery/test-relations.cjs
node gallery/check-eigen-browser.cjs
node gallery/check-relations.cjs
node sdk/test-model-calls.cjs
node sdk/scripts/studio-build.cjs
node checks/model-calls.cjs
```

## Inspecting controls across the atlas

The earlier inspector rejected 19 sources and described locked elliptical motion as two independent coordinates. The [control audit](check-intent-controls.cjs) now exercises 249 sources across ten reported families. It checks finite initial values and declared bounds, graph states against public samples, references to lab observables and named moving spatial points. A separate model audit covered 212 sources with 215 variables. In 401 endpoint edits all 3,360 changed values and objects appeared in the reported dependencies. This checks for missing dependencies at those endpoints. It does not exclude extra entries or guarantee coverage at intermediate poses.

The [offline browser check](check-intent-browser.cjs) verifies 18 graph positions including wraparound, 12 selectable molecular keys in all three views, and 10 initial lab quantities at each of 375 and 1120 CSS pixels. It compares available lab handle actions with the runtime snapshot. It does not drag every lab control. The [authoring reference](../sdk/skills/math-diagrams/references/intent.md) distinguishes read-only inventories, world coordinates, view changes and editable arguments.

```sh
node sdk/test-intent-controls.cjs
node sdk/test-package.cjs
node gallery/check-intent-controls.cjs
node gallery/check-intent-browser.cjs
node gallery/check-dependencies.cjs
node gallery/check-dependency-edits.cjs
```

## Editing published source copies

The [local edit check](check-local-edits.cjs) creates a private dark revision of each published source in its assigned format. It edits one or more related arguments, an automaton word, or an authored identifier. It verifies ancestry, the edited source, portable recovery and byte-exact undo. Run with `--references` for the 46 explicit cases, or without arguments to include 203 changes of the first control to an endpoint.

The first run passed 247 of 249. C02-B derives its step from the data length, so the test now changes the independent pivot. The compiler also missed a numeric scale inside a styled vector expression. The input index now follows nested styled calls and preserves empty argument positions. In particular, changing the incident angle in `optics(1.5,,37,60,1)` preserves the default second medium and the maximum angle.

The test checks selected mathematical consequences including a projected coordinate, torus radii, a slope, a cube diagonal, total internal reflection and automaton acceptance. The remaining cases verify the requested source or initial state and recovery. Byte differences do not measure visual quality. The published sources and SVGs remain unchanged. The SDK package check also runs inspection, patching and undo through the offline CLI.

The final run passed all 249 across ten families. Of these, 248 produced different SVG bytes. Renaming C10 to C11 in the skeletal fused-rings study changed the source while preserving its drawing, as expected for a hidden identifier. The SDK default suite, 40 focused tests and all 249 publication evidence comparisons passed.

## Data, concurrency and logical time

The [four-source batch](publish.cjs) uses existing compiler operations. The two former schedule pictures had essentially the same geometry, and the relational join had no visible key values. All teaching marks belong to the D Draw sources. No card needs a prose caption or an external parameter control.

| Source | Reading to test | Independent check |
| --- | --- | --- |
| [C11-B](studies/atlas/C11-B.dd) | Distinguish the row subscript from the numeric key. Change the lower-right key. | Four choices of left keys and two settings of the right key. Compare each endpoint and total multiplicity against a pairwise join, including no matches. |
| [C11-C](studies/atlas/C11-C.dd) | Follow the downward time axis. A credit of four disappears if the debit of three uses a stale balance. | Sort the drawn events by time and replay the two local reads and writes for three initial balances. Starting at ten yields eleven or seven. |
| [C14-B](studies/atlas/C14-B.dd) | Arrows leave shared storage for reads and return for writes. Move the lower increment past the first write. | Derive the ordering from the event coordinates. The final count increases by either one or two for each of three starting counts. |
| [C14-C](studies/atlas/C14-C.dd) | Move the receive event along the lower lane. | At three arrival positions and three edited sender timestamps, check the later clock plus one and its successor. At the earliest arrival the send event now lies strictly to the left of the receiver. |

The [schedule tests](test-schedules.cjs) check these cases. The drawings illustrate a fixed number of rows, workers and events. They do not model transaction isolation policies or provide a general concurrency simulator. Review the four without titles before inferring pedagogical success.

## Review criteria and reproducible captures

[Reading criteria](REVIEW.md#reading-criteria) cover all 249 sources. The index rejects a missing, repeated or orphaned criterion. A separate inventory supplies 34 reference studies whose editable quantities or local marks could not all be inferred from named tags and drivers. A boundary is a proposed test. Some boundaries require editing the source or checking an unsupported case. They are not 249 certificates of correctness.

The [reference check](capture-references.cjs) reproduced twelve earlier PNGs byte for byte in Chromium 149.0.7827.0 on Linux arm64. The four poses at rest, four degenerate inputs and four drag results now have pinned source hashes, gesture deltas and PNG hashes. [The evidence table](EVIDENCE.md) separates source, mathematical checks, interaction, layout, reader comprehension and user approval. A source change or SVG change invalidates both human verdicts for that version. No decisions were inferred from the automated checks.

## Boundary probes beyond the default pose

The [spatial tests](test-spatial-boundaries.cjs) sample 65 phases of the cone, saddle and twisted surface studies and 69 torus positions including four seam probes. Cone sections are finite at heights ±2. The upper branch is truncated above k = 0.75 and the lower branch above k = 1.25. The measured maximum cone radial error was 0.00761 rounded up. The maximum saddle height residual was below 0.00511. These sections interpolate a mesh.

The [applied tests](test-applied-boundaries.cjs) exposed an overhang of half a volume unit on the upper edge of F13-B in either direction. Moving the tail when the arrow reverses keeps both endpoints inside the cycle. Check signed work separately. The same suite checks tension and zero arrows, inelastic momentum and kinetic loss, bridge currents, and the sign of the induced current against changing overlap. F11-C uses a smoothed transition. Its tails need not vanish exactly outside the edges.

## Standalone navigation and playback

The [touch matrix](check-touch-matrix.cjs) covered 248 interactive SVGs in light and dark at widths 375, 768 and 1120. This gives 1,488 combinations in headless Chromium. In each configuration 202 drawings exposed 211 model handles. All 1,266 handle trials moved by touch after pinch, retained zoom, reset, moved by keyboard and reset again. Pinch left the handle positions unchanged. The other 46 interactive drawings were checked for keyboard zoom, reset and pinch only. This is touch emulation, with no physical device testing.

Short fixed drags could not distinguish a stuck control from two widely spaced choices. That happened on I12-C, M20-C, C03-A, C11-B, C11-C, C14-A, C14-B and the second handle of I10-A. The test now pinches close to the control and can continue to the viewport edges before reporting a stationary control. The drawings did not require a change to their interaction code.

The sole script-free animation passed the circular playback check in Chromium, Firefox and WebKit. Each engine covered the dark publication and two standalone themes at all three widths, for 27 configurations with 193 seeks over two cycles each. Seeking verifies sampled poses and loop agreement. It does not measure continuous playback latency.

After the four schedule changes and the cycle fix, the [standalone comparison](check-standalone.cjs) matched 855 local marks across 206 SVGs against the gallery. The other 43 drawings are outside this glyph check. All 249 [local edits](check-local-edits.cjs) passed again, including recovery and undo. The fused-ring rename still preserved the artwork.

## Drafting calls and compilation cost

The [call registry](../sdk/model-calls.cjs) now supplies required parameter types for sixteen drafting operations, with optional arguments for four of them. The compiler uses the registry for dispatch and diagnostic locations. The standalone two-control evaluator retains its own validation for byte compatibility. Named and inline calls can locate a missing point, distinguish a vector from a point, and identify an invalid interval convention at the fourth argument. A returned list of suggested conventions is a copy. Editing a diagnostic cannot change the accepted language. Operations outside the registry can still fall back to a general drawing error.

The [SDK checks](../sdk/test-model-calls.cjs) cover these examples. The [offline Studio comparison](../checks/model-calls.cjs) checks eight exports and nine invalid programs against the SDK. No lesson-specific operation was added.

A CPU profile of five passes over the reference drawings identified module loading and repeated coordinate serialization among the costs. The compiler now routes registered marks and annotations directly. Other extensions load in the original order up to the first match. Only handlers persist across drawings. The compiler rounds a private copy of playback geometry, skips rounding integers, and serializes the starting network layer once for comparison across poses. The copy trades transient allocation for less work during serialization. Peak memory has not been measured.

### Measuring paint independently of frame callbacks

[Paired measurements](paint-measurements.json), [reproduction instructions](README.md#measuring-input-and-paint) and the [trace checks](test-paint-trace.cjs) document the two gestures. Tests reject missing input, overlapping windows, stationary runs and missing paint after movement. Earlier paints, nested durations and unrelated threads do not contribute additional latency. The end of paint is the end of recorded main-thread drawing work. Physical screen latency remains unmeasured.

Three trials on linux arm64 with Node v24.24.0 and headless Chromium 149.0.7827.0 at 720 × 540. The first compilation column uses the pre-change compiler at 5f47993 with the same two gestures. Compile times include loading the SDK in a fresh process. Times are milliseconds. Each range covers three trials.

| Study | SVG bytes | Cold before | Cold after | Frame median | Frame p95 | Changed moves per 24 | Paint median | Paint p95 |
|---|---|---|---|---|---|---|---|---|
| spring | 798083 | 230.30–234.95 | 198.56–199.43 | 16.70–16.70 | 16.90–16.90 | 17 | 1.63–1.70 | 15.90–16.01 |
| F07-C | 272211 | 261.70–273.05 | 234.57–241.19 | 16.60–16.70 | 16.80–17.00 | 22 | 1.36–1.38 | 1.52–1.55 |
| M12-A | 110086 | 131.57–134.67 | 125.83–129.97 | 16.60–16.70 | 17.70–18.50 | 24 | 4.50–4.76 | 16.91–16.97 |
| M12-C | 160873 | 151.02–153.21 | 148.55–155.52 | 16.60–16.70 | 20.50–21.40 | 24 | 9.19–11.10 | 16.87–16.97 |
| C01-A | 61411 | 167.70–175.73 | 155.88–164.82 | 16.70–16.70 | 16.90–17.00 | 8 | 1.10–1.17 | 1.26–1.30 |

The median cold compilation time decreased by 14.4% for the spring, 11.8% for the double pendulum and 6.8% for binary search. The smaller changes on both spatial drawings fall within or near the observed timing spread. The compiler changes preserve the interactive SVG program, so these measurements do not imply faster rotation. The linked torus remained the slowest to paint. A development trial recorded its paint p95 as high as 32.55 ms. In binary search only eight of 24 pointer movements changed the chosen step. Its p95 therefore represents the maximum of a small sample.

The first diagnostic refactor changed the standalone evaluator embedded in `uniform`. A compiler-only reference would have prevented the controls from updating offline. The final implementation enriches errors outside that evaluator. The [gallery check](check-atlas.cjs) now moves each input separately under both French and US interval conventions. It verifies the direction of change in the corresponding output, the other pair's fixed coordinates and exact reset at 375, 768 and 1120 px.

The final build reproduced all 249 gallery SVGs byte for byte. All 168 collection probes and 16 gestures passed. The 26 computed studies matched offline Studio in both themes and three formats. The standalone touch check for `uniform` moved and reset both handles in both themes at all three widths. The twelve original and edited Terra and Luna submissions passed on replay.

## Sharing projected glass geometry

The [interactive glass stage](../sdk/model-glass-stage.cjs) uses a [single projection index](../sdk/model-shared-depth.cjs) for surface winding, edges, points and overlaid curves. Fill winding keeps the raw projected positions. Edge joins use canonical seam vertices and a depth tolerance of 0.000001. Point and curve tests keep the original perpendicular tolerance of 0.0004 SVG units. Keeping these conventions distinct prevents a superficially harmless rounding change from moving an intersection across a silhouette.

A single spatial panel can reuse its projection while an independent point moves. A camera change, a new viewport array, a different mesh name or new face data invalidates the cached result. Multiple spatial panels rebuild independently. The optimization requires the same polygonal occluders throughout both passes. Analytic spheres, mixed materials, explicit partitions and staged surfaces keep the existing renderer. Static and animated output also keep their existing paths.

The [geometric comparison](../sdk/test-shared-depth.cjs) exercises 98 camera and mesh combinations. It checks the number of projected vertices, winding, both edge paths, dash runs and hidden points. Independent axial probes view a torus from four directions and distinguish the hole from the two occluded intervals. The [browser comparison](../checks/glass-orbit.cjs) matched the full ordered stage in 328 sampled frames across seven cards and two themes. It covered a full orbit, release and Home on all seven, plus control drags on the four with handles. Studio and the SDK recovered all 14 earlier interactive revisions. The depth suite, 64 pixel checks and split visibility tests passed separately.

[Three alternating trials](glass-measurements.json) used offline Chromium at 720 × 540. Times below are the median of the three per-run medians from pointer dispatch to paint completion in milliseconds. Each orbit changed all 24 poses. Handle motion changed 18 poses on the torus and 22 on the twisted strip per run, in both versions.

| Drawing | Orbit before | Orbit after | Handle before | Handle after | SVG bytes before | SVG bytes after |
|---|---:|---:|---:|---:|---:|---:|
| M12-C linked torus | 11.513 | 10.381 | 7.051 | 2.205 | 160873 | 153262 |
| M12-A twisted strip | 5.151 | 3.704 | 7.468 | 1.684 | 110086 | 102475 |

The first two torus moves remained slow on fresh loads. Orbit p95 reached 33.55 ms before and 33.57 ms after, slightly above 33.3 ms. This measurement includes first-use work excluded by a warm gesture. It does not show a reduction in the worst delays. The seven uncompressed SVGs each lost 7,611 bytes of executable code while retaining the same initial artwork. Identical paths do not establish mathematical correctness for arbitrary scenes.

All 249 sources compiled and recovered. The publisher identified exactly seven changed interactive programs. The scoped release check repeated layout, zoom and touch for those seven, verified the other payloads against the prior snapshot, and repeated source and mathematics checks on the full collection. Five spatial label orbits and all 249 private edits, portable recoveries and undos passed.

## Title-hidden pilot review

Two independent AI readers each saw only four unnamed initial captures, recorded predictions and then saw four alternate poses. One read the original version at 5e1c08b and a different reader saw the revision. The readers differed, so this comparison cannot isolate the effect of the edits. Neither review counts as human approval.

| Drawing | First reading | Revision and second reading | Remaining ambiguity |
|---|---|---|---|
| C02-C | A pending 9 might be inserted into a min-heap. Seeing 2 and 7 swap did not explain why. | Start with the intact max-heap. Gold follows the maximum and blue follows its replacement in both representations. The second reader predicted removal, exchange and sift, including the singleton exception. | The detached item represents extraction. One removal alone does not demonstrate a complete sort. |
| F06-A | Both sectors suggested equal times. The movable quantity was unclear. | Put the same τ inside both swept sectors. The second reader recognized equal durations and the circular limit. | Changing the duration was apparent only in the second pose. τ is small on a narrow card. |
| C01-A | The missing 8 was understood but the crossed endpoints were hard to distinguish. | Separate the endpoint labels on an empty range. Both readers identified the unsuccessful search. | The pointer into the gap also suggests the insertion position, which is correct for this sorted list. |
| M02-B | N looked selectable. Coincident indices obscured the subscripts. | Keep N in ink, place both tags beyond the extrema and separate equal selections. The second reader correctly predicted that reducing ε moves N right. | The dashed axis can suggest a known limit. The limit is zero here, but it does not enter the threshold calculation. |

The old span from −ε/2 to ε/2 contained all five displayed tails. At ε = 1, 2 and 4 its upper tip coincided with the maximum. A test requiring strict clearance there failed, even though the diameter test was correct. A change of tolerance reveals the distinction. At ε = 1.1 the first valid threshold is 7. Its minimum −4/7 lies below −0.55 even though 4/7 + 4/8 is less than 1.1. The revised span starts at the actual minimum and reaches the minimum plus ε. The two horizontal lines still represent the actual minimum and maximum. The strict comparison uses their difference.

Run the capture script in the revised checkout. Pass before to render the original sources from local Git history. The captures use a 420 px wide offline Chromium viewport. Each record contains hashes of the source, interactive SVG and PNG. Alternate captures change the initial values in source, independently of gesture verification.

```sh
node gallery/capture-reading.cjs after
node gallery/test-reading.cjs
node gallery/test-list-layout.cjs
node gallery/test-computed.cjs
node gallery/check-computed.cjs F06-A M02-B C01-A C02-C
```

Use `node gallery/capture-reading.cjs before` for the older version. The original heap moves from exchange to sift. The revision moves from the initial heap to exchange.

### Authoring examples

The original [Terra and Luna trials](test-author-trial.cjs) stay frozen. At 420 px all four root drawings put P against the point or curve. All four running totals showed an isolated zero before the first step, with no summands. The four segment drawings showed distinct endpoints but did not show their allowed positions. These are compiler exercises, unsuitable as finished cards.

The [authoring guide](../sdk/skills/math-diagrams/references/composition.md#derived-values-and-finite-states) now uses a screen offset and projections, an explicit prefix with its data, and two rows of legal positions. Run `node gallery/test-author-trial.cjs --capture` for the twelve originals and edits. Run `node gallery/test-reading-guide.cjs` for the three revised teaching examples, their five sampled states each and initial screenshots. These examples were inspected directly. See [the follow-up trial](#transfer-with-the-revised-guide) for results.

## Analysis and convolution

Nine revised sources use the same public compiler as the rest of the atlas. The Cauchy and Gaussian studies were rechecked without changing them. The scoped release rebuilt 249 sources and repeated layout and navigation checks for the nine changed cards. Offline Studio and the SDK agreed for all eleven studies and two earlier two-control drawings, in both themes and the three SVG formats. Chromium exercised tablet touch and reset. The standalone comparison covered 859 local marks on 206 drawings. All 249 local source edits, recoveries and undos passed.

- M01-A through C. Move the bound labels away from their own branches. The jump uses one piecewise definition. The two comparison points evaluate its expressions on their declared domains, and both limiting endpoints remain open. For the removable hole the separate value paints last, so coincidence fills the hole.
- M02-A through C. Keep each previous division in the square. A leader identifies the positive remainder even at one thirty-second. On the alternating series, the two sums have distinct index labels and the arrow runs from the earlier term to the later one. All six states preserve strict bracketing. At card size, adjacent markers can still touch near the limit.
- M03-A through C. Endpoint and tangency labels move with fixed offsets. The interior derivative, equal endpoint heights and Taylor coefficients are checked separately. For narrow intervals the difference between the secant and tangent may be subpixel.
- Rectangular convolution identifies the integration variable, translated factor and output. At both touching positions the overlap polygon disappears. The Gaussian fill follows the product. Across 81 shifts its shoelace area differed from the analytic integral over the full real line by at most 3.70 × 10⁻⁸. This compares polygon coordinates in model units. Pixel antialiasing and the infinite tails outside the window are separate issues.

Run `node gallery/test-analysis-reading.cjs` for the geometry and `node gallery/check-analysis-reading.cjs` for the 375 px symbol checks. Run `node gallery/check-computed.cjs M01-A M01-B M01-C M02-A M02-B M02-C M03-A M03-B M03-C convolution product uniform I13-B` after rebuilding Studio. The extended tag syntax keeps the two earlier two-control artifacts byte-identical.

## Cycles between poses

The first playback sweep exposed chord interpolation in `meshing-gears`, `slider-crank` and `velocity-and-acceleration-in-circular-motion`. The gear discrepancy reached about 0.63 SVG units. The sources now request 288, 192 and 192 samples respectively. The two mechanisms expose a point on the part making one revolution. The earlier published inputs still generate their recorded SVG bytes.

[Offline playback](check-model-playback.cjs) checked 148,963 point and glyph positions across 206 timed model sources against direct samples, with a tolerance of 0.04 SVG units. The other six model sources passed a camera drag and release. This comparison checks interpolation against the compiler. It cannot certify the underlying equations or every path between samples.

[Gear playback](check-rotation.cjs) checked 577 poses in both themes with a maximum sampled outline error below 0.00275 SVG units. [Direct manipulation](check-live-rotation.cjs) checks the gear vertices, crank linkage, release, keyboard and reset. The circular-motion check seeks 769 positions over two turns. See [reproduction commands](README.md#checking-motion-between-poses).

Dark SVG bytes for the same final sources with only the cycle argument changed. Each pair gives raw and gzip sizes.

| Source | Format | Default | Explicit sampling |
|---|---|---:|---:|
| Gears | Interactive | 1,141,449 / 294,785 | 228,824 / 39,254 |
| Gears | Animated | 684,254 / 33,512 | 75,429 / 22,507 |
| Crank | Interactive | 193,468 / 23,523 | 193,468 / 23,523 |
| Crank | Animated | 24,630 / 5,950 | 57,838 / 11,615 |
| Circular motion | Animated | 22,737 / 7,443 | 51,882 / 17,725 |

Uniform rotation permits one shared outline for a gear. Extra samples cost bytes for the crank and circular motion. The published crank uses interactive output. These measurements cover the three inputs only.

## Transfer with the revised guide

Terra Low and Luna Low independently received the same three new requests and one edit each. Both could read the composition guide. Neither ran the compiler before submission. These are near-transfer tasks similar to guide examples. The [frozen inputs](trials) include the failed submissions. Run `node gallery/test-guide-transfer.cjs` to reproduce compiler outcomes, numerical probes, recovery, pointer drags, Home resets and screenshots under `output/guide-transfer`.

| Task and edit | Terra first / edit bytes | Luna first / edit bytes | Luna after one correction |
|---|---:|---:|---:|
| Invert the positive square at height 4 then 6 | 362 / 362 | 261 / 261 | unchanged |
| Prefix of 3, 1, 2 then 3, 4, 2 | 369 / 369 | 241 / 241 | 334 / 334 |
| Separate rows with second endpoint at 2 then 3 | 266 / 266 | 258 / 258 | 256 / 256 |

Terra compiled 6 of 6 with zero corrections. Luna compiled 2 of 6. The prefix used a hidden handle, a fixed origin and the partial sum as its index. The rows used an undeclared list. A separate Luna Low session received the errors and hints about index and control syntax. It recovered the rows. Both prefix versions still failed on an undeclared style. The 10 distinct compiled versions passed four mathematical probes each, direct movement of every handle and reset. The tests sample the positive root, prefix totals and independence of the second endpoint.

At 420 px both authors' inverse projections put letters too close to the axis points. Luna omitted the axes. Terra clipped the sum and endpoint letters. Luna's corrected rows clipped a letter and used n and k instead of the requested P and Q. These images remain outside the collection. The separately authored repairs retain Terra's mathematical construction, draw cells for the summands and anchor letters in screen units. All six repairs passed the same checks with no clipped marks at rest or after the tested drags. This result measures the repairs only. It does not establish a general first-pass success rate for the amended guide.

## Release replay and page review

Snapshot `a9f7c6ab001f0dec1a61595786fbc88cda6ac28b79270f2cdfa4e9a98f308f62` passed the 249 source and mathematical checks, 248 zoom and 204 drag checks. All 249 local edits recovered and undid successfully. The standalone comparison covered 859 marks in 206 SVGs. The browser evidence for unchanged cards follows the fingerprint chain documented in [EVIDENCE.md](EVIDENCE.md).

The circular animation passed 769 seeks over two cycles in each of 27 browser, theme and width combinations. Firefox exposed millisecond rounding on a linear test clock. A seek to 7.8125 ms yielded 8 ms. The test now independently bounds the clock difference and checks position, velocity and acceleration at that observed instant with the original geometric tolerances. The tests use browser emulation and timeline seeks. They do not measure display refresh on physical touch devices.

The [review companion](README.md#four-drawings-at-a-time) loaded all 249 drawings in 63 groups and matched each source toggle to the authored file offline. Its first group stacked at 375 px. These checks cover access to the illustrations. Independent reading of the whole collection remains open.

## Label framing across the collection

The [timeline check](check-motion-labels.cjs) found clipped marks in 18 exports. The affected sources were M03-A, M04-B, M13-B, M14-C, F01-C, F10-B, F11-B, I02-B, I04-C, I06-A, I14-B, C01-B, C03-A, C05-A, C05-B, C05-C, C07-B and C08-C. All now use `fitMarks()`. The planar camera fits the union of geometry and sampled caption anchors once. The existing camera remains the default. The 18 prior inputs reproduced their original interactive SVG bytes. Offline Studio and the SDK agreed across both themes and three formats for each changed source. Tablet emulation checked direct gestures.

In `uniform`, the playback driver used the same fraction of the same range for both inputs. The output symbols overlapped at all 49 sampled poses. The general `reverse(b)` statement makes the second input sweep in the opposite direction. Both interactive convention variants retain their previous SVG bytes. The four reference drawings retained all twelve PNG hashes. Only the three uniform input fingerprints changed. [The interval test](test-relations.cjs) checks both notation conventions and the unchanged interactive SVGs in light and dark.

The new sweep covered 860 local mark identities in 206 timed model exports at 49 positions each. No tested mark crossed the frame and no fixed or full-cycle pair collided. Moving boxes intersected briefly in 23 drawings, including the actual crossing of the two uniform-continuity inputs. Such crossings are reported separately. Bounds do not establish legibility, cover arbitrary off-path edits or prove behavior between samples.

The [63 opening groups](GROUP-REVIEW.md) cover all 249 drawings. This is a thumbnail review by the author. It is separate from the independent pilot and user decisions. The publication record includes the subsequent isolated change to the uniform source. Stored images and source toggles come from the verified release.

## Mixed material visibility

At `cf053ab` a segment and the glass grid underneath it disagreed about whether a shaded sheet covered them. The [mixed stage](../sdk/model-mixed.cjs) now uses the same triangle query for marks and mesh edges. An existing bounded partition orders the fills. It reuses world geometry across camera poses, visits each undirected grid edge once and batches adjacent opaque fills with the same object, color and winding. The mesh resolution stays fixed. Glass facets retain their separate opacity.

Run `npm run test:depth` from the SDK. [Geometric probes](../sdk/test-mixed-depth.cjs) exercise parallel and crossing sheets from both sides, a sphere pole, separate panels, reversed declarations, forced overflow and three pinned pre-change revisions. Rebuild Studio with `node scripts/studio-build.cjs` there and run `node ../checks/split-visibility.cjs` to compare Studio and SDK output and recover prior exports in all three formats.

The [offline orbit probe](../checks/mixed-orbit.cjs) drags through half a turn in 30 moves, checks the held and released views and resets. It removes the glass layer from a copy and measures the pixel change in the central square. The residual behind the opaque sheet fell from 12% of the exposed change to 1.7% at 365 px dark and from 11.4% to 1.7% at 800 px light. There is still antialiasing at seams. The two versions compared here use the same partition before and after batching, with 600 and 297 facet paths respectively. One local Chromium run measured median mouse dispatch of 17.3 and 17.2 ms with p95 of 32.1 and 32.9 ms. These include browser pacing and do not measure pointer-to-paint latency.

The automatic path applies to unstaged model views with glass and shaded meshes and supported companion materials. On exceeding the partition budget, fills retain approximate material ordering. Explicit splitting reports the limit. The [collection check](check-collection.cjs) matched 249 sources and passed 168 numerical checks and 16 gestures. The published sources did not require a change for this fix.

## Opening camera for visibility

In group 59 the original view foreshortened one triangle almost to a line. [C10-C](studies/atlas/C10-C.dd) now opens at azimuth −90° and elevation 52°. This keeps the scan direction horizontal in world x and the x coordinate increasing to the right in projection. The two sheets and their cross sections use corresponding blue and teal strokes. The existing handle and intersection label remain attached to the same point.

The two sections have heights x and k − x at y = 0. They tie at x = k/2. [The atlas test](test-atlas.cjs) checks the marked position at all 21 steps and the front and rear path endpoints on each side at the 19 interior steps. At a boundary, one side of the crossing vanishes. Rounding the mark and the line intersection separately can change the last displayed hundredth, so the endpoint check allows 0.02 SVG units. It checks locally because a ray can leave the other triangle beyond the crossing. The orbit check tracked all five spatial labels through a full turn.

A [repeat of the glass timing comparison](glass-repeat.json) measured three alternating trials in offline Chromium. For the shared implementation, the three M12-C orbit medians were 11.319, 10.782 and 11.390 ms and p95 was 33.470, 32.285 and 17.005 ms. M12-A stayed below 4 ms median and 17 ms p95. The reference target was reached in two of the three torus trials. A slow first interaction is still possible.
