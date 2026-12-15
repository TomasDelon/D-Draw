# D Draw geometry and rendering update

Open Foundation.html offline. Drag the crossing surfaces to orbit, the plane center to change height, and the marked points on the other constructions. Each disclosure contains its source and looping animation. The sequence illustrates staged playback. It has no free points.

The [authoring reference](../sdk/skills/math-diagrams/references/foundation.md) explains the commands. The [six sources](../sdk/examples/verification/foundation.json) use the public compiler. No lesson or example name is needed by the renderer.

## Evidence

- The browser runner built 18 portable SVGs from the extracted package, recovered their exact sources and rebuilt their revisions. Offline Chromium compared animation screenshots at 0.1 and 2.8 seconds and exercised a drag on five interactive examples. A changed image can still have mathematical errors.
- The mesh tests inspect the order of paths at a crossing within a grid cell. An independent raster check compares color channels on both sides of the crossing. Chromium, Firefox and WebKit passed the eight theme, opacity and viewpoint combinations per engine.
- The exported crossing animation measured 1,731,656 bytes including editable source. The initial unshared SVG exceeded 2.67 MB. Reusing facet colors and opacity reduced the output without lowering the sample count.
- Two historical checks reproduced 60 spatial and frontier revisions and 39 composition revisions byte for byte. These are separate suites. They do not establish exhaustive compatibility.
- Terra Low and the guided Luna Low retry returned identical sources for three originals and their edits. An earlier Luna attempt returned an empty list. The tests check cubic stationary points, a sphere section at two heights, and a point restricted to a line and a disk. These six inputs are a smoke test. They do not measure independent first-pass generalization.

## Performance

The extracted package ran 35 alternating pairs. The first five were discarded. For a changing contact point on a fixed 24 by 24 surface, the median full sample took 17.91 ms and the edit session took 14.60 ms. The corresponding p95 values were 21.15 and 19.39 ms. All sampled SVGs matched exactly. A five-phase tangent audit took 8.99 ms median. Five independent samples without auditing took 29.04 ms median. The audit prepares the model once. Timings are local Node measurements, independent of browser frame rate.

## Reproduction

Run from the checkout with Playwright and its browsers available. DDRAW_SDK can point to the absolute directory of the extracted package for the checks.

```sh
npm --prefix sdk run test:composition
npm --prefix sdk run test:depth
node checks/foundation.cjs
node checks/foundation-speed.cjs
STUDIO_BROWSER=firefox node checks/mesh-crossing.cjs
STUDIO_BROWSER=webkit node checks/mesh-crossing.cjs
node checks/depth-history.cjs
DDRAW_REFERENCE="$PWD/output/quality/build/package" node checks/composition-history.cjs
```

The historical checks need the archived reference packages. The benchmark and browser runner use the examples in this checkout.

## Boundaries

Surface splitting is explicit. It partitions sampled triangles in world space, retains their materials and reuses the partition during orbit. It can cost more memory and SVG bytes. The default engine keeps its existing renderer. The audit flags potential ambiguity when a model contains multiple surfaces. It cannot certify visibility at every camera angle. Dense layouts and crossing labels still require visual review. The label offset limit applies per projection update.

A model has one scalar driver. The constraint solver operates on one planar point with named references. Exact roots cover linear and quadratic real equations within the plot domain. Broader computer algebra and GPU rendering remain experiments described in [the engine tradeoffs](ENGINE-TRADEOFFS.md). No runtime dependency was added.
