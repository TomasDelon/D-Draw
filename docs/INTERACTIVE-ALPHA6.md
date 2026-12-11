# Interactive SVG research alpha.6: mathematical objects as controls

Based on alpha.5 commit `747aca8`. This sprint introduces reusable scene-level object regions, a stable SVG interaction layer, and three mathematical pilots. It preserves the previous scene renderer, validated parameter updates, history, snapshots and static exports.

## Pilots

| Illustration | Interaction | Permanent controls |
| --- | --- | --- |
| Vector projection | Grab vector shaft, rotate direction line, hover residual | None |
| Triangle altitudes | Click/tap side to reveal or hide altitude; drag apex | None |
| Sphere section | Drag plane edge vertically; orbit background | None except height fallback near poles |

Object actions use explicit validated patches. Geometry regions are defined in scene coordinates and mapped alongside the artwork. Hover/focus highlighting is transient. Native title tooltips depend on the host. A mouse/touch click is distinct from a drag, and view layout remains stable during an active gesture. Cosmetic material and layout settings are no longer shown by default for registered minimal illustrations; explicit controls and the toolbar remain available.

The triangle uses the new finite label-parameter subset support. This keeps the original MathJax glyphs without shipping the whole typesetter for its small set of possible formulas.

## Verification

Final verification passed 177/177 automated tests and all nine original mathematical examples. The final browser matrix passed 8/8 object-interaction checks, 17/17 direct-manipulation checks and 32/32 full-toolbar compatibility checks (57 total). Browser testing found a missing pointer-release action path and an unwanted material slider; these were corrected. The second object-specific browser run passed all four cases in each engine (Chromium 149.0.7827.55 and Firefox 151.0), including touch emulation and camera fallback. No external HTTP requests or browser errors were observed in the passing runs.

The browser fixture sizes were 80,480 bytes (triangle), 999,529 bytes (registered vector) and 1,740,711 bytes (registered sphere). The compact RC export remains below its existing 110,000-byte regression limit (109,943 bytes). The triangle is compact; the registered examples still include the catalog runtime and the sphere has a relatively large vector mesh. This sprint does not claim that all registered examples meet the lightweight size target.

The new scene metadata is ignored by static rendering, and the original mathematical example checks remain green. See the [authoring contract](OBJECT-INTERACTIONS.md).

## Evidence

- [Triangle before interaction](alpha6-evidence/triangle-initial.png)
- [Triangle after revealing an altitude](alpha6-evidence/triangle-altitude.png)
- [Dark touch view](alpha6-evidence/triangle-touch.png)
- [Vector hover](alpha6-evidence/vector-hover.png)
- [Dragged cutting plane](alpha6-evidence/sphere-plane.png)
- [Height fallback at the pole](alpha6-evidence/sphere-pole.png)
- [Standalone triangle SVG](alpha6-evidence/triangle.svg) (download and open as a browser document to interact)
- [Object acceptance report](alpha6-evidence/object-browser.json)

## Scope and next work

Native ChatGPT SVG interaction, WebKit and physical touch hardware remain unverified. Extend the new object contract to curves, surfaces, other constructions and graph algorithms. Add selective registered-recipe compilation and evaluate runtime size; continue the controlled AI authoring benchmark against the new concise guide.
