# Rotation and narrow documents

This experimental build follows the frozen 04dac7d candidate. Keep 2.0 as the reference. The reserved qualification stays closed. These measurements cover a public example and development tests.

## Reproduce

Run from the repository with the SDK's Playwright Chromium installed. Use Node 20 or newer. The first path is optional and refers to the previous local delivery. Run the benchmark without arguments for a new build alone.

```sh
node checks/orbit-speed.cjs finish/Trefoil.html fast-orbit/Trefoil.html fast-orbit/Trefoil.svg fast-orbit/Trefoil.html
node sdk/test-tube-orbit.cjs
node sdk/test-planar-size.cjs
node checks/spatial-recovery.cjs
```

The timing harness opens the local artifact in offline Chromium at 728 × 440. A mouse press starts a captured gesture. Fifty synthetic pointer positions are sent on successive animation frames. The check requires at least 48 distinct projected path samples, a changed view on release and restoration by Home. Each row measures 49 callback intervals. These include rendering work between animation frames. They do not measure display latency or physical touch performance.

| Trefoil | Median ms | 95th percentile ms | Intervals over 25 ms |
| --- | ---: | ---: | ---: |
| Previous HTML | 149.4 | 182.0 | 49 |
| Optimized HTML | 17.1 | 23.5 | 2 |
| Optimized standalone SVG | 16.5 | 21.0 | 0 |
| Optimized HTML repeat | 16.7 | 22.5 | 1 |

A first prototype reused the full mesh and measured 61.2 ms median. The final implementation caches vertices and lighting and sorts faces by camera depth. During pointer rotation the trefoil samples 120 × 8 cells from the original tube. Release restores 240 × 16. The bounding sphere stays fixed. All 3,840 ordered paths, fills and strokes matched independent static exports at the target views in 365 and 728 px Chromium windows. The test also cycles materials, resets the camera and turns it by keyboard.

The fast path applies to shaded equation scenes composed entirely of tubes. A coarser silhouette or small shading change can be visible during drag. Startup, release, other materials, mixed scenes and arbitrary surface renderers have no equivalent timing guarantee. Old self-contained SVGs still carry their original renderer. Recompile their recovered source to opt in.

## Other checks

Planar drawing exports retain their intrinsic dimensions and fit narrow hosts. The tangent test verifies the projected viewport after resizing to 365, 720 and 320 px in static, interactive and animated SVG. Responsive scaling alone cannot guarantee label readability. The new SDK recovered and re-embedded all 279 prior review SVGs byte-for-byte. The offline editor recovered old and new tangent and tube artifacts in each format.

The math-diagrams skill entry file moved from 1,033 to 311 o200k_base tokens. Specialty instructions remain in linked files. The change measures initial reading cost only. A new independent trial would be needed to measure overall authoring cost and accuracy.
