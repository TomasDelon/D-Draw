# D Draw Scientific Authoring 1.0 RC1

[Open the offline editor](../../output/rc/extracted/index.html) or [extract the full collection](../../output/rc/D-Draw-Scientific-1.0-rc1.zip). Open the HTML directly in a modern browser. [GIF collection](../../output/rc/D-Draw-100-GIFs.zip) is a separate download for image-only readers. All work is local. The product milestone leaves existing SDK and CLI package identities unchanged.

## Decision

Accept the candidate for real illustration work. Keep short descriptions, the skill and the existing CLI as the primary route. Keep the existing stdio adapter optional. All six items in the [approved plan](spec.md) are covered below. No new runtime dependencies, service, cloud deployment, repository rename or publication.

## Try three tasks

1. Search for Triangle midline. Drag C and check that DE stays parallel to AB. Replace `segment(D,E).secondary` with `path(A,D,E,B).secondary`. Change `names(A,B,C,D,E)` to `names(D,E)`. Only the two chosen points retain labels. Download as an editable SVG, reopen it, and switch to Animated.
2. Select Elliptical polarization. In Animated mode, scrub to a quarter of the cycle. Replace `ellipse(P,3,1)` with `ellipse(P,3,.5)`. The vertical coordinate at that phase is now 0.5. Save that frame or the whole loop.
3. Select Conical frustum. Shift-drag to orbit below it, drag the plane vertically, scroll to zoom, and press Home to reset. Replace `frustum` with `barrel` and inspect the new section. The height range is unchanged.

## 1. Authoring coverage

The [catalog](../../sdk/examples/studies/index.json) contains 100 source files across geometry, transformations, vectors, motion, calculus, applications and 3D sections. The original 36 are regression cases. Each of the 64 additions poses a different illustration task. All 600 SVGs carry their source and settings. This count includes three formats and two themes for each task. The ZIP also includes the SDK, skill, six sample GIFs and an export manifest.

[Mathematical checks](math-final.json) sampled 201 phases per study. All 100 loops returned to their starting state. Across 20,100 states the test made 42,210 scalar comparisons against [separately written equations](../../checks/studio-invariants.cjs). Maximum absolute discrepancy was 1.07 × 10⁻¹³. This checks selected quantities per illustration. It does not certify every visual element or establish physical fidelity of a teaching model. For instance, the projectile retraces its arc to loop and the pendulum uses prescribed motion.

## 2. Language and editing

The [guide](../../sdk/skills/math-diagrams/references/drawings.md) introduces connected segments, vector chains, translations by a moving vector, distance products, conservative framing and motion-aware names. Search by topic with `studies --find` or MCP `get_study` with `query`. Fetch one study by key.

[Paired comparisons](chains.json) cover every study using `path` or `vectors`. Expanding chains into individual commands produced the same bytes across all three formats before and after the edit. The 11 full descriptions took 606 tokens using chains and 642 expanded. JSON arrays containing the replace operation and both arguments took 178 and 271 tokens respectively. The saving is concentrated in edits. A single edge may save nothing. The comparison uses o200k_base and excludes shell quoting, paths, prompts, tool schemas and reasoning.

[Corpus measurements](measures.json) give a median of 53 tokens per study, a range of 9 to 115 and 328 tokens for the initial skill. Generated expanded graphs include defaults and helper nodes, so their size is not a fair comparison with a handwritten alternative. These are curated tasks. They cannot establish a universally optimal grammar.

[Resuming work](resume.json) used a fresh directory, the extracted CLI, seven topic searches and all three output modes. The 21 trials recovered the description, performed a targeted edit, preserved original bytes, verified the edited share and tested a predicted mathematical result. [Separate CLI timings](handoff.json) include process startup and writes. The interactive sphere returned 10 source tokens. Its full SVG cost 1,999 tokens. For the interactive altitude the corresponding counts were 81 and 19,786. These are scripted client tasks. No external model or user study was involved.

## 3. Layout and animation

`names()` chooses one label side over the planned movement, respecting explicit choices. It scores nearby points, lines, segments, polygon edges, other names and canvas clearance. `fit()` includes the validator's interval bounds for visible derived points, circles and the endpoints of finite shapes. Correlated movements can leave extra whitespace. `view()` provides explicit framing.

[Rendered layout](layout-final.json) used Chromium at 640 by 360, 25 phases per illustration, 2,381 label instances and 7,078 small circular markers. No label pairs or label-marker pairs overlapped beyond the one-pixel tolerance, and none of these boxes escaped the viewport. The check excludes overlaps with strokes and other kinds of marks. Contact-sheet inspection prompted smaller drag domains for several drawings and an additional line-clearance penalty. [Review findings and reproductions](review.md) cover edge flips, long names, hidden endpoints and tip rounding.

[Actual animated SVG playback](motion.json) covered 58,865 circle-center observations across 90 two-dimensional studies at 97 keyframes and 96 intermediate positions. Worst error was below 0.001 SVG units at the keys and below 1 unit between them. The largest midpoint discrepancy was in frequency mixing. Use the mathematical sampler for precise measurements.

## 4. Spatial sections

The [ten radius functions](../../sdk/skills/math-diagrams/references/sections.md) include a frustum, barrel, quadratic neck and quadratic horn. Tests checked 2,401 playback times per solid, full orbit through both poles, plane dragging, keyboard controls, zoom, reset and image playback. The largest observed absolute section radius error was below 0.00053 of the outer radius. The sampled start was half the outer radius. The extra profiles use analytic horizontal cuts with projected wireframes. Arbitrary planes and hidden-surface removal remain outside the notation.

## 5. Distribution and compatibility

The root suite passed 208 tests, including the archived references and MCP. All 600 SVGs matched the SDK and reopened in Chromium 149, Firefox 151 and WebKit 26.5 on Linux. All 100 animated studies played and closed their loops in each engine. Node 22.23.5 and 24.24.0 recovered all 600. The previous 216 editable SVGs reopened with the same revision IDs in the current SDK and Studio. Browser engines on Linux do not establish physical-device coverage.

The three warm API medians on Linux arm64 with Node 24.24.0 were 3.81 ms static, 4.64 ms interactive and 20.32 ms animated. The 95th percentiles were 9.07, 11.26 and 50.21 ms, respectively. These 300 calls per mode measured revision creation while other checks ran. They exclude process startup, file writes, browser launch and media encoding. Run isolated benchmarks before using these figures as performance targets.

## 6. Boundaries and rollback

- Animated SVG is script-free. Interaction requires a trusted SVG opened as a document with JavaScript enabled. As an image, the interactive export shows its poster. A viewer lacking declarative SVG animation may also show only a still.
- Editable output includes comments and settings. Use plain output to withhold source. An integrity check cannot authenticate an author. Editing markup directly can prevent recovery. Keep the original SVG and matching source. No automatic merging of manual artwork is attempted.
- Gestures do not change authored input. Save drafts before closing. Custom profiles still require the SDK. Legacy automata, graphs, composition, arbitrary direct artwork and advanced timelines keep their prior routes. Legacy label behavior is preserved for reproducibility. Use `names()` for the new label policy.
- Animation samples are approximate, and traces show planned motion through a free drag. Check arbitrary drag positions, unusual type sizes, long labels, and geometry near the ±100 coordinate limit. Automatic placement does not guarantee a collision-free solution for every drawing.
- Extract into a fresh folder. Keep the [previous release](../../output/studio/D-Draw-Studio.zip) and original files. To roll back, open those originals with the prior editor. Older editors cannot parse new commands. [Walkthrough](../../STUDIO.md) covers the edit and share workflow.

## Reproduce the checks

Use a fresh destination and run from the root with the development dependencies and browser engines installed. The optional tokenizer scripts use js-tiktoken, resolved separately from the shipped runtime. Media checks need FFmpeg with librsvg and ffprobe. The complete SDK suite also runs the Chromium Studio checks. Use the existing beta extraction for the upgrade check.

```sh
npm run build
node --test tests/*.test.mjs
(cd sdk && npm run test:all && npm run test:media)
for browser in firefox webkit
do
  STUDIO_BROWSER=$browser node sdk/test-studio.cjs
  STUDIO_BROWSER=$browser node sdk/test-studio-playback.cjs
done
node scripts/studio-examples.cjs output/copy --gif
node scripts/studio-examples.cjs output/media-copy --all-gifs
node checks/studio-consumer.cjs output/copy
node checks/studio-resume.cjs output/copy
node checks/studio-handoff.cjs output/copy
node checks/studio-upgrade.cjs output/studio/extracted
node checks/studio-invariants.cjs
node checks/studio-chains.cjs
node checks/studio-layout.cjs
node checks/studio-labels.cjs
node checks/studio-motion.cjs output/copy
node sdk/scripts/measure-drawings.cjs
for browser in chromium firefox webkit
do
  STUDIO_BROWSER=$browser node checks/studio-drag.cjs output/copy
  STUDIO_BROWSER=$browser node checks/studio-drag.cjs output/copy --offset
done
```

[Browser evidence](browser.json) records the control count in each file. Across the three engines, 111 controls worked at the center and 4 px off-center for 666 successful drags. These checks confirm a state change. They cannot establish that every drag direction is reachable or that every interaction is comfortable.

## Archive integrity

The offline ZIP is 7,270,244 bytes with 876 entries. The standalone editor is 611,672 bytes. Rebuilding the collection independently with all GIFs reproduced every one of the first build's 600 SVGs and six GIFs byte for byte. All 216 SVGs and six GIFs that appeared in the previous beta also retained their hashes.

The [GIF manifest](gifs.json) records titles, frame counts, decoded distinct frames and hashes. All 100 light-theme examples were exported at 480 px width and 15 fps. FFmpeg decoded 8,970 frames. Each file met its planned frame count and had at least 16 distinct decoded frames. The 14,790,127-byte media ZIP contains the 100 GIFs and a JSON index. Rasterization uses the local FFmpeg librsvg build. Font substitutions and encoder versions on another machine may affect the bytes.

SHA-256 values for the delivered files

```text
acc8524a2369716fb8b53e1152c97d5ea458c893fa44b4dc61247aa638b12a55  D-Draw-Scientific-1.0-rc1.zip
737eb7cd38356fc638c7c3b3a3673dff89ef89b9f01b4b23fd56042326f2592f  index.html
2b98ea9c5228ad877a3082a6ebb58b7edfc2a27cf48eac16649b078589e976d5  D-Draw-100-GIFs.zip
```

The [verified SDK receipt](verified.json) binds the shipped source to the tested output. The [full regression results](sdk-results.json) cover 109 engine checks and the 120-example legacy gallery in each engine. All checksums for the 13 SDK distribution files passed. Rebuilding the extracted 387-file source set with TypeScript 5.8.3 reproduced the shipped editor byte for byte. Historical evidence remains in place. The complete [local Git bundle](../../output/rc/D-Draw-Scientific-1.0-rc1.bundle) includes development history and checks. Generated downloads are separate.
