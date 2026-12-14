# Interaction and full-detail baseline, roadmap 011–020

Measured on 2026-12-14 at checkout 3194f91 with other uncommitted workspace changes present. No interaction source was changed in this pass. Tests used the imported headless Chromium and offline local SDK. These results are not a complete sign-off of 011–020.

## Verification

- `node sdk/test-viewport.cjs` passed: nine representative families reached viewport bounds and fit; it also checks that fitting a rotated sphere preserves the orbit.
- `node sdk/test-tube-orbit.cjs` passed at widths 365 and 728: all tube faces matched static projections after orbit, reset, material cycle and keyboard turn.
- `node checks/viewport-audit.cjs` passed all 16 checks across classic, lab, spatial and tube: limits, fit fallback, shape double-click, simulated touch pinch plus keyboard, and a representative drag without a zoom change. The density check is coarse.
- `node checks/orbit-direction.cjs` passed its sampled horizontal drags in both directions for section, spatial and tangent-plane views. This does not establish every renderer or pole crossing.

The 0 key provides fit when artwork covers the background. The viewport audit checks that fallback. Existing full-detail tube rendering reuses vertices and retains faces; the tube regression compares projected faces with static output. Neither test establishes equivalence of every stroke, label or raster pixel during every gesture.

## Performance

`node checks/orbit-speed.cjs` generated the current full-detail trefoil and ran 50 positions in each format, one per animation callback at 728 × 440. On this shared host HTML median was 28.8 ms and p95 52.7 ms; standalone SVG median was 27.3 ms and p95 42.1 ms. The command exited 1 because both miss its median <23 ms and p95 <35 ms thresholds. It verified at least 48 distinct path samples, a changed view on release and Home restoration before asserting the budget. This is one run, not a controlled comparison or physical display latency; repeat on a quiet host. The benchmark does not separate projection, sorting, DOM updates and paint, so it cannot identify the bottleneck.

## Remaining work

Roadmap 011–020 remain open: profile the stages and repeat the baseline; implement and prove frame coalescing with the final release position preserved; extend direction and pole tests across renderers; prove gesture exclusivity and parameter invariance, linked zoom bounds, cues during cancellation/reset, and declared endpoint behavior after zoom. Existing checks cover representative cases rather than all these requirements. No reduced-detail workaround was introduced.

Reproduce with `source ../.ddraw-import/env.sh`, `source ../.ddraw-import/browser-libs/env.sh`, and `export PLAYWRIGHT_BROWSERS_PATH=$PWD/../.ddraw-import/pw` from the repository root, then run the commands above separately on a quiet host.
