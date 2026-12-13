# AI autonomy submission benchmark implementation plan

Goal: evaluate six offline submissions through the current installed SDK without changing frozen qualification inputs or runtime code.
Architecture: data-only candidate records reference artifact files; a Node evaluator rebuilds through public SDK APIs and applies task oracles. Python's standard XML parser checks the restricted direct drawing. No candidate JavaScript is executed.

- [x] Define tasks and shared output contract in manifest.json and README.md.
- [x] Implement evaluator.cjs using generateDiagram, revision APIs and construction validation/evaluation; separate correctness, route choice, reproducibility and unrun browser evidence.
- [x] Add explicitly authored fixtures and a fixture builder; cover successful evaluations and malformed, wrong-math, wrong-route, altered-artifact, lineage and path failures in test.cjs.
- [x] Rewrite the authoring skill with verified route and HTML commands.
- [x] Run focused tests and existing SDK core/qualification checks as available; inspect scope and commit locally.

Review focus: missing selected tasks must fail; candidate code must not execute; source must survive evaluation unchanged; revision lineage must derive from the specified seed; skipped visual checks must remain unverified. Dependencies required for existing tests will be reported explicitly.

Verification: 22 new regression tests passed; npm run test:core passed (including infrastructure and offline package checks). Node syntax checks, Python AST parsing, and the existing TypeScript-backed source-index --check passed. No linter/typecheck script is configured in sdk/package.json. Temporary offline tooling was installed under /tmp from cached tarballs; repository dependencies/version were not changed. Qualification passed Chromium and Firefox; WebKit is blocked by missing libwoff2dec.so.1.0.2. The benchmark itself always leaves browser evidence not-run.
Existing component and hybrid browser tests also passed in Chromium and Firefox; the default all-engine composition suite is blocked at WebKit for the same missing library. Standalone evaluator CLI passed all six fixtures with all six visual checks explicitly not-run.
