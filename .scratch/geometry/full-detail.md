# Full-detail interaction

New interactive exports keep a single main zoom range of 50% to 400% around their opening scale. Double-click empty background to restore the initial pan and zoom. This leaves the current orbit and construction in place. Home can still reset the whole figure where supported. The close-up inset in a linked section has separate magnification. Explicit zoom disabling still applies. Static images, GIFs and script-free animations rely on their host for magnification.

The shaded trefoil now uses all 3,840 faces during dragging. Moving the pointer no longer selects a different mesh. At 365 and 728 px the ordered vertices, fills and strokes of every face matched the requested static projection while held and after release. Legacy spatial illustrations also bypass the lower-detail drag preview.

## Performance limit

In offline Chromium at 728 × 440 the median frame interval was 61.6 ms for HTML and 60.5 ms for standalone SVG. The corresponding 95th percentiles were 77 and 73.4 ms. This misses the prior benchmark thresholds of 23 and 35 ms. The previous low-detail optimization is excluded from new interactive output. It remains available for exact recovery of historical files. These measurements do not predict physical mobile performance.

## Verification

Run the following checks from the repository with the SDK's Playwright Chromium installed. The speed check records timing data before reporting the budget miss.

```sh
node sdk/test-viewport.cjs
node sdk/test-tube-orbit.cjs
node checks/spatial-recovery.cjs
node checks/orbit-speed.cjs full-detail/Trefoil.html full-detail/Trefoil.svg
```

The viewport check covers a direct sphere, two section renderers, spatial construction, function, two original illustrations, planar tangent and registered sphere. It checks both bounds and background reset, preserves the rotated sphere on fit and distinguishes double-clicks on its surface. The SDK rebuilt nine revisions each from the previous two experimental packages and this build. Studio passed 600 round trips.

## Local use

Open Trefoil.html directly. Trefoil.svg is the portable document. Open Trefoil.dd in Studio.html for editing. To use the client library, extract the included tgz into a separate directory. Older interactive files retain their embedded controls. Recompile their recovered source with this build to use the new interaction behavior. Keep the original alongside the new version. The 2.0 reference is unchanged.
