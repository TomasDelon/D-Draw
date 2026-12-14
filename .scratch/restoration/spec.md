# Restore mathematical illustration quality

Batch restoration approved following the sphere review. The sphere is the current visual direction. The user liked the improvement and has not accepted an SDK release. Keep the 2.0 reference and preserve the original catalog. The earlier evaluation remains in [the cycle report](../next/report.md).

## What survived

The [inventory](inventory.md) lists all 59 attached cards, including 21 spatial and 38 planar entries. All 59 catalog calls generated parseable SVGs. Of the 43 inline SVGs, 42 matched normalized XML. Set intersection differs only by the saved HTML spelling of clipPath. The 16 Workbench cards reference external preview files missing from the attachment. Their exported SVGs parsed, but their visual equivalence remains unverified. The Workbench lens maps to studio-lens. All 15 catalog tests passed, including original serialization. This is evidence for the root library only.

Run from the root with Node and Python 3 available.

```sh
python3 .scratch/restoration/audit.py "/path/to/Mathematical diagram gallery.html"
node --test tests/catalog.test.mjs
```

The audit writes reference renders to output/restoration. Inspect the status column after each run. SVG structure alone cannot certify interaction or visual quality.

## The gap

The original [catalog](../../catalog.mjs) already routes to the [3D scenes](../../engine/examples/showcase-3d.js), [2D scenes](../../engine/examples/showcase-2d.js) and [constructions](../../engine/studio/construction-presets.mjs). Static gallery access, configurable components and portable editable figures each have different capabilities. The inventory lists the parameters actually exposed for each catalog entry.

The portable [sphere study](../../sdk/examples/studies/sphere.dd) generated static, interactive and animated SVGs and returned the same source through the CLI. Its static output uses a faint circle and dashed guides. The gallery uses a translucent mesh, a gold section, a coordinate triad and TeX. The local review prototype reuses camera math and glyphs but has separate drawing code. Its SVG download is a snapshot without an editable recipe. Its material, framing and labels need review in motion. It must not become a third renderer.

## Recommended sequence

1. [Sphere parity](issues/01-sphere.md). Close the whole authoring and editing loop for one figure before generalizing anything.
2. [Spatial rendering](issues/02-spatial.md). Reuse existing materials, projection, surface and curve machinery. Review the torus with fundamental cycles next, then a saddle, a trefoil and a triangulated sphere, one at a time. Together they test transparency, shading, occlusion and wireframes.
3. [Mathematical notation](issues/03-notation.md). Test Taylor approximation, then the tangent and roots of unity. Keep formulas separate from geometry. Use explicit requests for grids, numbers, values and full equations outside gallery presets.
4. [Linked views](issues/04-linked.md). Start with horizontal torus sections. A single parameter must drive both views. Follow with the helicoid and the moving projection.
5. [AI qualification](issues/05-authoring.md). Evaluate compact creation and revision throughout. Run the independent trial once the visual and behavioral checks pass.

Review the collection as a batch. Preserve graph, statistics and legacy APIs for compatibility. Defer biology, generic diagrams, dashboard work, orchestration and language migration. Keep the existing CLI and skill. Use the optional MCP adapter only where needed. No publication.

## Batch verification

The sphere is integrated. Spatial, notation and linked studies are available from the same SDK. The offline gallery includes 59 restored entries and ten additions. Run `node sdk/scripts/studio-build.cjs`, `node sdk/test-originals-browser.cjs`, `node checks/originals-export.cjs` and `node checks/originals-playback.cjs` from the repository root. See the [gallery guide](../../sdk/skills/math-diagrams/references/gallery.md) for interaction and motion limits. Independent Sol or Terra qualification and final visual acceptance remain open.
