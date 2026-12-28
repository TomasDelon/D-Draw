# Compact authoring experiment

Run from the root with Node 24, the SDK development tools, Chromium and optional js-tiktoken 1.0.21 available for the measurement script.

```sh
node gallery/author-index.cjs --check
node checks/author-compatibility.cjs output/gallery/D-Draw-Gallery.html
node sdk/test-start.cjs
node sdk/test-inline-drag.cjs
node checks/inline-drag.cjs
node checks/author-cost.cjs
node sdk/test-package.cjs
```

After changing the gallery inventory, run `node gallery/author-index.cjs` to refresh the packaged source index. It references already packaged examples when possible. The compiler never reads the index to resolve drawing statements.

## What was measured

Six predefined requests used a flame, a double pendulum, a rolling wheel, a stack automaton, a caustic and a vibrating membrane. Four change an input. Two reuse an existing example without changes. The test verifies recovered source against the original with independent substitutions. The full sources total 2,244 o200k_base tokens. Search and creation commands total 105 tokens and their trimmed replies total 154. This counts strings, excluding shell wrappers, instructions, checks, visual inputs and model reasoning. The command durations include process startup and file writes on a shared machine.

Three additional programs use a cubic tangent, a cosine graph and a radial arm. Explicit drivers and handles cost 125 source tokens versus 99 inline. Static, interactive and animated SVG bytes agree between forms. Two viewport widths were tested with pointer movement on the related quadratic, sine and radial examples. The browser test checks movement, while sampled coordinates and revision tests check the underlying model.

The complete SDK test suite invoked by npm test passed. All 608 original dark gallery outputs matched the published offline payloads byte for byte after fixing the rounded endpoint case. This comparison checks compatibility, not the teaching quality of every prior drawing.

These are developer-authored tasks. They do not measure an independent model's ability to invent new illustrations. For a fair comparison with a ten-minute raw SVG session, reserve unseen briefs, keep the same model, tools and time limit, record all tokens and elapsed time, and judge anonymous renders and pointer recordings against independent invariants. Reject visually attractive outputs with wrong geometry. Stop iterating on a brief when the acceptance criteria hold or further attempts cease to improve the result.
