# Original artwork in the portable engine

The four original recipes use the same portable host as the other studies. The host handles snapshots, presets, undo, redo, export, cleanup, in-place theme changes and validated parameter edits. The original geometry backend still draws the MathJax outlines, performs hit testing and keeps the sphere mesh in depth order. Its adapter mounts directly in the SVG document or its inline shadow tree. The historical HTML gallery retains its separate compatibility path.

For example, the original projection accepts these settings.

```js
const {generateDiagram} = require('./index.cjs')
const projection = generateDiagram('vector', {
  mode: 'compiled',
  profile: {
    palette: {light: {primary: '#7b355a', secondary: '#1d6d64'}},
    geometry: {strokeScale: 1.1},
    vectors: {arrowSize: 12},
    typography: {math: 'mono'},
    interaction: {snapping: 'never'}
  }
})
```

In a mounted document, call `root.mathDiagram.setParameters({angle: 0.3, vectorX: 1.2})`. Angles are in radians. A patch is a plain record and may change several fields in one undo step. Unknown fields, accessors, invalid values and edits during active gestures are rejected. Read the current values from `root.mathDiagram.snapshot().parameters`.

| Recipe | Editable fields |
| --- | --- |
| triangle | `x`, `y`, `side` |
| vector | `vectorX`, `vectorY`, `angle` |
| secant | `h` |
| sphere | `height`, `azimuth`, `elevation`, `material` |

## Settings

Inherited colors preserve the original illustrations. Custom palette values apply to matching roles, including sphere shading. The math font and size affect the equation rows. The embedded MathJax lettering keeps its original outlines. The text font applies to the sphere controls. Stroke, point and dash scales apply where the geometry uses them. Interaction settings cover snapping, zoom, hover and semantic focus. The animation settings cover movement and focus, including reduced motion.

The original secant supports grid and axis visibility. The projection retains its historical filled marker by default and supports changing its size or hiding it. Use `variant: 'configured'` for open arrowheads, custom precision or a new coordinate system. That option selects a different composition. Inspect `profileCoverage` on compiled results. An unsupported setting in automatic mode returns an authoring request.

The archived full light projection and sphere posters have different framing from the interactive view. The compiler preserves this historical difference, including after a palette change. Preview posters and live exports use the interactive framing.

## Live theme changes

The shared `setTheme(theme)` command selects the resolved light or dark palette without remounting the player. Original geometry, camera and history are retained. The sphere changes material colors without changing face order. Use the same command for inline or sandboxed document integrations.

## Regression checks

Run `node test-engine.cjs` to compare the eight original light and dark posters, their styled coordinates and 34 preset geometries. It also checks the filtered factory graph, payload reduction and batch equivalence. Sphere compaction drops nonprinting metadata and invisible stroke properties on unoutlined translucent faces. Every face, opacity, coordinate and paint order is retained.

Run `node test-engine-browser.mjs chromium firefox webkit` with Playwright and those engines installed. The suite checks original SVG documents, styling in static exports, invalid edits, undo, redo, reset, disabled zoom and hover, cleanup and inline instance isolation. It writes results under `output/engine/`. Run `npm run test:theme` for fresh dark-build comparisons of live geometry, readouts and static exports, plus drag and independent-instance tests.
