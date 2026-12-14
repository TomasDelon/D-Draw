# Geometry A · Review candidate

Local delivery for tickets 01–06 and 18–21. The product decision is whether to keep compact expressions for single constructions and named relationships for reuse. The next milestone begins with the common drawing profile and moving labels.

## Try it offline

Open Sections.html in the local Geometry A archive. Drag a gold plane, Shift-drag to orbit underneath, scroll to zoom and press Home to reset. Drag the sphere's planar rim to change height on the selected side. The [syntax guide](../../sdk/skills/math-diagrams/references/linked-sections.md) explains the equator case. Open the interactive secant SVG separately and move the line through tangency and back. The archive includes Studio, editable source, three SVG modes per figure, and three GIFs.

## Preserved evidence

The [inventory](inventory.md) lists the original 59 subjects and ten additions. All support static and interactive export, and 57 declare motion. It describes the frozen catalog, without counting overlapping equation studies as new subjects. [Qualification](sealed.md) records the separate 40 core and 20 transfer tasks. They are excluded from development and distribution. The independent AI trial and second mathematical review remain pending.

| Local reference | SHA-256 |
|---|---|
| Original gallery from the [restoration inventory](../restoration/inventory.md) | bc927106b599635f4de3cdfea2cedec4c9e770b3943987811d50e2d1bef52f05 |
| 2.0 RC1 archive at 56bc477 | 6c835d28097dc3970d5139cec1b4d09e24fad4a007f9cf2cb5f9c2e0758253a9 |
| Scientific collection archive | a8e7e719982f6232c69b9223d659be742209605e2fb863871803d4ae805ece44 |
| Equation package at 2e57dce | ebe38525dcb257f1983a6ecd5690b0972238f9c1d40f777fb0934564f0267ce9 |
| Geometry A SDK package | aeed1f00dfe9014368b4cf18f106e1ab34d6cf6be333d07bcf588c53054f7ee4 |
| D-Draw-Geometry-A.zip | 6ee18f7c99141d18b0c79c7521cc41255d84ca4039f9345d3661a85ff5634a2c |

## Source and geometry

[Language experiment](../../checks/geometry-language.cjs) used o200k_base. For the sphere, torus and parametric curve, inline sources used 17, 12 and 17 tokens. Named sources used 23, 18 and 25. Guidance added 15 tokens inline and 27 with names. The same replacement requests cost 7, 8 and 7 respectively. All three pairs produced matching static geometry before and after the edit. These are authored development cases. They establish neither global optimality nor model success rates.

Use names when one scalar drives several objects. The [object checks](objects.md) cover edits, diagnostics and bounded repetitions. An inclined cut and a separate space construction agree on the foot for two normals. Named sections use earlier declarations. General spatial projections still use space(). Fresh cuts and surface points render without loading the example catalog. Historical input forms remain available.

For a sphere of radius 5 and plane 2x+y+2z=9, the foot is (2,1,2), radius 4 and area 16π. Five offsets check the plane, radius and area including both contacts. The inverse rim is opt-in. At an ambiguous initial equator the reader chooses a side by moving the plane. The torus has two, one or zero rings. The bounded helicoid segment rotates by 2πh/pitch. Both currently require horizontal cuts. See [constraint evidence](constraints.md) for arc motion, projection and branch identity.

## Review and verification

Separate standards and mathematical reviews of 54e50ae through 4b97ebf found five reproducible failures. Regression tests now cover legacy planar point dispatch, historical meet revisions, exact tangent rounding at normal length 99, occlusion of the inner torus equator, and a square of radius 1e-9. Torus and helicoid mesh classification samples projected triangle depth at edge midpoints. A partial crossing within one edge remains approximate.

Offline Chromium matched Studio and package revision IDs for 30 new and 33 prior SVG files. All 30 new files parsed as XML. Three animated sections were sampled against browser playback. The three GIFs each decoded to 144 distinct frames at 24 fps. Each of the three panes responded independently. The equation browser suite checked release and reset for ten studies, including 24-step full rotations and zoom for the sphere, torus, Möbius band and Viviani curve. The still tests cover three materials and crossing order. These checks do not certify every pixel or every possible camera position.

Run from the repository with the local browser dependencies available. The language check uses the benchmark installation of js-tiktoken on NODE_PATH.

```sh
node sdk/scripts/equations-build.mjs
node sdk/scripts/studio-build.cjs
node checks/geometry-compatibility.cjs
node checks/geometry-language.cjs
cd sdk
npm test
node test-section-browser.cjs
node test-equations-browser.cjs
node test-constraints-browser.cjs
npm run test:drawings
npm run test:infrastructure
node test-package.cjs
```
