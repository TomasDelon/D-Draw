# Independent authoring and validator portability

Date: 2026-12-13. Authoring baseline: `edd51076cb41cd0975c282d0fd1f0ef67ea6ee69`, SDK `1.3.0-dev.0`.

## Independent trials

Six separate Codex CLI 0.177.3 sessions ran with workspace-write sandboxing and the default model selection. The actual model identifier was not exposed in the captured events. Each workspace contained a separately extracted copy of the same npm package, excluding the evaluator and reference fixtures. The agents were instructed not to inspect other directories or prior submissions. This was an instruction and package-isolation protocol, not a proof of an inaccessible filesystem.

The exact prompts, candidate records, artifacts, additional manifests and evaluator reports are retained in the six task directories. All 138 packaged files were checked against the archive after each run; none changed. No operator edited the authored candidate records or artifacts.

| Task | Route | Bytes | Deterministic evaluator |
| --- | --- | ---: | --- |
| Recipe | compiled | 78,520 | Pass |
| Midpoint | compiled | 30,423 | Pass (625 mathematical cases) |
| Revision | revision | 44,645 | Pass |
| Hybrid | hybrid | 88,989 | Pass |
| Direct | direct | 595 | Pass |
| HTML | compiled | 58,497 | Pass |

Aggregate: 12 correctness, 6 route selection and 6 reproducibility checks passed; 6 visual/interaction checks were not run by the offline evaluator. These results establish task-specific behavior, not general intelligence or universal autonomy.

One operator setup correction was necessary: the npm pack metadata had been incorrectly named `package.json` in the common ancestor. It was renamed to `pack-report.json` without changing the submitted bytes or SDK. Agents encountered some failed commands and recovered. The hybrid and direct agents independently diagnosed a Node/Python stdin EOF timeout in the sandbox and used file-backed streams in their own processes. Their final submissions were independently evaluated using the original, unmodified SDK. The first, earlier midpoint trial's prompt/manifest discrepancy is separately corrected in its original report.

## Validator portability fix

The SDK now supplies the original SVG bytes to Python through a regular file descriptor rather than the problematic subprocess input pipe. The existing Python validator, validation rules, timeout, output limit and exact SVG acceptance remain unchanged. A private temporary directory and file are removed on success and failure.

After the fix:

- The dual-mode, hybrid, composition, diagnostics, autonomy evaluator and offline package tests passed.
- The new cleanup regression covers successful validation, malformed input, missing interpreter, and UTF-8 data.
- All six original independent submissions passed the evaluator again with their unchanged artifact bytes.
- Direct and hybrid regeneration succeeded both normally and inside the actual Codex workspace-write sandbox, using only `node probe.cjs`, without a subprocess monkey-patch or escalated permissions.
- The dual-mode browser integration passed in Chromium 153.0.8010.12. The hybrid browser integration passed in Chromium 149.0.7827.55, Firefox 151.0 and WebKit 26.5, with no reported external requests or page errors.

See `validator-fix/sandbox-probe.json`, `validator-fix/dual-regression.json`, and the two browser reports.

## Verification scope

The complete SDK regression passed on the authoring baseline (29 source-bound output reports, source SHA-256 `6cc912523fa1faf4bfe36f4735ed43e8b29d682b294fa58404621f9a5bf844ee`). The source SHA-256 after this validator fix is `45f4a05fc3626434ccf2453d2d7065b73241e61aa06a8bf421c4763fa29d22a6`.

The complete suite was not rerun after this small fix; the targeted checks above apply to the patched SDK. Human aesthetic review and per-candidate browser interaction tests of the six new submissions are not claimed. Native Windows and macOS execution still needs verification. No remote branch or release was published.
