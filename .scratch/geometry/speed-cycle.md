# Full-detail performance cycle

Base commit 1faa603. Keep the 2.0 reference and the prior experimental packages available for reproduction. Reuse the public trefoil, alternate curves and mathematical constructions. Retired reserved tasks are out of scope for development.

- Maintain all 3,840 tube faces during click and rotation. No raster fallback or external dependency. Measure the same 50-position gesture in HTML and SVG. The existing thresholds are a median below 23 ms and a 95th percentile below 35 ms. Verify projected corners and colours against static output and inspect crossing order in actual rasterizations.
- Keep the 50% to 400% main viewport bounds. Double-click empty space to fit and preserve edited mathematics. Provide keyboard fit when maximum zoom leaves no background. Verify historical revision reconstruction in Studio and the packaged SDK.
- Add a bounded fraction to slide and allow rotation and scaling around a moving named centre. Preserve previous valid syntax. Verify mathematics, dragging, animation and edits.
- Give an AI author on-demand help with short examples and topical guides. Run every advertised example. Report measured cost separately from task success.
- Check the assembled SDK and offline editor. Keep the build local and experimental until independent qualification, visual review and the existing adoption criteria support a release.

## Local performance build 7746fe1

The comparison uses the preceding full-detail build at 1faa603, with the same gestures, camera and viewport. D Draw 2.0 remains the separate authoring reference. The candidate frozen for the author trials is 49ecfe0. The distributed experimental build changes only the tube's allocation strategy and the optional FFmpeg adapter in the unpacked SDK. Re-run the author trials on a new set before any decision to adopt the delivery build. Keep the 2.0 reference.

### What changed

- Interactive shaded single tubes project each vertex once and batch disjoint faces of identical ink. A separating-edge test checks the actual projected quadrilaterals, including adjacent rings. The first attempt used ring distance and failed at a sharp fold. The corrected test sees RGB (24,62,57) in the static, held and released views. Pixel equality everywhere is not guaranteed. Strokes and antialiasing can differ along shared edges. A centre-depth painter cannot solve arbitrary interpenetration.
- Direct surfaces retain SVG paths and recompute projection and depth in the original material. Translucent faces and mesh strokes keep separate paint operations. Alternative materials and compound scenes can still use the general renderer.
- The main interactive view supports 0.5× to 4× zoom. Double-click empty space to fit or press 0 when a shape covers the background. Home resets the construction. No reduced mesh during gestures.
- Use help constraints for bounded sliders and moving centres. The SDK provides twelve on-demand topics. The offline Studio and SDK use the same drawing language. The optional encoder removes the generated responsive outer sizing before setting exact frame dimensions. The 520 px test previously decoded at 100 × 100 and now decodes at 520 × 292, with 144 frames for the six-second sample.
- The drawing and motion assertions now allow the responsive SVG opening attribute and continue checking the underlying output. The former rejection of a moving rotation centre now checks its numeric result.

### Measurements

Offline headless Chromium, 728 CSS pixels wide. The trefoil gesture issues 50 pointer positions with one animation callback per position and measures 49 callback intervals. These include rendering and scheduling latency on a shared host. They cannot establish latency on a physical display or touch device.

Two series alternated order with the old HTML first and last. The two old medians were 61.3 and 60.2 ms. Across six HTML and six standalone SVG trials the new medians were 20.1–22.8 ms and p95 was 27.9–34.4 ms. All twelve met the strict limits. Before the tile storage change six of twelve missed a limit. The second series included a source comment that was removed from the final embedded script. Both series use the same executable logic. Timings are subject to host load.

| Surface | Earlier median ms | New median ms | New p95 ms |
| --- | ---: | ---: | ---: |
| Sphere | 109.6 | 41.3 | 55.6 |
| Torus with highlighted parameter | 124.5 | 48.4 | 58.3 |
| Wave | 54.7 | 20.3 | 32.3 |
| Wire torus | 39.7 | 16.6 | 21.9 |

Each surface has only one pair of 32-position gestures. The translucent surfaces still miss the tube target. The two packages have identical surface code. The viewport audit covers representative families. No claim of arbitrary camera or device coverage.

### Reproduce from the checkout

Use the imported Node, Chromium and FFmpeg environment. The two initial timing files are preserved as paired.json and repeated.json in the archive. Run the following separately from other heavy jobs.

```sh
node checks/orbit-speed.cjs
node checks/surface-speed.cjs output/full-detail/package output/speed/delivery/package
node checks/orbit-fidelity.cjs output/speed/delivery/package
node sdk/scripts/studio-build.cjs
node checks/speed-recovery.cjs
node checks/encoded-size.cjs output/speed/delivery/package
node checks/viewport-audit.cjs
node sdk/test-tube-orbit.cjs
```

See also [the earlier package measurements](performance-c.md), [topic costs](topic-help.md) and [the viewport audit](viewport-audit.md). Historical measurements describe their own builds. No archived trials were used for implementation.

### Delivery checks

The final unpacked SDK and Studio recovered 27 interactive revisions across three earlier packages. The editor passed 600 portable round trips. The browser comparison covered eight views each for seven subjects, with a maximum per-image mean absolute channel difference of 0.196 or less on a scale of 255. A single channel differed by as much as 67. The specific folded-tube regression also passed with the pointer held and after release. The root suite passed 208 tests before the encoder and allocation refinements.

The local archive is output/speed/D-Draw-Performance.zip. Its SDK.tgz SHA-256 is f19f9018b7ad4a02707e6ff3b82eb70f7226e4369878006565e955a06d98a6a3. Extract the ZIP and its SDK.tgz in the same folder and run node checks/performance-delivery.cjs with that folder as the argument from the checkout. The check verifies the included checksums, rebuilds seven portable drawings, decodes 144 GIF frames, and verifies the recorded camera and timing results. The GIF contains 73 distinct images across its forward and return motion.

The frozen candidate compiled 39 of 40 first core submissions and 20 of 20 transfer submissions, then all 60 after one correction. All 60 following edits changed the source and compiled. These counts are upper bounds. Mathematical correctness, behavior, human visual assessment and the complete paired comparison are separate criteria.
