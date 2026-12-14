# Scientific drawing candidate

**Decision — keep the candidate available for evaluation. Keep the previous default.**

Renderer snapshot `de355bd`. The current package retains its historical development version, so identify it by checksum. The local bundle is `output/100/D-Draw-Science.zip`. Its SHA-256 is `4c7de0aec0da13930f95349e01bc52db0767bff8b63aae46bb08961beeec1294`.

## Release evidence

- Run `npm run build && npm test` from a clean Git export. All 208 tests passed. The build generates Math-Diagrams.mjs, required by the catalog test. The clean export reused the installed development tools. In sdk, `npm test`, `npm run test:geometry`, `npm run test:browser` and `npm run test:studio` passed, including 316 paired render and import checks.
- Run `node checks/scientific-parity.cjs`. Its 69 explanations include 30 verified direct equivalents, 21 partial and 18 legacy. Four spatial entries gained direct mathematical checks. The historic route remains available. The console records the reason for every open item.
- Run `node checks/centers.cjs output/100/build/package` after building Studio and packing the SDK. It compares five figures in three formats and two themes against Studio. Interactive examples were loaded at 320, 365, 720 and 1200 px. Drag assertions cover the three geometric constructions. These measurements do not certify every label.
- Run `python3 checks/archive100.py` after preparing those assets. It packages the SDK with its skill, Studio, migration notes, five source files, five HTML examples and 15 portable SVGs. A temporary extraction checks hashes, executes the CLI, recovers every source and exercises profiled edits and parent undo in 2D and 3D without installed dependencies. Two builds with identical inputs produced the same checksum.
- The frozen package hash is `8e9fc0ac84da76f30143d058271825c30698609f4ccaedb7a5fe99632fdb42a2`. For rollback check SHA256SUMS in output/100/frozen, extract its tgz into an empty directory and use that CLI with the previous source copies. The frozen package produced the 22 older artifacts used in replay. Keep the candidate for newer sources such as odd(7). Six historical manifests from `338164e` also rebuilt, verified against their original hashes in sdk/test-smart-labels-browser.cjs.

## Interaction and mathematics

- Run `node checks/orbit-speed.cjs` five times on this host. The full-detail trefoil passed both budgets in three of five paired trials. HTML p95 reached 38.7 ms in one run. SVG median reached 23.5 ms and p95 reached 53.3 ms in another. The thresholds are 23 and 35 ms. The harness measures frame intervals, which exclude physical display latency. `node checks/orbit-profile.cjs` instruments disposable copies. Bursts of 800 moves led to 50 updates matching the released geometry of 50 single moves in both formats.
- `node checks/joint100.cjs` exercises 625 distinct joint states for two moving points at each of 365 px light and 720 px dark. No label rectangles intersected in that triangle. It waits for paint scheduling and rejects repeated stale positions. `node checks/embedded100.cjs` checks eight screenshot frames per condition in Chromium, Firefox and WebKit. All 96 frames kept a sliding P within four CSS pixels horizontally of its point in direct or image-embedded playback.
- `node checks/depth100.cjs` checks equal cameras and geometry in three materials, 70,488 projected sphere edges over 72 views and 6,024 torus edges with an intervening tube interior along the outgoing ray over 12 views. The torus test excludes grazing cases by design. The mesh checks exercise the root engine. The surface mode comparison uses the SDK.
- `node sdk/test-centers.cjs` checks contact, collinearity, the Euler relation, incircle distances, exterior feet, moving radii including collapse and inclined sphere tangency. `node sdk/test-cone.cjs` checks seven intersection types and both equations on sample branches. The double cone helper classifies a plane. Editable curves still require finite parameterizations.
- `node checks/science100.cjs` checks 485 Taylor samples, 380 rolling velocities, two spectrum posters and three pendulum trajectories. See [numerical limitations](../.scratch/geometry/analysis100.md) for the residual risks around hidden zeros and missing contours.
- `node --expose-gc checks/export100-sampling.cjs` checks repeated and interleaved calls across three families, two themes and stroke profiles. Across 12 batches of 600 samples, retained heap varied by under 30 KiB in the last five batches. This measures post-GC V8 heap only.

## Terra and Luna pilot

Both authors received the same six tasks on the frozen package. Each submitted all six first attempts. No first compiler correction was needed. Ten of twelve requested edits exported. The two failures remain in the denominator. The graders had access to author identities. This small pilot cannot qualify a new release. Each cell below records first/edit lexical source token counts and first/edit CLI seconds. Model billing and time spent thinking were unavailable.

| Brief | Terra | Luna | Result and limit |
|---|---|---|---|
| Centroid | 75/76, 0.449/0.392 | 75/76, 0.217/0.091 | The centroid followed the apex. |
| Star | 39/39, 0.491/0.356 | 39/39, 0.270/0.105 | Both steps exported. Full visual motion review remains open. |
| Section | 11/12, 0.242/0.363 | 11/12, 0.257/0.102 | The radius changed from 4 to 3. |
| Tangent | 16/17, 0.149/0.151 | 16/17, 0.104/0.063 | Both original contacts were outside the frame. The candidate fits them. Slopes 4 and −2 passed. |
| Mirror | 10/10, 0.289/0.131 | 82/82, 0.295/0.094 | Both missed the mirror brief. Terra retained transmission. Luna reflected a point across the surface. The dedicated mirror recipe is a separate fix. |
| Fourier | 15/15, 0.522/0.269 | 15/15, 0.259/0.063 | Both seven-term edits failed on the frozen package and passed on replay. |

`node checks/replay100.cjs output/100/build/package` recovered 24/24 sources and reconstructed 22/22 previous exports exactly. Compiler replay leaves incorrect author choices intact. `node checks/syntax100.cjs` checks ten fixed pairs at five phases before and after adding a second segment. All ten pairs matched on the first attempt. Inlining saved six lexical tokens per initial construction. Reusing the point took seven more tokens if named versus 12–19 inline. These are deterministic examples, separate from model performance.

## Open work

Treat unchecked rows in [the roadmap](NEXT-100.md) as open, including partial results. The main release risks are variable orbit timing, arbitrary tube occlusion, layout beyond sampled domains, incomplete direct parity and the absence of a fresh blinded trial on this build. No publication or default switch was performed.

## Final measurements and rollback

After the clean suites finished, `node checks/geometry-performance.cjs output/100/frozen/package output/100/build/package output/100/final.json` ran three paired trials on Linux arm64 with Node 24.24.0 and Chromium 149. All six SVG hashes matched in each pair. The three interactive cases measured 16.7–16.8 ms p95 gesture intervals. No cold, warm or recovery median regressed over 10% in all three trials. Animated case 26 had a 21% warm median increase in one trial and changes of −1% and +6% in the others. The host was shared. The prior 2.0 comparison is in output/100/baseline.json.

The separate full-detail orbit profile measured 0.9 ms projection, 0.9 ms depth sorting, 5.1 ms grouping and 4.6–4.7 ms DOM writes at the median. These numbers exclude browser rasterization. `node checks/viewport-audit.cjs` passed 16 viewport checks. `node checks/tube-depth100.cjs output/100/build/package` independently projected mesh vertices and confirmed the foremost face by centroid depth at 1,068 crossing samples in three oblique views. The previous failure at pixel (336,88) matched within four RGB levels. Two other live pixels differed from the static raster by more than 20 levels, with a maximum of 27. This leaves an antialiasing or paint difference to investigate. The check cannot certify intersections inside a single face.

Rollback was exercised in output/100/rollback by extracting the frozen package, drawing `cut(sphere(5),3).linked`, recovering its exact source and running `node package/generate-cli.cjs revision-verify restored.json restored.svg`. Both manifest and artifact passed. The candidate stays separate.

## Candidate authoring trial

The subsequent six-brief trial under output/100/trial used package SHA-256 `487903a4ec8a65aa447e9919ac5daf4183b0bf55754643078706deacf1b1724f`. An independent reviewer derived the expected results without access to the submissions. Authors had separate directories and instructions to use only the distributed skill, CLI and briefs. Isolation was procedural. This is a new set of inputs within familiar families. It cannot establish transfer to entirely new kinds of mathematics.

The archive and source maps retain every failure. Terra delivered all 12 artifacts. Luna delivered six, including both parabola files despite the written account saying they were missing. The evidence comes from exact source, manifest and artifact verification. Each of the original and edited rounds had nine successful outputs in twelve attempts. No failed brief was recovered by the permitted correction. The failures were the incircle, tangent pair and harmonic series. CLI time for Terra ranged from 0.070 to 0.113 seconds per file. Luna reported aggregate time only. Lexical counts are in scores.json.

- `node checks/trial100.cjs` verifies the 18 artifacts against their recorded input and checks distances, contact orthogonality, angles, harmonic magnitudes, derivatives and section positions. The script creates anonymous screenshot pairs. Preserve the existing review mapping when reproducing.
- `node checks/trial-gestures100.cjs` checks the twelve interactive or animated artifacts at 365 and 720 px. All 24 checks passed. They cover entering and exiting the circle, reflected incidence, staged playback and a linked plane change following orbit and reset.
- The independent visual reviewer accepted four of 18 pairs at both widths. Missing explanatory labels were a major reason for rejection. The product intentionally keeps labels optional. Faint crowded sphere grids, tiny warning text and wasted space on narrow screens remain valid issues independent of that preference. Review notes are in visual.md.
- The guide recheck archive changes only the skill and topic help relative to this trial package. It adds full commands for the three failed constructions and a mirror. All 16 topic tests passed when executed from the extracted package.
- `node checks/ray100.cjs` covers the angle bisector convention, reference location and moving ray. Straight or missing arms omit the lines when the direction collapses. Coincident rays retain their common line and its perpendicular. Pointer projection clamps at both bounds even after the supporting direction reverses.
- `node checks/gesture-audit.cjs output/100/build/package` passed 64 of 64 study/viewport pairs on the renderer snapshot. This checks selected gestures in 32 figures. It does not cover every interaction in the SDK.

## Recheck after guide and GIF changes

Luna repeated the same six briefs with the new instructions. All twelve versions compiled on the first attempt. Run `node checks/trial100.cjs --retest`, `node checks/trial-gestures100.cjs --retest` and `node checks/edits100.cjs`. Mathematical assertions passed for 12/12 files. Sixteen gesture or playback checks passed on eight dynamic files at two widths. All six changes modified only the requested source arguments and retained output options and profile hashes. The original trial had nine verified pairs in twelve assignments. The repeat uses familiar briefs and cannot establish the expected success rate on unseen requests. Its visual quality has no separate independent grade.

The subsequent CLI GIF change composites onto white before palette conversion. Use `transparent` after the width and frame rate to retain legacy binary transparency. The low-level encoder keeps its previous default. In `node checks/playback100.cjs output/100/build/package`, the maximum mean absolute error across sampled sphere frames fell from 7.21 to 0.913 RGB channel levels. The slider and sphere respectively decoded to 20 and 60 frames at exact 0.1 s intervals. Each loop seam changed less than the largest within-loop frame step. Chromium playback matched five independent source samples per figure within 0.044 levels. The candidate ZIP was rebuilt twice and checked after this change. The final clean suites include the guide and GIF adapter changes.

`node checks/inventory100.cjs output/100/build/package` records sources, modes, detected handles and camera or gesture signals in output/100/controls.json. All 230 interactive studies responded to a wheel event, with 67 other studies defaulting to static or animated output. The inventory detects exposed controls and does not infer a valid mathematical edit from a pointer listener. `node checks/narrow100.cjs` rechecks the 19 retired candidate records flagged for cropping, clipping or 365 px rendering. All outer frames fit in direct SVG, an image embed and the Studio preview. This check cannot detect internal label collisions.

## Small regression sources

| Source | Invariant |
|---|---|
| `A=(0,0);B=drag(2,0);P=ray(A,B,1.5,3);segment(A,P)` | P begins at (3,0) and stays on the bounded ray. |
| `fn(x^2,-4,4).tangent(2)` | Contact (2,4), slope 4. |
| `cut(sphere(5),plane(2,1,2,9)).linked` | Center (2,1,2), radius 4. |
| `surface((x^2-y^2)/2,-1.7,1.7).view(30,-25)` | The origin is stationary and the diagonal sections have zero height. |
| `curve3(sin(t),sin(2*t),.04*t,0,20*pi).tube(.035)` | A regular rising centerline with constant tube radius, 3,840 projected faces. |
| `waves(1,1,odd(5))` | Five odd terms with reciprocal amplitudes, all visible in the poster. |

## Depth, playback and latency checks

- `node checks/paint100.cjs` measured 50 synthetic moves per run and five runs per format in Chromium. Median input to final main-thread Paint event ranged from 32.34 to 32.57 ms. Paint itself took 0.97 to 1.05 ms at the median. This two-frame protocol isolates moves. It includes a scheduling wait and excludes compositor and display latency. Raw traces are summarized in output/100/paint.json.
- `node checks/zoom100.cjs` checked both 0.5× and 4× limits across 13 interactive examples with a pinch followed by keyboard and wheel attempts to exceed each bound.
- `node checks/labels100.cjs` measured italic, subscript, fraction and prime glyphs in both themes. The prime was a separate font probe. The DSL symbol parser still accepts only its documented grammar. Across 145 phases the radius and chord label offsets varied by under 0.002 viewBox units. The secant labels remained separate, disappeared outside the circle and returned. These results concern the selected examples.
- `node checks/seam100.cjs` paired all 24 seam edges and checked for continuous raster color across the seam from above at two strip widths in each theme. `node checks/branches100.cjs` checked square-root and logarithm continuations through both windings, endpoint holds and replay. Derived image points reject inverse edits in the gesture audit.
- `node checks/ring100.cjs` compared the moving ring against the 2.0 package at 145 phases, including tangency, with 96 vertices per phase. The existing compact animation reduced 162,607 bytes to 18,385. Maximum displacement was below 0.0017 SVG units in Chromium, Firefox and WebKit. Composing the animated transforms explicitly avoids an identity matrix returned by Firefox at singular scale.
- `node checks/references100.cjs <supplied-html>` extracts ten original inline drawings at 720 by 460 in both themes under output/100/references. The source HTML SHA-256 is recorded with the captures. These are comparison references only. The compiler does not load the supplied page.

## Retired baseline and acceptance criteria

Run `node checks/retired100.cjs output/100/build/package` with the local output/speed records. The check ranks the combined original and edit failures across both historical arms, breaking ties by ID. Each row has four failures. It reproduces a representative source from the candidate arm for each row. Passing this check confirms the baseline failures remain reproducible. It does not certify corrected drawings.

| ID | Diagnosis | Requirement for a replacement |
|---|---|---|
| GC04 | An infinite-line foot was used for a finite segment. | Clamp the projected abscissa to [0,3] as the input moves from −3 to 5. |
| GC06 | The chosen swing reverses halfway. | Follow the requested one-way arc, reach 150° at the end and show the angle. |
| GC08 | The author intersected supporting lines. | Clip the vertical slice at 2.2 to the triangle, ending at 3.8 instead of 4.4. |
| GC10 | The default motion returns to its start. | Reach abscissa 4 at the final phase and retain it. |
| GC12 | Cylinder defaults describe a different extent. | Use the requested caps and suppress the section beyond them. |
| GC14 | The author hard-coded a projected point. | Recompute F from the adjustable line and verify orthogonality. |
| GC16 | A static chord stands in for a moving arm. | Synchronize the arm with the helix and winding. |
| GC17 | Intersections extend beyond the cube. | Reject coordinates beyond finite edges and order the remaining polygon. |
| GC19 | A literal angle replaces a hinge. | Rotate the face from 15° to 150° and recompute its dihedral. |
| GC20 | Only the marker moves. | Rotate the actual plane and keep the marker incident throughout. |

The evidence isolates modeling errors, motion defaults and gaps in direct expression. No row alone demonstrates a wrong evaluation of a valid declared construction.

## Geometry checks on the rebuilt package

- `node checks/detail100.cjs` compared pointer down, rotation and release across nine examples. Mesh edges, text and stroke widths stayed stable. The torus changed from 1,278 to 1,274 path moves because projected fill strips split at folds.
- `node checks/fit100.cjs` tested the five bundled figures in light and dark at 320, 365, 720 and 1200 px. The visible geometry and text boxes stayed inside the initial viewport with equal axis scale. The check excludes hidden controls and definition nodes.
- `node checks/sparse100.cjs` pins arrowheads, the blue curve and optional gold tangent in both palettes. The supplied tangent reference has a grid and a formula. The newer sparse default omits both and keeps symbolic annotations opt-in.
- `node sdk/test-hover-cues.cjs output/100/build/package` exercises exclusive capture, Home and cancellation for the tangent plane with and without accessibility controls. The cancellation event uses the captured pointer ID. `node checks/navigation-targets.cjs output/100/build/package` covers pinch release, orbit, pan and edits after zoom.
- Joint label scoring now accounts for glyph rectangle extents against strokes, circle boundaries, arrow tips and markers. Placement can differ from the unpublished preview. For exact recovery of those preview files, use output/100/preview/D-Draw-Science.zip with SHA-256 `56f358e8d3810d8db3777d62aa7f39c0ce4ef563d38f974f18691883619deaa6`. The previous default remains covered by the replay test.

## Final interaction review at de355bd

The clean Git export passed 208 root tests and all four SDK commands listed above, including the 316 paired Studio checks. The extra browser checks below used the rebuilt package. They describe the covered renderer families and examples. They cannot guarantee the quality of arbitrary future source programs.

- `node checks/camera100.cjs` observes disposable copies during real pointer drags across eleven examples covering the original, surface, tube, section, spatial and lab camera implementations. Rightward motion decreased azimuth. Equal vertical steps crossed both poles without clamping, reversal or a change to the recorded non-camera parameters. This measures camera state. The independent mesh, seam and depth checks cover selected projected views.
- `node checks/domains100.cjs` reached all 20 corners of the free-point domains for Tangents, Euler, Incircle, medians and similar after wheel zoom, plus both limits of the dependent slider. The wide examples allow a median outside either end of the base and a tangent contact to disappear inside the circle. The narrower Euler height range avoids poorly conditioned circumcenters. User-declared bounds remain authoritative.
- `node checks/cues100.cjs` found hover elements for all 109 point-bearing studies identified by the inventory. Three further controls use an entire cutting plane. The focused hover test checks exclusivity and cancellation. The inventory establishes element presence only.
- `sdk/test-short-browser.cjs` interrupts a label animation at its midpoint and checks that the next movement starts at the displayed position. The smart label suite checks stable offsets during slide, orbit and animated playback. These complement the joint rectangle and secant regressions above.
- I reviewed the 20 captures from `checks/fit100.cjs` at 365 and 720 px in both themes. Euler and Tangents keep distinct labels at the starting view. Incircle retains its angle marker. Mirror has no transmitted ray. Series starts on its fundamental and shows a sampling warning. Its optional captions are small on narrow displays. Initial fit does not guarantee readability or clearance after arbitrary edits.
- With the other suites stopped, five further runs of `node checks/orbit-speed.cjs` passed both limits in both formats. Medians ranged from 18.7 to 20.2 ms and p95 from 25.7 to 31.7 ms. Logs are in output/100/quiet-1.log through quiet-5.log. Keep the two earlier misses in the record. These measurements do not establish a sustained 60 fps.
