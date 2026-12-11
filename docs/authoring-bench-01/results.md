# AI authoring benchmark, round 01

Date: 2026-12-11. Baseline: alpha.4, commit `33c09ec7c5bae1442a16aba235a9e2e0d0f8216a`. This is a research benchmark, not a new stable release.

## Protocol

Two independent, ephemeral Codex CLI 0.174.0 sessions received separate unfamiliar briefs and identical common instructions. Each worked in a separate disposable `git archive` of the baseline with its own installed dependencies. The CLI used workspace-write sandboxing, ignored user config, and requested low reasoning effort. Exact model ID was not recorded. No feedback or evaluator tests were supplied before either session completed. Agents could read local SDK documentation and source and run their own short checks. The submissions were copied byte-for-byte, verified by matching SHA-256 hashes, and preserved under `examples/benchmark-*.mjs`. A read-only directory comparison excluding generated bundles, runtime, output and node_modules found only each new source file. Original research branches were not modified.

Prompts: [S01](snell-prompt.txt), [C01](bisection-prompt.txt). Metrics: [session telemetry](session-metrics.json), [independent evaluator](evaluation.json).

| Metric | Snell refraction | Bisection |
| --- | ---: | ---: |
| Completed session wall time | 86.344 s | 64.648 s |
| Source lines | 68 | 61 |
| Source bytes | 3253 | 2695 |
| Reported input tokens | 264871 | 287006 |
| Cached input tokens | 244096 | 262016 |
| Uncached input tokens (difference) | 20775 | 24990 |
| Reported output tokens | 3197 | 2353 |
| Label mode | numeric | discrete |
| Largest sampled standalone SVG | 91147 B | 97875 B |
| External feedback before first submission | 0 | 0 |

Wall time includes agent reading, tool calls, coding and self-checks. It is not measured time to first emitted file or time to first visually acceptable output. The sessions ran concurrently; timings are not controlled serial latency measurements. Token totals are cumulative CLI telemetry, including repeated context and cached inputs, not prompt sizes or billing estimates. Output reasoning tokens are recorded in the JSON as reported; do not add them a second time without confirming accounting semantics.

## Independent acceptance

- Snell: 136 angles, including critical-angle neighbors, normal incidence and off-grid decimals. Verified reflection geometry, Snell's relation, absence of the transmitted ray during total internal reflection, the critical tangent, finite endpoints, and inverse handle mapping.
- Bisection: all seven brackets, checked against an independent dyadic-grid calculation using sqrt(2). Verified true-scale interval geometry, function midpoint, and which half survives.
- 286 renders across light and dark themes. No label-box warnings. Both satisfied the 120000-byte goal.
- Chromium 149.0.7827.55 and Firefox 151.0: 84 API/timeline updates and 16 real mouse/keyboard/reset actions combined, with zero browser errors and zero external HTTP requests. Static exports contained no script.
- After adding the preflight and its four tests, the complete regression suite passed 164/164; all nine original mathematical examples also passed.
- Manual inspection found one semantic typography defect in the original bisection submission: `[ell,m]` instead of `[ℓ,m]`. The mathematical solver and geometry still passed. The late-stage bracket is very narrow at mobile width, faithfully reflecting the scale; a labeled magnified inset could make this clearer. The original source is unchanged.

Evidence: [Snell default](snell-initial.png), [total internal reflection](snell-tir.png), [Snell at critical angle on phone](snell-phone.png), [bisection initial, with defect](bisection-initial.png), [bisection step 6 on phone](bisection-phone.png).

## Improvements made after scoring

1. Introduced a single [AI authoring guide](../AI-AUTHORING.md) to reduce navigation between source and documentation.
2. Added `checks/custom-recipe-check.mjs`, an author-facing preflight covering representative samples, both themes, byte budget, and a focused TypeScript-AST lint for cooked escapes inside `String.raw` substitutions. The lint catches the actual bisection mistake, including variants like a cooked `\\theta` escape. It is intentionally heuristic.
3. Created `examples/custom-bisection.mjs` as a separately identified evaluator-corrected version. Its only changes from the first submission are the escaped LaTeX substitution and recipe ID. Both its light/dark sampled renders and the new authoring tests pass.

## Reproduce evaluation

```sh
npm ci --ignore-scripts
PLAYWRIGHT_MODULE=/path/to/playwright node checks/authoring-round01.mjs chromium firefox
node checks/custom-recipe-check.mjs examples/custom-bisection.mjs
npm run verify
```

The first-submission evaluator intentionally leaves the visual defect in the evidence. It does not claim that bounding-box checks catch semantic TeX errors.

## Next controlled round

Compare the original documentation against the new concise entry point using the same model, same unseen briefs, same effort, controlled cache conditions and equal budgets. Record first-submission accuracy, authoring time, tokens, self-edits, reviewer corrections, file size and real browser results. Use more than two tasks and randomized assignment before drawing conclusions about improvement. Round 01 only establishes feasibility on two examples, not a general success rate or measured gain from the new documentation. WebKit and native ChatGPT interaction remain unverified.
