# D Draw Studio beta

**Recommendation.** Keep the compact notation as the first choice for supported studies. Keep JSON, the original renderers and the existing stdio adapter available. Use a single offline file for human editing. The next gate should be a collection of real publication tasks selected before implementation, with success judged by scientific accuracy, edit effort, accessibility and fallback behavior. There is no evidence here requiring a language migration or a separate service.

## Try it

Open [Studio](../../sdk/output/studio/index.html) in a browser. Start with Triangle altitude. Drag C and observe H, then select Animated. Move the slider, open the values and save a frame. Add the following line, download the editable SVG and open it again.

```text
M=mid(A,B).below.tertiary;labels(M)
```

For 3D select Sphere section. Drag the plane, Shift-drag to rotate through the poles, scroll to zoom and press Home to reset. Replace `sphere` with `cone` or `paraboloid`. The plane stays horizontal. Reader gestures are temporary.

The [download](../../output/studio/D-Draw-Studio.zip) contains the editor, 36 sources inside the SDK, 216 editable SVGs, six GIFs and the AI skill. The full repo also includes the optional MCP adapter. Nothing was published.

## Source and edits

A compact source is an acyclic description of named objects, relationships, marks and motion. The existing compiler and geometry graph calculate dependent positions. A single section expression uses the existing 3D route. Keep the [notation guide](../../sdk/skills/math-diagrams/references/drawings.md) available on demand.

- [Eight matched static inputs](authoring.json) took 113 tokens as compact text and 181 as compact JSON, a 37.6% reduction with o200k_base. Both forms rendered equivalent geometry within one millionth of a drawing unit. These eight examples are the calculus and projection studies with motion removed. Neither result includes shell wrappers.
- Across all 36 complete studies the median was 69 tokens, with a range of 9 to 115. The altitude study took 81 tokens. The added midpoint command took 15. The initial skill guide took 322. A CLI response containing the new path and newline took three tokens in this example.
- [Expanded data](measures.json) took 5,784 tokens versus 1,584 for the 24 studies without generated traces or sections. Expansion includes generated defaults and helper nodes. Use the eight matched examples for the fairer authoring comparison.
- A finite comparison establishes a minimum among the candidates tested for a particular cost function. A new built-in name, a different tokenizer or different prior knowledge changes that cost. These results do not prove a universally optimal grammar.

The SDK uses exclusive writes and revision IDs. Plain output travels with its JSON. An editable SVG includes the source and settings. The editor checks version, canonical metadata, source, parent ID, content and regenerated output. It verifies compressed programs without running imported scripts. The CLI can resume an edited Studio file and the next Studio export records the imported parent. Integrity checks do not establish authorship. Preserve comments as potentially sensitive content and use plain output for public delivery.

## Mathematics and motion

[Independent equations](../../checks/studio-invariants.cjs) verified 14,673 scalar comparisons at 7,236 sampled states across 36 studies. The largest absolute error was below 9 × 10⁻¹⁴. Examples include the orthogonality of projected residuals, the area of a midpoint parallelogram, the secant limit at coincidence, the constant focal sum of an ellipse and section areas. All loops returned to the starting SVG.

[Actual Chromium playback](motion.json) covered 20,651 circle-center comparisons on 30 two-dimensional figures. At 97 keys the largest error was below 0.001 SVG units. At the 96 intervening midpoints the largest observed discrepancy was 0.68 units on inversion at a nominal 640 × 360 view. This measures positions, not label quality or every path. The solver remains authoritative. Curves with two handles interpolate each label's relative offset around its anchor.

[Section tests](../../sdk/test-cut-browser.cjs) checked 2,401 times per solid, full orbit, an edge-on view, pole handling, zoom, reset and image playback. Maximum observed absolute radius error normalized to the outer radius was below 0.00053. The tested starting height was half the outer radius. The additional four surfaces use projected wireframes with analytic section radii. Arbitrary planes and hidden-surface removal remain outside this notation.

The six GIFs were decoded with FFmpeg. Five contain 90 frames and the three-second pendulum has 45. Distinct decoded frames ranged from 23 to 90. GIF export needs local FFmpeg built with librsvg. The editor exports SVG and source without FFmpeg.

## Performance

On this Linux arm64 workspace with Node 24.24.0, [108 warm runs per mode](measures.json) gave median creation times of 2.72 ms static, 3.69 ms interactive and 16.64 ms animated. The 95th percentiles were 5.34, 6.38 and 38.21 ms. These are local API measurements during testing, including revision creation. They exclude process startup, browser launch, file writes and GIF encoding. The light-theme interactive exports used uncompressed scripts for consistency with Studio. Across the measured light-theme drawings the embedded source added at most 692 bytes.

[Cold CLI handoffs](handoff.json) used the extracted collection. Five fresh processes for each of three studies in three modes gave 45 draws. The nine median times ranged from 66 to 153 ms with startup and disk I/O. For each combination the test shared an editable SVG, retrieved its source, applied a targeted edit, preserved the original bytes and verified the new revision. For the interactive sphere, the source response cost 10 tokens and the SVG cost 1,999. For the interactive altitude, those figures were 81 and 19,786. This measures retrieval cost only. It excludes tool schemas, model reasoning and prompts.

## Compatibility

The full SDK suite passed. The [verification receipt](verified.json) ties the source digest to the generated outputs. [Browser results](sdk-results.json) record 109 of 109 engine checks and 120 legacy gallery examples per engine. All 13 distribution checksums passed. Rebuilding the extracted source archive reproduced the editor byte for byte. Historical SDK evidence remains unchanged.

The root suite passed all 208 tests, including the original 68 reference hashes and stdio MCP. The previously failing orthogonal projection was isolated to one final coordinate on the orientation guide. Firefox reproduced the archived digest. Computing the tilt at guide length before projecting matched that digest in Node, Chromium, Firefox and WebKit. No reference digest was changed. Frozen authored trials use their attested 48 ms label profile. The live default remains 160 ms.

Studio parity and playback checks succeeded in Chromium 149, Firefox 151 and WebKit 26.5 on Linux. For each engine all 216 files matched SDK output and recovered, and 36 interactive and animated documents were opened. Tests covered editing, invalid input, draft retention, download, tamper rejection, theme changes and a 390 px viewport. HTTP requests were blocked and monitored. WebKit required local file access with request interception. These are engine tests, not certification on physical phones or every viewer.

[Pointer checks](../../checks/studio-drag.cjs) exercised 41 drag targets across all 36 files in each engine, with 246 state changes. Each handle worked both at its center and four pixels above it. Firefox initially missed a thin projection line one pixel off center. The compact renderer now accepts hits on the existing transparent circular targets. The pendulum view includes the full drag circle. A mobile check verifies visible import errors and every study opens without a bounds warning.

The prior beta's 12 portable section files still recovered. Node 22.23.5 and 24.24.0 recovered the 216 new files. A clean consumer installed the package offline with zero runtime npm dependencies. An isolated source build with TypeScript 5.8.3 reproduced the same 588,926-byte Studio as the repository build with TypeScript 6.0.3. The [independent reviews and fixes](review.md) cover import integrity, usable handles, diagnostics and the evidence trail.

## Limits

- Compact inputs cover the listed families. Existing graph and automaton tooling, general JSON constructions, direct artwork, composition and older timelines keep their existing routes. No automatic import of hand-edited SVG is promised.
- Open interactive SVG as its own document to enable JavaScript. An image element shows its poster. Animated SVG uses declarative animation. A viewer without that support can show only the poster. Use GIF where appropriate.
- Animation requires visible motion and constant labels. Omit numerical readouts from 2D animated exports. A trace describes planned motion and stays in place during free dragging. Interpolated samples approximate trajectories, particularly at high frequency.
- Studio reopens standard light or dark editable exports. Keep custom settings with the original SDK. Saving editable output requires Web Crypto. Browser drafts are in memory until the tab closes.
- A source command may produce a document-level diagnostic when the problem involves the whole drawing. Automatic framing includes initial geometry and control bounds. Check derived extrema and use an explicit view where needed.

## Delivery checksums

The extracted archive passed CRC checks and all 216 SVGs matched the export manifest. The following SHA-256 values identify the files used for handoff.

```text
fd120b1dfd1b00396f420a164d1c1441014f67d369d63227cd55d040c5f4d1ce  D-Draw-Studio.zip
827ecdab0813dd196321166566ab2be9c921f1567b8601c358676d6068d53629  index.html
```

## Reproduction

From the repository root with project development dependencies, Playwright browsers and their local dependencies available, run the following. The optional tokenizer check uses js-tiktoken resolved outside the shipped SDK. Use a new destination for every collection.

```sh
npm run build
node --test tests/*.test.mjs
(cd sdk && npm run test:all && npm run test:media)
STUDIO_BROWSER=firefox node sdk/test-studio.cjs
STUDIO_BROWSER=firefox node sdk/test-studio-playback.cjs
STUDIO_BROWSER=webkit node sdk/test-studio.cjs
STUDIO_BROWSER=webkit node sdk/test-studio-playback.cjs
node checks/studio-invariants.cjs
node checks/studio-authoring.cjs
node sdk/scripts/measure-drawings.cjs
node scripts/studio-examples.cjs output/studio-copy --gif
node checks/studio-consumer.cjs output/studio-copy
node checks/studio-motion.cjs output/studio-copy
node checks/studio-handoff.cjs output/studio-copy
for browser in chromium firefox webkit
do
  STUDIO_BROWSER=$browser node checks/studio-drag.cjs output/studio-copy
  STUDIO_BROWSER=$browser node checks/studio-drag.cjs output/studio-copy --offset
done
```
