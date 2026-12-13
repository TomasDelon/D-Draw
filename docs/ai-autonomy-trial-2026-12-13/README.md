# AI autonomy trial: midpoint construction

Date: 2026-12-13
SDK: `1.3.0-dev.0`
Agent: Codex CLI, isolated authoring run
Task: author an interactive midpoint construction from a natural-language request using the Math Diagrams skill and public SDK.

## Task contract

Create a data-only construction with free points `A` and `B` in `[-2,2]^2`, initially `A=(-1,0)` and `B=(1,0)`, and their midpoint `M`. Show segment `AB`, labelled points, and distance `AM`. Use viewport `[-3,3]^2`. Preserve `2M=A+B` and `AM=|AB|/2`, including coincident points. Use semantic point IDs `A`, `B`, `M`, shape ID `AB`, and a distance readout with points `[A,M]`, label `AM`, linked to `AB`.

The original prompt is in [prompt.md](prompt.md). The first unmodified agent output is preserved under [original](original/). The corrected artifact is under [corrected](corrected/).

## Outcome

The first Codex submission generated a valid compiled interactive SVG and the mathematical construction itself was correct. Its readout linked to point `M` instead of segment `AB`. The original candidate therefore fails the tightened task evaluator. However, the supplied `prompt.md` omitted the manifest's explicit requirement to link the readout to `AB`. This is a prompt/benchmark mismatch, not evidence that the agent ignored an instruction it received. The original trial cannot be used as a strict full-contract autonomy score.

The evaluator was strengthened to assert the readout's exact label and link. The initial candidate was preserved unchanged. The only correction to the candidate specification was `readouts[0].link: "M" -> "AB"`, followed by a fresh compile. That correction was made by the integration operator, not autonomously by Codex. A follow-up run used the older system Codex CLI (0.130.0); after config parsing and model catalog errors, the request failed with `model_not_found` for `gpt-6.1-sol`. Do not count this as an autonomous repair success.

The corrected candidate passed the deterministic evaluator:

- Correctness: 2 passed, 0 failed.
- Route selection/autonomy: 1 passed, 0 failed.
- Reproducibility: 1 passed, 0 failed, including two cold builds and source preservation.
- Visual interaction in the offline evaluator: `not-run` by design. The evaluator never claims browser or aesthetic checks passed.

See `original/evaluation.json`, `corrected/evaluation.json`, and `original/evaluation-exit-code.txt`.

## Independent browser validation of the corrected candidate

The corrected SVG was opened as a real SVG document in Chromium 149.0.7827.55 and exercised with a pointer drag on `A`.

- The drag changed the point parameters.
- Midpoint identity residual: `0`.
- Half-distance residual: `0`.
- Script-free current-state SVG export: 2,245 bytes.
- Export contained no script element.
- At a 360 px viewport, SVG width was 360 px.
- Browser page errors: none.

The visual audit ran separately in Chromium 153.0.8010.12: 3 labels, 0 overlaps, 0 off-canvas labels, and no audit errors. The full synthetic visual-audit test suite also passed independently in Firefox 162.0 and WebKit 27.2. These are geometric layout checks, not a substitute for human aesthetic review.

See `corrected/visual-audit.json` and `corrected/interaction-test.json`.

## Full SDK regression

`npm run test:all` completed successfully on the infrastructure branch. The verified source SHA-256 was:

`6cc912523fa1faf4bfe36f4735ed43e8b29d682b294fa58404621f9a5bf844ee`

Notable results:

- Browser engine suite: 109/109 in Chromium 153.0.8010.12, Firefox 151.0 and WebKit 26.5.
- Browser gallery: 120 diagrams, 116 theme changes, 320 additional viewport checks per engine, with no browser errors or network requests.
- Diagnostics: 115 catalog/producer cases passed.
- AI autonomy evaluator: 24 tests passed, including rejection of wrong routes, incorrect readout semantics, hidden artwork, modified revision lineage, tampered artifacts, external HTML resources and path traversal.
- Visual audit regression: passed in Chromium. Separate Firefox and WebKit runs also passed.

## Environment note

The Atlas/ReMCP Linux user did not have all Playwright WebKit shared libraries installed system-wide and no sudo password was available. For this test run, the missing Ubuntu runtime libraries were downloaded and extracted under `/tmp/md-webkit-deps`, and the two cached Playwright WebKit launch wrappers were backed up and locally adjusted to expose those user-local libraries. This was an execution-environment workaround only; it is not part of the repository. On a fresh machine, install the supported Playwright browser dependencies using the normal `playwright install-deps` setup instead.
