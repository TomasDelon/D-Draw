# Bring the reviewed sphere into portable authoring

Status: needs-info

Trace the existing SphereSection component, the compact cut renderer and Studio. Try one opt-in gallery profile with a shared scene definition. Preserve old sources and explicit .radius requests. Check the original .38 unit section, center, both poles, tangency, underside, zoom and a full orbit. Require readable TeX, continuous labels, correct visible edges and a fixed center. Reopen each mode, change height and recover source. Compare matched frames for static, interactive, script-free animation and GIF. Record bytes and playback cost. Ask for visual approval before starting a second figure.

See the [review sequence](../spec.md).

## Comments

Local candidate awaiting visual review. Use `cut(sphere(1),.38).gallery` and the dark theme. The suffix is opt-in. The original source, projection, coloring and equation informed the portable scene. It uses batched projected grid paths and a gradient instead of thousands of depth-sorted faces. The mesh and source are shared across the SDK, Studio, SVG animation and GIF sampler. The original root catalog stays unchanged.

From the SDK directory run `npm test`, `node test-package.cjs`, `node test-cut-browser.cjs` and `node scripts/studio-build.cjs`. Run `node test-gallery-browser.cjs` with STUDIO_BROWSER set to chromium, firefox and webkit. The browser test verifies SDK and Studio agreement, both themes, a full turn at 15-degree intervals, zoom, reset, plane drag and seven animation phases. WebKit uses HTTP request blocking because its offline emulation also blocks local files here. Rebuild equation outlines with `node scripts/sphere-tex.mjs` in the checkout.

Local review evidence for the dark sphere in output/sphere-sdk

- Portable static, interactive and animated SVGs were 27,654, 34,981 and 46,981 bytes. The 120-frame, 20 fps GIF was 919,621 bytes. The offline npm consumer created all modes, recovered the source and edited the height.
- The initial 630 × 537 Chromium static and interactive screenshots matched byte for byte. At 0, 1.5, 3 and 4.5 seconds the mean absolute RGB channel error against sampled 630 × 538 Chromium stills was below 0.017 for script-free SVG and 0.80 for the decoded GIF on a 0 to 255 scale. This is a whole-frame measurement, not a local label or occlusion guarantee.
- In one headless Chromium phone-width run, 120 synchronous orbit updates including a geometry read took 5.5 ms median and 13.7 ms at the 95th percentile. This excludes compositing and is not a frame rate guarantee.
- This preset covers horizontal spheres. Optional .radius draws a radius. The prototype's extra triangle annotations and preset view buttons remain separate. Interactive gestures do not persist to source. Only authored edits persist. The compact rendering is an approximation of the reference. Direct author-supplied SVG validation is a separate restricted format and does not accept compiled revision metadata.

Keep the second figure on hold until the first is reviewed.
