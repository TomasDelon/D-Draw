# Physical illustrations · implementation plan

Keep the portable compiler and the editable source as the delivery path. Measure before adopting a second runtime. Preserve existing sources and keep optional construction lines out of natural lighting.

1. Add reusable optical interfaces, attenuation and light response as authored scene functions. Test normal incidence, reversibility, critical reflection and a second medium.
2. Compose a moving liquid surface, depth-dependent lighting and a floor light pattern from those functions. Derive the surface and its normal from the same wave. Test another vessel and a separate optical construction. Make the physical interaction the control.
3. Add a conservative two-dimensional shallow-water simulation with viscosity, walls, pressure observations and user-defined disturbances. Verify conservation, damping, stability, obstacles and exact rest. Reuse the existing scan language for authored dynamical systems.
4. Compose signed fields and transforms with existing Boolean operations, meshing, extrusion and section tools. Check analytic geometry before relying on rendered output.
5. Package editable studies, compact author guidance and offline visual checks. Measure frame intervals and export size. Keep the existing default gallery available.
6. Revisit Rust if the measured cost of a numeric kernel puts an interaction over budget. Keep optional heavy raster rendering separate from portable SVG. Document gaps and avoid claiming general fluid or optical accuracy.

## Delivery record

Eight new .dd studies are registered in the complete atlas. Rebuild the smaller offline edition with `node gallery/full.cjs --physical` and open output/atelier/Physical.html. The full build regenerated 666 sources and verified source recovery. Both use the same gallery compiler and editor.

- `cd sdk && npm test` passed. The new physical tests cover optical power, reversal, total internal reflection, volume and damping, wall isolation, implicit placement, step response, profile volume, wave amplitude, prism dispersion and shadow geometry.
- `node checks/physical-gallery.cjs` passed offline Chromium checks for drag and release, reset, profile cap paths during orbit, keyboard input, both gallery widths, exact displayed source and an independent local parameter edit per study. All eight were also exported and recovered in static and animated modes. A fixed-input animation does not reproduce an interactive gesture.
- `node checks/physical-speed.cjs` measured 90 post-warmup animation-frame intervals per scene in headless Chromium 149 on this shared Linux host. The median was 16.7 ms in each case. The p95 was 16.7 ms for inertial-tank and breakwater and 16.8 ms for ripple-light and bored-hub. These are synthetic gesture intervals or clock playback at 720 × 440. They do not measure display latency or guarantee the same rate on another device.
- The four interactive artifacts used 9,384, 25,608, 23,502 and 42,056 bytes gzip respectively in the order inertial-tank, breakwater, ripple-light and bored-hub. The original sampled Boolean plate exceeded the portable budget at about 2.29 MB raw. The revised chamfered plate is 277,724 bytes raw. Geometry differs between these versions. Their sizes are not a controlled benchmark.

The new functions use the existing scene library, Fresnel calculation, bounded control runtime and model pipeline. The previous handle player remains byte-compatible for earlier scenes. No extra runtime, WebGPU backend or external renderer was added. The measured cases did not show a frame-budget reason to ship Wasm. Quantitative limits are recorded in the [author guide](../sdk/skills/math-diagrams/references/physical-scenes.md). Remaining research includes nonlinear fluid motion, calibrated lighting, arbitrary-axis field transforms and robust self-occlusion for concave walls.

## Depth regression for extruded solids

A mean depth is inadequate for a long wall next to a small hole or a wave. The renderer culls back faces using contour winding and nesting. For walls sharing a projected horizontal interval it evaluates both depths on the same ray and orders them before painting the near cap. This works because the validated contour edges cannot cross. An isolated solid can have holes. With surrounding shaded meshes, one fixed convex extrusion of up to 32 edges partitions the other facets along its supporting planes. The renderer traverses the partitions from back to front for each camera. Multiple solids, nonconvex obstacles in mixed scenes, animated geometry and translucent surfaces retain their existing renderers.

The breakwater uses a 30 by 30 basin with a two-cell-wide wall and fivefold vertical exaggeration. The water simulation and exported samples retain all cells. Rendering joins adjacent, nearly level quads at subpixel tolerance independently of the camera. Run node sdk/test-solid-order.cjs for projected outer-wall and crest probes, node checks/physical-gallery.cjs for interactive checks, and node checks/physical-speed.cjs for frame intervals. The probes catch both historical failures and do not certify every possible viewpoint.

## Stable camera motion

For shaded model scenes the renderer transports the opening light into each camera basis. The geometry that establishes visibility is packed without coordinate rounding. A reused path receives its current fill rule and stroke width, including when a wall takes the place of a cap. Metal and satin in a single view transport the finish on a horizontal reference plane (extrusion top or zero height). This is exact there away from grazing incidence. It approximates vertical sides and displaced surfaces, with a bounded inverse near edge-on views. It is not a reflection ray tracer.

Run `node checks/stable-facets.cjs` with the SDK Chromium environment. It checks a stationary first event, 60 camera poses per study, release, hole fill rules, water shade counts, and material position at the same cap vertex. It seeks six additional instants per script-free export. Historical manifests can request the previous camera-relative shader during exact rebuild.
