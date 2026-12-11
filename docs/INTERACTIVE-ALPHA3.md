# Interactive SVG research alpha.3

Research candidate based on `381d1a46` (alpha.2), not a stable release. A pre-existing uncommitted alpha.3 implementation was recovered in an isolated worktree. The original checkout was not modified. This branch adds three independently authored custom recipes, their acceptance tests, profiling and the authoring guide.

## Changes

- Trusted JavaScript recipe compilation without editing the catalog; one scene builder for poster, live geometry and static export.
- Scalar and two-coordinate handles; exact inverse projection; linked constraints; geometry, keyboard, reset and undo/redo checks.
- Compact self-contained GZIP/base64 SVGs, optional relative shared runtime and exact precompiled MathJax glyphs for fixed or bounded discrete labels. Dynamic labels retain the existing typesetter.
- Shared timeline sampler for interactive playback and local media export.
- Seven custom recipes: sine, DFA, inclined plane, RC circuit, triangle area, affine projection and signed integral.
- Original catalog and stable static renderer remain supported.

See [custom recipes](CUSTOM-RECIPES.md), [handles](HANDLES.md) and [timelines](TIMELINES.md).

## Verification

Run on Atlas, Linux, Node 22.22.1 and npm 9.2.0 on December 11, 2026.

- Clean alpha.2 checkpoint: 118/118 automated tests, nine mathematical examples, 18/18 Chrome browser checks.
- Recovered alpha.3 candidate: 146/146 automated tests, nine mathematical examples, 18/18 Chrome browser checks.
- With three added compositions: 152/152 automated tests, all nine original mathematical example checks.
- Decoded tangent GIF: 520 × 300, 80 frames, 4 seconds, 20 fps. Contact points and slopes 3, 0, -3, 0 checked on actual decoded frames at 0, 1, 2, 3 seconds. Poster PNG 1040 × 600.
- Final Playwright 1.61.1 matrix: 16/16 Chromium 149.0.7827.55, 16/16 Firefox 151.0. WebKit WPE failed to launch due to missing libwoff2dec.so.1.0.2; the GTK fallback failed due to missing libmanette-0.2.so.0. No browser compatibility verdict for WebKit or native ChatGPT is implied.
- Visual review of actual Chromium screenshots: [triangle at phone width](alpha3-evidence/triangle.png), [affine projection in dark theme](alpha3-evidence/affine.png), [signed integral](alpha3-evidence/integral.png).

## Local size and authoring measurements

Three sequential compile/export samples per recipe with Node 22.22.1, from `checks/custom-recipe-profile.mjs`. Bytes are decimal. Median compile time includes module collection, transpilation and glyph preparation; repeated compact exports may reuse the packed runtime. These are not end-to-end chat latency measurements or independent AI authoring trials.

| New example | Source lines | Median compile ms | Compact SVG bytes | Classic SVG bytes | Shared document bytes |
|---|---:|---:|---:|---:|---:|
| Triangle area | 28 | 1305 | 896869 | 2309086 | 11281 |
| Affine projection | 39 | 87 | 56613 | 118767 | 15869 |
| Signed integral | 24 | 1309 | 906817 | 2318732 | 21377 |

The shared runtime is additional: 2,297,809 bytes for triangle, 102,902 bytes for affine projection and 2,297,359 bytes for signed integral. It is not included in the shared-document column. The compact SVG column is self-contained. Fixed-label affine projection benefits from removing the dynamic typesetter; the dynamic examples still include it. Compression preserves the original script bytes after decompression.

The initial alpha.3 Chrome gesture run recorded sphere preview median/p95 16.9/22.6 ms and torus preview 14.4/19.4 ms (32 input-to-DOM samples each). The full sphere update was 105.4/152.4 ms (12 samples). These are not paint times or FPS, and should not be directly compared with earlier runs of different sample sizes.

## Remaining work

- Reduce dynamic-label cost without replacing the approved vector typography or weakening continuous parameter semantics.
- Add an explicit per-recipe revision to persistence, separate from the snapshot format version.
- Further verify pointer cancellation, physical touch hardware, multi-root inline host lifecycle and Safari/WebKit in a compatible environment.
- Benchmark independent AI authoring sessions on unseen compositions, including source tokens and time to first acceptable output. The current source-line and local compile measurements are not substitutes.
- Continue the existing 3D constraint, timeline export and scientific coverage roadmap. Native ChatGPT display research remains separate.
