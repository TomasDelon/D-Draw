# Composable mathematical drawings

The public entry points are model(), the SDK and the drawing CLI. The authoring guide is in sdk/skills/math-diagrams/references/model.md. The new studies live in sdk/examples/verification/composition.json and domains.json. Neither the compiler nor the player looks up these examples.

## Evidence by milestone

- A. Parameters drive dependent functions, points, derivatives and measurements. test-driver.cjs checks the shared state and follow-up edits. test-algebra.cjs covers the bounded symbolic and exact arithmetic subset.
- B. Materials, dimensions, angle marks and labels are opt-in. checks/composition.cjs measures real glyph clearance on a dimension. test-model-audit.cjs covers structured visual warnings.
- C. test-model-composition.cjs checks graph contact, normals, mesh visibility and nonlinear mapping. checks/composition.cjs exercises the draggable graph point and changes the view of a torus with hidden edges.
- D. checks/composition.cjs seeks script-free animations through a full loop and checks two linked drags. test-drawing-media.cjs decodes actual GIF and MP4 files. The projection exports have 144 frames in six seconds at 640 pixels wide.
- E. checks/domains.cjs covers one source per domain, including geometry, numerical analysis and physics. The checks range from exact values to structural checks for a sampled mesh. test-model-guides.cjs exercises 37 additional source blocks and checks portable recovery.
- F. checks/author-composition.cjs replays Terra Low and Luna Low responses. Each received the same short syntax primer and three tasks with follow-up edits. Terra used a named point and Luna supplied an inline point for the second view. Inline view expressions were unsupported until the compiler was corrected. Both sets then passed without changing the responses. This is a guided development trial, with no independent holdout or visual grading.

## Reproduction

Run npm test, npm run test:geometry and npm run test:media inside sdk. The media checks use FFmpeg with librsvg and libx264. Build the offline Studio with node sdk/scripts/studio-build.cjs from the repository root. Run the checks above with Node. Set DDRAW_SDK to an absolute extracted package path to verify the consumer build. Run checks/composition-embed.cjs after checks/composition.cjs. Run checks/composition-speed.cjs separately for timing.

The timing check discards three warmups and measures eleven compilations per drawing. The browser check measures DOM updates during 55 pointer movements in headless Chromium. It does not measure display latency, mobile GPUs or physical touch. File sizes exclude the editable source envelope.

## Remaining scope

A scene currently accepts one bounded driver and up to three projections. Interaction chooses among 49 samples (289 for point-only traces), with independent orbit and viewport controls. The dedicated graph picker uses a continuous local inverse. Combining arbitrary constraints into a general inverse solver remains open. Time follows a reversible schedule with optional smoothstep easing. Changing topology, changing numerical captions and hidden mesh edges do not support general smooth SVG interpolation.

Hidden edges are tested against the triangles of participating meshes. Curved surfaces are discretized. A hidden material does not automatically occlude other kinds of objects. Positions for annotations are chosen from a small set of offsets and can conflict during dense motion. The static audit is heuristic. Full-scene automatic collision avoidance and visual verification across all viewpoints remain open.

Each mathematical domain has a working example. The breadth of each domain varies. For example, tensor ellipses use a two-dimensional matrix, collision dynamics cover two discs and time integration is numerical. General tensor algebra, arbitrary rigid bodies, symbolic proofs, unrestricted topology operations and complete PDE solvers are outside the demonstrated coverage. The reference guides give operation-specific limits.

## Full-detail orbit and changing scenes

Run `node checks/depth-equivalence.cjs` to compare front and rear path strings against the original depth algorithm at 60 views on each of two meshes. With `DDRAW_REFERENCE` pointing to an extracted SDK built from 4cf6b78, run `node checks/composition-history.cjs` and `node checks/orbit-detail.cjs`. They check 35 historical artifacts and six intermediate views per mesh during a real pointer drag. The browser check also verifies that the front path keeps its DOM identity.

In a paired headless Chromium run of 60 callbacks per configuration, the standard torus went from 5.2 to 1.6 ms median and from 8.7 to 3.7 ms at p95. The 22 by 22 mesh went from 18.0 to 5.3 ms median and from 24.8 to 13.3 ms at p95. Each interactive file grew by 1,947 bytes. These timings cover JavaScript work in the animation callback. Browser painting and display latency are separate. A linked point updated 25 times during 55 small moves because the sampled driver only changes the DOM on a change of state.

Run `node checks/branch-drag.cjs` for folded parameter tracks and the first keyboard step with easing. At an exact tie the picker favors the sample closest to the previous driver index. Ambiguous near-crossings and motion between the samples remain limitations.

Run `node checks/changing-scenes.cjs` after building Studio. Use `STUDIO_BROWSER=firefox` or `STUDIO_BROWSER=webkit` to change engines. The check seeks a changing measurement, a section appearing from an empty state and an orbiting mesh, then verifies each loop and recovers its source in Studio. These scenes use discrete playback. The compiler shares constant outer layers and reuses the forward states on the return trip. A four-second loop has 96 intervals at 24 intervals per second. A six-second loop has 16 intervals per second. A large changing mesh can exceed the editable artifact budget.

## Projection quality

Run `node sdk/test-projection-quality.cjs` for head proportions, spiral midpoint error, opposing surface order and curve refinement. Run `node checks/projection-quality.cjs` with STUDIO_BROWSER set to chromium, firefox or webkit to check the animated endpoint at 101 times and the vector proportions at four orientations. The transparency test checks depth runs. It cannot certify every pixel at surface intersections.
