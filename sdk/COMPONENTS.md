# Reuse a construction

A component carries a selection of the source points, shapes, measurements and presets from a verified revision. Instances share the coordinate frame and design profile of the destination. Each free point gets its own controls unless you explicitly bind it to an existing point.

## Two altitudes sharing an endpoint

Run this example from the SDK directory. The resulting SVG has two movable vertices. Clicking either base toggles the corresponding perpendicular.

```js
const {writeFileSync} = require('node:fs');
const {createRevision} = require('math-diagrams-single/revision');
const {extractComponent, composeConstruction} = require('math-diagrams-single/components');
const source = createRevision(require('./examples/construction-altitudes.json'));
const altitude = extractComponent(source.manifest, {shapes: ['altitude-C', 'right-C']});
const spec = composeConstruction({
  schemaVersion: 1, kind: 'construction', id: 'paired', title: 'Two altitudes',
  viewport: {x: [-1, 9], y: [-1, 4.2]},
  points: [
    {id: 'E', type: 'fixed', at: [8, 0], labelSide: 'right'},
    {id: 'D', type: 'free', initial: [6.8, 2],
     domain: {type: 'box', x: [4.6, 7.4], y: [1.3, 3.3]}}
  ]
}, [
  {prefix: 'left', component: altitude},
  {prefix: 'right', component: altitude, bindings: {A: 'left_B', B: 'E', C: 'D'}}
]);
const pair = createRevision(spec);
writeFileSync('pair.svg', pair.artifact, {flag: 'wx'});
writeFileSync('pair.json', JSON.stringify(pair.manifest, null, 2), {flag: 'wx'});
```

## Selection

`extractComponent(manifest, selection?)` verifies the revision manifest before reading its source. It accepts a data-only construction or a configured catalog ID that resolves to a construction. A configured ID is first rebuilt to check reproducibility. Other catalog entries and direct artwork have no editable construction graph.

Omit the selection for the entire graph. Otherwise request one or more of these arrays. Unspecified arrays start empty.

| Field | Select by | Also included |
| --- | --- | --- |
| `points` | Point IDs | All ancestor points in definition order |
| `shapes` | Shape IDs | Referenced points and the controls needed to reveal the shapes |
| `readouts` | Zero-based indices | Measured points and linked artwork |
| `presets` | Exact names | Assigned points, toggles and revealed shapes |

The result is plain JSON. Its SHA-256 covers the selected data and the source revision ID. To change the underlying mathematics, revise the source and extract the new component. The digest detects accidental changes. It does not authenticate the author.

## Composition

`composeConstruction(baseSpec, instances)` returns an editable specification for `generateDiagram` or `createRevision`. Each instance has a unique `prefix`, a `component`, and optional `bindings`. The base defines the title, diagram ID, viewport and optional coordinate context. Its arrays can be empty or omitted.

- Use `prefix_id` for namespaced point, shape and reveal IDs. Use `prefix name` for presets. Human-readable labels and numeric coordinates stay as authored. Give repeated instances distinct positions or labels when they would overlap.
- Bind a local fixed or free input to an existing base point or an earlier instance's point. The target supplies position, constraints, visibility and drag behavior. A preset that assigns a bound point updates the target and must respect its domain.
- The destination owns the design profile and starting preset. The SDK uses one active reveal group per illustration. Point movements are independent unless their mathematical dependencies are shared.
- The completed graph must pass the [construction checks](CONSTRUCTIONS.md), including nondegenerate projection lines, safe inversion domains and at least one free point. The SDK limits a construction to 48 points, 64 shapes, eight readouts and 24 presets. IDs and preset names must fit within 40 characters after prefixing.

Run `node test-components.cjs` for graph validation and revision checks. Run `node test-components-browser.mjs` for live updates, state history, theme changes and presets in Chromium, Firefox and WebKit.
