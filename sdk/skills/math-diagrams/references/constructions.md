# Data-only constructions

A construction describes points and their mathematical dependencies. The compiler computes their coordinates, chooses the shared retained renderer, applies the design profile and emits an independent SVG. Specifications contain no JavaScript or presentation CSS.

## Construction graph

Use `schemaVersion: 1`, `kind: "construction"`, a unique `id`, a `title`, and a `viewport` with increasing `x` and `y` intervals. `coordinates` is `geometry` or `cartesian`. Declare points in dependency order. Every point and shape needs a unique identifier.

| Point type | Fields | Meaning |
| --- | --- | --- |
| `fixed` | `at: [x,y]` | Constant point |
| `free` | `initial`, `domain`, optional `snap` | Continuous constrained point |
| `midpoint` | `points: [A,B]` | Average of two points |
| `projection` | `point`, `line: [A,B]` | Orthogonal projection onto a nondegenerate line |
| `inversion` | `point`, `center`, `radius`, optional `draggable` | Circle inversion; dragging the inverse updates its free source when supported |
| `affine` | `point`, `matrix`, optional `offset` | Matrix multiplication and translation |

A free point's domain is a `box` with intervals `x` and `y`, an `annulus` with `center`, `min`, `max`, or a `circle` with `center` and `radius`. A point can declare `label`, `labelSide` (`above`, `below`, `left`, `right`), `visible`, and a semantic `color`. Fixed labels remain stationary. The supported colors are `primary`, `secondary`, `tertiary`, `quaternary`, `ink`, `muted`, `grid`, and `warning`.

Shapes support `segment`, `vector`, `line`, `polygon`, `circle` and `right-angle`. Use `points` for endpoint or vertex IDs; a circle uses `center` and a constant `radius`. Optional fields include semantic `color`, `fill`, `dashed`, and `showWhen`. A segment can declare `toggle` to reveal its named construction on click. Right-angle markers are drawn only when the current vectors are nonzero and perpendicular. A line is clipped to the declared viewport.

Readouts support `x`, `y`, `distance`, `distanceProduct`, `dot`, `area`, `angle`. Use `point` or `points` as appropriate, `label`, `link` to a visible object, optional `decimals`, and optional `signed` for area. See `validate-construction.cjs` for exact field validation and `examples/construction-inversion.json`, `examples/construction-altitudes.json`, `examples/construction-affine.json`, and `benchmarks/varignon/spec.json` for executable examples.

Presets contain a `name`, optional `points` mapping free point IDs to coordinates, and optional `reveal`. The compiler derives conservative numerical bounds and rejects a projection or inversion when its valid domain may contain a singularity. A conservative rejection does not establish that the mathematics is impossible; use a tighter domain or direct authoring. `geometryWarnings` flags possible out-of-viewport geometry. Review warnings and test the actual image.

## Sphere section

Use `kind: "sphere-section"`, `schemaVersion: 1`, `id`, `title`, positive `radius`, and `height: {range:[lo,hi],initial,snap}` with all heights within the sphere. `camera` contains `azimuth` and `elevation` in radians. Optional `readouts` selects `height`, `radius`, `area`. Presets specify a height and optionally camera angles.

The illustration uses an orthographic sphere and a meridian cross-section. The radius is sqrt(R²−h²), including tangency at h=±R. Drag the cutting plane or its meridian point; drag the 3D background to orbit. At a pole the meridian view remains a direct, unambiguous height control. The wire geometry stays in the DOM during height changes. This is a new configurable composition, not the old MathJax surface mesh.

See `examples/sphere-section.json`.

## Compile and inspect

```js
const {generateDiagram} = require('./generation.cjs');
const spec = require('./examples/construction-inversion.json');
const result = generateDiagram(spec, {
  mode: 'compiled',
  profile: require('./examples/profile-technical.json'),
  theme: 'dark'
});
require('node:fs').writeFileSync('inversion.svg', result.svg);
```

All four new data families expose a validated `mathDiagram.setParameters(patch)` in compatible SVG hosts. `snapshot().observations` contains computed points and quantities, slopes, projection vectors, or sphere measurements as applicable. Host parameter edits use the same domain rules as interactive state changes. They enter undo history. Unknown or invalid parameters are rejected. The observations support independent checks without scraping the readout's rounded display text.
