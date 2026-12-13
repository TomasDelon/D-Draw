# D Draw · 2026-12-13

Restored the 32-commit bundle at 8b3bf4c on OCI Linux arm64. GitHub main was 12e8936. Work stays on beta/ai-authoring. The original source, fixtures and archived evidence remain available in the handoff. No publication.

## Smaller discovery response

The isolated npm consumer test first failed because the old CLI returned full objects for the brief request. It now checks every registered and configurable ID against the full catalog, checks the defaults and bounds the response size. The complete response stayed byte-identical. With Node 22.23.5 and js-tiktoken o200k_base, including the newline, the response went from 6,376 bytes / 1,450 tokens to 621 bytes / 144 tokens. This measures discovery only. No drawing or style defaults changed.

From sdk/ run `node test-package.cjs`, `npm run test:diagnostics` and `npm run test:autonomy`. All passed, including 115 diagnostic cases and 24 evaluator tests. The baseline core suite passed including 351 warm/cold comparisons. A revision of examples/construction-affine.json replacing /input/points/1/initial with [1,0.5] verified and rebuilt byte-for-byte. The root animate API produced a 24-frame GIF using local FFmpeg with librsvg.

## Remaining checks

Node 24.24.0 with local FFmpeg passed 202/203 root tests. Only orthogonal-projection differed in a separate scan of all 68 reference hashes. Node 22.23.5 produced the same mismatch before edits. Preserve the reference and investigate the difference. Browser interaction, cross-platform visual equivalence and independent review remain open. The Pocock starter bundle was absent, so these checks were run directly.

Static graphs use the root GraphFigure API in docs/SCIENTIFIC-CONNECTIVITY.md. They are outside the portable recipe registry. Next measure how much input is needed for an editable graph using the existing renderer and shared profile.

## Local skill and optional MCP adapter

Use the CLI by default. Codex CLI 0.177.3 returned one enabled math-diagrams skill from the SDK via skills/list in the checkout. This checks discovery only. The skill entry fell from 1,415 to 329 o200k_base tokens compared with 8b0c83f. The guide loads separately. The offline npm consumer test passed with zero runtime npm dependencies.

The stdio test failed on the missing tool before implementation, then passed with local FFmpeg. A separate Node 24.24.0 comparison checked all 28 IDs × two themes byte-for-byte against generateDiagram. A vector SVG also matched revision-create. The user audience annotation is a hint. Actual client context usage remains unmeasured.

Chromium 149.0.7827.0 on Linux arm64 with Python Playwright 1.61.0 passed test-portable-browser.py integration and matrix in light and dark (30 diagrams and 112 presets each, no reported network requests or page errors). This exercises the existing host and compiled fixtures. No new in-browser compiler. Firefox, WebKit and automatic agent invocation were not exercised in this run.

## Static custom graphs from JSON

The root CLI now accepts a compact topology and delegates to the existing layer layout, profile, graph renderer and direct SVG validator. Node 22.23.5 and Python 3.12 reproduced the mediation SVG in a clean source archive without node_modules or a build. All 39 authoring and scientific tests passed there. Compared with the handoff, the 13 original SVGs and gallery HTML remained byte-identical.

The tracked mediation JSON took 80 o200k_base tokens including whitespace, and its SVG took 6,007. This compares artifact sizes only. Inspection in offline Chromium at 520 × 300 covered the light example and a dark variant adding ["X","Y","c"]. All four original paths stayed fixed. The compact route is static and requires the repository. No automatic crossing resolution or independent review was tested.

## Short interactive inputs and graph examples

Starting from 783f210, the SDK validators expand concise inputs before applying the existing checks. The original source stays editable in the revision. The checkout CLI also exports curve sweeps using FFmpeg with librsvg. The optional encoder is outside the npm package. Graphs remain static.

On OCI arm64 with Node 24.24.0, SDK test:core passed including a clean offline consumer, four compact revision rebuilds and 351 warm/cold frames. Chromium 149.0.7827.0 passed test-short-browser.cjs for vector reconstruction and orthogonality, sphere area and tangency, coincident secants and 25 oscillator states. The three-second oscillator GIF decoded to 60 distinct frames. The source files measured 17 tokens for the vector, 14 for the section, 23 for the parabola and 33 for the oscillator with o200k_base, including newlines. Counts exclude instructions and tool calls.

All 41 focused authoring and scientific tests passed. The root suite passed 207 of 208 with the pre-existing orthogonal-projection reference mismatch. No fixture update. Firefox and WebKit remain untested for these changes. No remote writes.

## Minimal defaults and motion

The compact curve now draws arrowed axes and omits the grid, numbering, function caption and numerical readouts by default. Explicit readouts use whitespace between quantities. The parity JSON uses 144 units between centers and loops of size 35. The historical hand-authored automaton stays intact. The GIF returns continuously to its starting point.

Node 24.24.0 passed SDK test:index and test:core, the offline consumer and 41 authoring/scientific tests. Chromium 149 passed the portable integration and 30 diagrams per theme with 112 presets each. In test-short-browser.cjs the maximum change in label offset relative to the moving point was 2.14 SVG units in one 60-step oscillator drag. The interrupted placement test resumed within one pixel. Reduced motion bypassed interpolation. These measurements cover the sampled gestures. Firefox and WebKit were not rerun. The new defaults and embedded runtime change output hashes, so retain the previous bundle for exact historical rebuilds.
