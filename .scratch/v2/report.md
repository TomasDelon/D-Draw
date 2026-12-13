# D Draw 2.0 local candidate

**Recommendation.** Accept this as the next local beta for authoring. Keep the compact source as the durable editing format. Retain the packaged skill and CLI as the primary AI interface. Use the existing MCP tools when a client already has them. The SDK and editor run locally without a service. Version 2.0 names the authoring milestone. The underlying SDK retains its development package identity.

Open the extracted **index.html**, search for **case-47** and drag the plane. Shift-drag to rotate through the poles. Use Home to reset. Append `style(H,warning)`, export an editable SVG, and open it again. Select Animated to play the moving section in a compatible SVG viewer without scripts. The browser editor itself needs JavaScript.

## Language decision

[Research](research.md) and the isolated prototype at f2ca253 informed these choices. See [measurements](results.json) for the alternatives. Counts use o200k_base and exclude common surrounding commands.

- `P=slide(A,B,.3)` and `P=on(AB,.3)` both cost eight tokens. In the first spelling, renaming B to Base leaves two delimited references. In the second, ABase could be a single identifier or a concatenation. The named segment alternative `s=segment(A,B);P=on(s,.3)` costs 13 tokens. Defer that extra object for now.
- The anonymous prototype `cut(sphere(3),plane(1,1,1,1))` costs 16 tokens. The chosen `S=sphere(3);H=plane(1,1,1,1);cut(S,H)` costs 22. Start a spatial scene with `space()`. Names allow changing the plane, styling it or hiding it without rewriting the section. The short horizontal syntax remains available. The prototype spellings are comparisons only.
- Each flat statement defines an object or applies an operation to earlier declarations. Delimited arguments, explicit dimensions and a single previous definition per identifier make reference resolution deterministic. Input is parsed as data. These properties establish useful constraints on the grammar. An optimality claim would require a distribution of tasks, an editing cost, a tokenizer and a defined space of rival languages.
- A domain limits every reader position. A track describes playback. `lock()` couples reader controls to the same phase when desired. `P=slide(A,B,.7)` and `P=arc(O,3,0,180)` work without motion. An orthocenter is computed from its triangle. It has no separate handle.

## Independent authoring trial

The [50 prompts](tasks.txt) were frozen at e72f629, SHA-256 `6fb0a28efe1e1e6a24c86e0421309c33a73c09d15f7a91639b17d60a40b5afc8`. Six fresh author contexts received the relevant packaged skill, CLI and a task subset. Three worked on RC2 and three on the pre-review trial. Groups a/d, b/e and c/f cover 01–17, 18–34 and 35–50 respectively. The new package excluded the challenge solutions. Separation relied on instructions in a shared workspace. The implementer knew the tasks, both rounds used the same model family and each author worked on multiple tasks. Treat the results as descriptive. They cannot establish generalization to unseen subjects.

| Measure | RC2 | Trial |
|---|---:|---:|
| First sources compiled | 40/50 | 49/50 |
| Final sources with verified revisions | 50/50 | 50/50 |
| Revised files, including optional visual corrections | 11 | 7 |
| Median final source tokens | 80 | 54.5 |
| Total final source tokens | 7,839 | 2,611 |
| Median tokens for tasks 35–50 | 113 | 25.5 |
| Median generated SVG bytes | 5,052 | 6,356 |
| Median warm generation time in ms | 9.73 | 9.53 |

Time measures local creation of a revision and artifact in Node 24.24, median of three warm replays per final source, then median across tasks. Concurrency and machine load varied. The timing difference is too small to infer acceleration. Token costs cover trimmed source only. No end-to-end inference time or total prompt consumption was measured. Large hand-projected RC2 examples account for much of the total token difference. The median SVG became larger.

[Original attempts and author notes](trials/) distinguish compilation from meaning. RC2 case 47 used a rotated coordinate convention that omitted the specified world normal. Case 10 showed an altitude crossing without an addressable orthocenter. Trial 06 rejected a midpoint of two fixed points as a rotation center. After review, the candidate accepts all 50 original trial files and seven corrections. This replay does not raise the independent score. Trial 26 compiled with head-to-tail vectors despite the shared-tail request. The author corrected it. Cases 27, 37, 38, 41 and 42 received presentation changes. The gallery is a separate, assisted set. No blanket semantic success rate is assigned to independent drawings.

Four personalization checks append a color or label command to a verified revision. The added instructions cost 5, 5, 8 and 5 tokens against 63, 77, 41 and 31 for the full edited sources. Each changed the artifact, retained the sampled geometry and recovered the edited source. This measures the author instruction. The engine can still recompile the full drawing. The archive also passed [21 CLI edits](resume.json) across seven topics and three modes.

## Evidence and limits

- [Review](review.md) records independent standards and specification findings. [Acceptance results](acceptance.txt) cover the root tests, browsers, layout, geometry, packaging and GIFs.
- All 600 previous editable SVGs reopened in the current editor and SDK. The original 100 studies passed 42,210 numerical comparisons over 20,100 states. The 50 new gallery studies passed 70,063 numerical comparisons over 2,354 samples. These include repeated invariant checks and targeted properties per task. They are not independent correctness proofs.
- A seeded test exercised 128 plane pairs, plane projections, oblique sphere cuts and five additional rotating scenes. It checked 3,813 frames for projected vertex bounds and made 14,080 numerical comparisons. Maximum absolute residual was below 1.4e-11.
- Chromium, Firefox and WebKit each passed 148 checks comparing editor output against SDK bytes and recovering imports. Each passed standalone orbit, cut movement, zoom, reset, hidden edges and script-free playback checks. For cases 07–10, each engine checked 176 keyboard and pointer states and four rejected programmatic edits. Playwright engines on Linux do not establish native mobile or desktop application compatibility.
- [Layout data](layout.jsonl) cover corrected independent samples and the gallery. The test samples a still once and a moving scene at 49 phases. The gallery had 723 measured labels in 1,202 frames. No label-to-label or label-to-marker box overlaps or clipped markers or text were flagged. The RC2 author sample flagged overlaps in case 07. The metric excludes strokes through labels and deliberate point coincidences. Counts vary because the spatial renderer supports orbit sampling. Font substitution and arbitrary drags can change the result.
- [Extracted editor checks](ui.json) selected all 50 challenges and tested a source edit. Cases 08 and 15 warn about conservative bounds. The upper semicircle stays at y ≥ 0. Reflecting the circle about y = x gives a circle centered at (−1, 1) of radius 2. Both fit the chosen views. P and its projection coincide at the initial endpoint of 08. Drag inward to separate them.
- In the exported animations, four adjacent point labels in cases 16, 27 and 33 were measured at 385 instants per loop. The largest relative displacement was 1.95 SVG units or less per step. This tests those labels at a fixed sampling rate, without guaranteeing every interaction or display refresh rate.
- The camera is orthographic. Hidden edges use adjacent face normals on individual convex solids. Arbitrary mutual occlusion, arbitrary mathematical expressions and arbitrary surface intersections are outside this build. Spatial cuts use one moving plane and an origin-centered sphere. A moving plane cannot also drive a fixed projected foot or a fixed intersection line. Meshes, curves and autonomous SVG loops use finite samples. For exact states use the numerical sampler. Interactive gestures do not persist as source edits.
- The initial 100 studies have three modes in both themes. The 50 additions ship in the requested mode in both themes. All 700 exported SVGs were hashed and imported from a fresh extraction. All nine GIFs were decoded and checked for changing frames. Opening an interactive SVG as an image shows its poster.

## Release checks

All 208 root tests and the complete SDK suite passed. The [SDK report](sdk-results.json) and [verification receipt](verified.json) identify the exact tested SDK by digest. An offline source extraction rebuilt the same 662,596-byte Studio page byte for byte. All packaged checksums matched. The frozen SDK pair is separate from the user archive. For a CLI-only setup the extracted SDK directory contains both the skill and the compiler. The skill ZIP alone contains instructions and references.

## Reproduction

Run from the checkout with the repository's development dependencies, Node 24, Playwright browsers and local FFmpeg with librsvg. For authoring measurements expose js-tiktoken 1.0.21 to Node. Unpack the candidate and the frozen SDK pair into separate folders. Use the prior RC2 extraction for the upgrade check. The package builder requires a new output directory.

```sh
npm run build
node --test tests/*.test.mjs
(cd sdk && npm run test:all && npm run test:media)
node checks/authoring-v2.cjs "$PAIR/rc2" "$PAIR/trial"
node checks/layout-v2.cjs "$PAIR/rc2" "$PAIR/trial"
node checks/studio-invariants.cjs
node checks/studio-upgrade.cjs "$RC2"
node checks/geometry-v2.cjs "$CANDIDATE/sdk"
node checks/space-invariants.cjs "$CANDIDATE/sdk"
node checks/trial-replay.cjs "$CANDIDATE/sdk"
node checks/studio-consumer.cjs "$CANDIDATE"
node checks/studio-resume.cjs "$CANDIDATE"
node checks/studio-challenges.cjs "$CANDIDATE"
for engine in chromium firefox webkit
do
  STUDIO_BROWSER=$engine node sdk/test-problems.cjs
  STUDIO_BROWSER=$engine node sdk/test-spatial-browser.cjs
  STUDIO_BROWSER=$engine node checks/domains-v2.cjs "$CANDIDATE"
done
node scripts/studio-examples.cjs output/new-collection --gif
```

Candidate ZIP SHA-256 `6c835d28097dc3970d5139cec1b4d09e24fad4a007f9cf2cb5f9c2e0758253a9`. Frozen SDK pair SHA-256 `237b964bb3c779ebac472e849f3a1dec332f8fd63c6538e580c3fe2ec9b6f503`. Preserve the previous folder and original sources for rollback. There was no remote publication, repository rename or infrastructure change.
