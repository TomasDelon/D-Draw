# Math Diagrams 1.3.0-dev.0 • Infrastructure trials

This local development branch starts from `be7942a`. The [verification report](../sdk/evidence/v1.3.0-dev.0.json) binds the tested SDK to `d888a42`. It covers the implementation, CLI, documentation and test inputs. The follow-up commit adds this note, the benchmark and the verification report.

## Which API to use

- Keep the SVG with its [revision manifest](../sdk/REVISIONS.md) to compare edits, verify outputs and reproduce them later. The manifest stores `source.input` and `source.options`. Patches start at `/input` or `/options`.
- Use a [construction component](../sdk/COMPONENTS.md) when one free point drives several related objects. Bind the input of the next instance to a point from an earlier instance.
- Use a [hybrid composition](../sdk/HYBRID.md) for a live base with a fixed key, formula or independent drawing. Only the base responds to drag, history, zoom and theme changes. Leave room for the inset and check the result with scripting disabled. A host must allow embedded SVG images.
- Keep one build session for a series of edits. Restarting the process clears reuse. Changing a construction definition recompiles that graph. The [live evaluator](../sdk/INCREMENTAL.md) separately reuses point, shape and measurement values during interaction.

## Independent authoring trials

Two authors worked separately from the SDK and its reference material. The resulting rotation and inversion examples are distributed separately with editable manifests and static copies.

**Two quarter-turns.** A single extracted rotation feeds two instances. Both share O. The second uses the first image as input. The resulting green and orange points must have coordinates (−y, x) and (−x, −y). Fixed label positions let text cross the vectors at some angles. The focused example keeps point labels within a restricted first-quadrant exercise. It passed 19 state checks in Chromium, including a mouse drag, keyboard input and history. The full-turn version uses a stationary color key and keeps the annular domain. Each browser exercised a real drag and 144 positions across three radii and 48 angles. The maximum measured coordinate error was below 5 × 10⁻¹⁶. Neither pattern provides automatic label placement.

To inspect that full-turn example when it is open as an SVG document, use the browser console.

```js
const diagram = document.documentElement.mathDiagram
diagram.snapshot().parameters
diagram.setParameters({PX:2, PY:1}).observations.points
```

**Circle inversion.** A hand-authored SVG gives the formula next to a compiled live construction. Both handles work. Their distances from O have product 4. Chromium, Firefox and WebKit runs checked both drags, keyboard input, coincidence on the circle, reset, export and script-free rendering. The product differed from 4 by less than 2 × 10⁻¹⁵ in the recorded samples. The whole document fits a 360 px viewport but the text is small. The trial exposed an error in the CLI series command. The corrected command and separate edits now generate identical SVG bytes.

## Reproduce the performance check

Run `node scripts/benchmark-infrastructure.cjs` at the repository root with Node 22 and Python 3. Each pair starts from the same manifest for a live vector, a triangle inset and a secant inset. The script alternates execution order, discards two warm-up pairs and measures 12 pairs per edit in one process. It checks the complete artifact and revision manifest for equality and asserts cache counts. Times include revision processing and composition. Setup of the initial cache is excluded.

| Edit | Parts reused | Full median (ms) | Session median (ms) |
| --- | ---: | ---: | ---: |
| Move one inset | 3 of 3 | 18.151 | 2.077 |
| Replace one inset | 2 of 3 | 16.073 | 4.515 |
| Replace the base | 2 of 3 | 15.613 | 11.905 |

These are local measurements with Node 22.22.1 on Linux. Workload, host load and platform affect timings. For a separate check of geometry reuse, `node sdk/test-incremental.cjs` compares 351 frames with full evaluation.

## Browser coverage

Run `npm run test:all` from the SDK directory after installing the development dependencies and Playwright browsers. Run `npm run report` on a clean SDK to bind the report to the source commit. The versioned evidence includes the SDK source digest and browser details.

| Linux engine | Interaction cases | Pointer event to DOM update, p95 | Gallery files | Extra viewport checks | Theme checks | Hybrid checks |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Chromium 149 | 109/109 | 3.5 ms | 120 | 320 | 41 | 7 |
| Firefox 151 | 109/109 | 4 ms | 120 | 320 | 41 | 7 |
| WebKit 26.5 | 109/109 | 6 ms | 120 | 320 | 41 | 7 |

The live component test also passed in all three engines. The pointer timings end at DOM mutation, before the screen is painted. OS coverage is Linux only. The workflow defines Windows and macOS jobs for future runs. Physical touch screens and the ChatGPT inline host were outside this verification.

## Rebuild on another machine

The distributed SVG examples use `{"compress":false}`. This option keeps the script in the file as plain text and raises the interactive file size from about 33 KB to 63 KB. All six final SVGs in the example set reproduced byte for byte using the packaged SDK on Linux with Node 22.22.1 and Node 24.24.0. The original compressed versions of the three interactive files had different gzip streams on these hosts. Decompressing the scripts produced identical content, and the rest of each SVG matched. The default compressed generator still requires a matching compressor for exact rebuilds. Use the uncompressed setting when exchanging editable SVG revisions across environments. Verification always compares the original bytes.
