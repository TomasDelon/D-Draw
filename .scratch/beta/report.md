# Functional beta review

Local build 49421c2 on beta/ai-authoring. The next decision is whether to stabilize this scope as a release candidate. No remote changes.

## Try it

Run `node sdk/scripts/section-gallery.cjs` and open [the gallery](../../sdk/output/section-gallery/index.html) locally. Drag the plane and Shift-drag through the poles. Add the radius, switch solids, select Animated and save the editable SVG. See [the CLI workflow](../../sdk/skills/math-diagrams/references/sections.md) to recover or change it. The download includes generation settings and original source. Opening a drawing or rotating the camera does not persist reader gestures.

## Evidence

Node 24.24.0, Linux arm64, offline Chromium 149. Results for `cut(sphere(2),1)` without the radius mark. Median of five fresh CLI processes including file writes and 200 warm API revisions excluding disk and viewing. These timings describe one run on this host.

| Mode | SVG bytes | Portable bytes | Cold CLI ms | Warm API ms | SVG tokens | Source response tokens |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Static | 1174 | 1506 | 58.705 | 0.290 | 430 | 9 |
| Interactive | 6223 | 6563 | 59.727 | 0.274 | 1971 | 9 |
| Animated | 11745 | 12081 | 63.536 | 0.531 | 6638 | 9 |

The measurement script uses o200k_base. Initial expression 8 tokens, radius suffix 1, revised expression 9, JSON patch 24, skill entry 273, section guide 503, brief discovery 180. These are isolated strings. The clean consumer runs simulate an agent's documented CLI steps. No independent model trial or conversation cost is claimed.

- Offline gallery verified pointer drag, 12 recoverable downloads and a 375-pixel viewport. The packed SDK recovered and verified all three sphere modes. The offline npm consumer retained 28 registered IDs and zero runtime npm dependencies.
- SDK core, diagnostic, autonomy, browser and portable suites passed. Includes 351 warm/cold comparisons, 115 diagnostic cases, 24 evaluator checks, existing label motion and interruption behavior, 56 single and 224 matrix renders. Section browser checks passed separately after extending coverage. No new section labels are rendered by default.
- In 2,401 samples over a six-second cycle the worst observed normalized radius error was 0.000525 or less for the sphere and zero for the cylinder. Tested image playback, initial and fallback frames, both poles, near-edge-on view, keyboard, reset and zoom. This is a sampled result for the measured case.
- The projection vector changed from [3,4] to [2,-3] and the parabola tangent moved from 1 to −1. Both JSON edits verified and rebuilt byte-for-byte. The compact suffix is confined to horizontal sphere and cylinder cuts.
- Root suite passed 207 of 208, including the stdio MCP test. The sole mismatch was orthogonal-projection. Both the original archive and this branch produced the same non-reference digest. See [baseline](issues/01-baseline.md). No reference was updated.

## Standards

Review of 265733d through 1080cf9 found two tracker violations, one theme documentation ambiguity and three maintainability concerns. Numbered tickets now record outcomes. The collection theme promise is scoped to the existing collection. Format extensions and routing predicates are shared and camera variables have explicit names. The isolated direct validator test caught an eager dependency during consolidation. The dependency is now confined to routes that use it and the core suite passed again.

## Spec

Three correctness findings and two coverage gaps. Embedded revision IDs now detect source changes that preserve normalized geometry and altered ancestry. Hybrid source reads refuse to emit embedded artwork. Animated tangencies retain the fallback point. Both poles and plane movement near them now have browser coverage, which also caught unwanted native Shift-drag panning. Metrics and JSON edits are recorded above. No scope creep was reported.

## Limits and next decision

Approve stabilization of this horizontal-section scope if the interaction and source handoff feel right. Keep curves and vectors on existing JSON. Standalone animation uses fixed-camera SVG animation and needs a compatible viewer. Controls require an SVG document that permits scripts. Portable recovery requires an unmodified file and matching build. It detects divergence without authenticating authorship. Firefox and WebKit remain unverified. Resolve the legacy reference discrepancy before release.

## Reproduction

From the repository run `node --test tests/*.test.mjs`. In sdk run `npm run test:core`, `npm run test:diagnostics`, `npm run test:autonomy`, `npm run test:browser`, and `npm run test:portable` with the project development dependencies, Python Playwright, Chromium and FFmpeg available. To measure, run `node scripts/measure-sections.cjs` with js-tiktoken accessible on NODE_PATH. Use the same runtime for exact revision checks.
