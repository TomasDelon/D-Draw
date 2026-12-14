# Linked functions review

Seven examples exercise three mathematical families. [The authoring guide](../../sdk/skills/math-diagrams/references/linked-functions.md) records the inputs and limits. [The ledger](parity-c.md) counts 26 verified direct replacements, 21 partial and 22 legacy. The rolling cycloid was already implemented and is now checked against the historical geometry.

The direct sources share a bounded playback position. Drag, keyboard and replay operate on that position. The Gaussian interval keeps a selected side through contact. The rose uses a local search in the right view and unambiguous parameter selection on the left. The derivative uses the existing symbolic engine, bundled with the portable package. Rebuild that module after edits to the engine.

Run from the repository with the SDK's development dependencies and browser installed.

```sh
node sdk/scripts/symbolic-build.mjs
node sdk/scripts/studio-build.cjs
(cd sdk && npm run test:geometry && node test-package.cjs && node test-studio.cjs)
node checks/scientific-parity.cjs
node checks/linked-signals.cjs sdk output/signals-check
```

The packaged SDK passed the same browser check using its extracted directory as the first argument. Offline Chromium exercised seven sources at 720 px dark and 360 px light. All 42 SVGs reopened in Studio. In both sizes, all 145 sampled tangent positions cleared both extrema labels. The test seeks by keyboard, drags after zoom, checks the final frame holds, and verifies that the left interval boundary stops at the mean. Seven GIFs decoded to 144 frames apiece. The previous review's 216 SVGs recovered and re-embedded byte-for-byte. The existing Studio suite passed 600 round trips.

These checks do not establish physical touch behavior, arbitrary label clearance, complete discovery of all extrema or performance parity. The motion controller applies to the new single-parameter figures. The formula and numerical ticks of the original Gaussian density are still absent. The prior renderer stays available. Continue with the remaining direct cases, keyboard access and performance before independent qualification.

The combined local archive includes 47 sources, 258 SVGs and 24 GIFs. SHA-256 `c2961dd7c6c6d814287ee7cd8bdd4958ab2baa8c05d48d43d6ab67ae1369f25a`.
