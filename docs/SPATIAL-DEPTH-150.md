# Spatial depth checks, roadmap 145

Run `node checks/spatial-depth150.cjs` from the repository root. The script exits 1 if any sampled paint order is incorrect or a structural check fails. Baseline results below were obtained in this checkout on 2026-12-15; they are observations, not a claim about all views or edits.

The inputs reproduce the two parameter choices in `checks/scientific-parity.cjs`. Each is rendered in its original default shaded material and again with translucent material. For the latter, replace the `); C=` immediately after the cylinder surface with `).translucent; C=`, replace the `); A=` immediately after the hyperboloid surface with `).translucent; A=`, and append `.translucent` to the Klein expression. These are suggested material substitutions for seeing rear layers, not corrections to the ordering failures.

| Study and parameter | Face overlaps: incorrect / sampled | Seam overlaps: incorrect / sampled | Curve overlaps: incorrect / sampled | Outcome, both materials |
|---|---:|---:|---:|---|
| Cylinder, r=1 | 0 / 650 | 0 / 57 | 8 / 184 | FAIL |
| Cylinder, r=1.4 | 0 / 539 | 0 / 52 | 8 / 161 | FAIL |
| Hyperboloid, r=1 | 0 / 536 | 0 / 64 | 34 / 382 | FAIL |
| Hyperboloid, r=1.4 | 0 / 536 | 0 / 64 | 34 / 382 | FAIL |
| Klein, scale=1 | 0 / 1476 | 0 / 176 | n/a | PASS sampled checks |
| Klein, scale=1.3 | 0 / 1476 | 0 / 176 | n/a | PASS sampled checks |

All 864 faces per rendering were matched to actual SVG paths from independently evaluated mesh vertices and orthographic projection. Each face supplies an interior sample; for each overlapping projected triangle, barycentric interpolation estimates both depths and the script compares them with the SVG element order. For the helix and generators, all 240 or 480 rendered line segments were matched and their midpoints compared with overlapping faces. Pairs closer than 0.01 times the parameter are excluded to avoid claiming precision at nearly coincident surface and curve geometry. Face pairs are directional samples, not unique intersection counts. The seam column includes comparisons involving the first or last surface column. The surface's two boundary rows coincide numerically, with reversed parameter on the Klein seam; maximum 3D error was below 1.6e-15. Face mapping checks that the seam-adjacent polygons occur in the SVG, but does not prove pixel-level absence of antialiasing gaps.

Both materials produced the same order and the translucent SVG faces had opacity 0.24 (shaded: 1). The failures are individual curve-versus-face ordering discrepancies at sampled overlaps, including points beyond the near-coincidence tolerance. Translucency makes rear material visible but does not repair painter ordering. The test samples the default camera and the fixed mesh, approximates quadrilaterals by two triangles, and does not check every pixel, every seam point, strokes, browser compositing, animation or other viewpoints. In particular, a passing sampled Klein result does not establish correct ordering everywhere on its self-intersection.


## Corrected renderer

The orthographic renderer now indexes projected faces in screen tiles. At each short curve segment midpoint it interpolates the depth of covering triangles and bounds the paint order against the overlapping faces. Running the same check gave zero errors in every column for all twelve renders. Sample counts and tolerances stayed unchanged. The earlier limitations still apply, especially at crossing segments between samples and in perspective projection.
