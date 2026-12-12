# Alpha.17 release report

## Scope

Four data-only mathematical families now use the same retained study renderer and version 1 design profile. Curve and projection studies are joined by dependency graphs and sphere sections. The exact native originals remain available as compatibility exports. `variant: "configured"` provides a new composition for triangle, vector, secant and sphere. This is a migration path rather than a full replacement of the original engine. See `CONSTRUCTIONS.md` and `VALIDATION.md`.

## Verification

The compiler passed seven check groups, including 431 sampled mathematical states for inversion, triangle projections and affine transformations, invalid-domain rejection, deterministic output, profile capability reporting and sequential/parallel equivalence. The final compiler matrix contains 36 SVGs (six specifications, three profiles, two themes) and corresponding script-free alternatives. The largest is 53,037 bytes.

Chromium 144.0.7559.96 passed all 36 document tests, 126 preset transitions, 14 drag tests and 342 sampled states, including invalid host parameter edits, undo and static export. It also passed inline integration on a narrow viewport, static visibility with scripting disabled and fallback after a blocked embedded document. The compatible-host test verified successful trusted inline mounting, destruction back to the poster and default static behavior. No page errors or external HTTP requests occurred in those tests. The previous regression suites also passed after the configuration and validator changes (before the final cross-realm parameter patch, which applies to new validated data families).

The independently authored Varignon SVG passed 16 real drag samples, undo and script-free export on Chromium 149.0.7827.55 and Firefox 151.0 on Atlas. WebKit failed to launch because `libwoff2dec.so.1.0.2` is missing. The compiled matrix was tested in Chromium only; Firefox evidence is for the direct benchmark artifact, not the whole SDK. The audit is a controlled test of reviewed code, not a sandbox for unknown scripts or proof of general correctness. The restricted static validator is intentionally narrower than general SVG.

## Independent AI authoring trial

Two fresh Codex CLI 0.177.3 sessions received the same Varignon theorem brief, with low reasoning effort. One authored a data specification; the other authored the SVG directly using the resolved style and required mathematical API. Both sessions were isolated from each other. The exact model ID was not recorded. Original outputs were preserved by SHA-256. The evaluator compiled the specification and separately reviewed and audited the direct SVG. Both passed independent area, midpoint and parallelism checks through 17 sampled browser states.

| Metric | Compiled | Direct |
| --- | ---: | ---: |
| Authoring wall time | 35.088 s | 90.759 s |
| Output tokens | 816 | 3,374 |
| Input tokens reported | 48,138 | 103,613 |
| Cached input tokens | 33,792 | 88,960 |
| Source bytes | 1,457 | 7,573 |
| Source lines | 26 | 162 |
| Final SVG bytes | 33,758 | 7,573 |

Compilation and independent evaluation happen after the authoring times. The direct submission is smaller and does not implement zoom or the standard host messaging protocol. It is not a feature-equivalent output. These two observations on one problem do not establish a general advantage for either mode. Full evidence is under `benchmarks/varignon/`.

## Remaining limits

The exact native engine and some older registered compositions still have restricted configuration coverage. Complete engine migration, a broader declarative mathematical vocabulary, multiple independent authoring trials and full Firefox/WebKit testing remain necessary before a stable release. No arbitrary direct program can be certified safe or mathematically correct by structural checks or finite tests alone. Hosts that prohibit scripting will display only the static fallback. No host-specific exception is required for SVG generation.
