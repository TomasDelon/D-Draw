# Connectivity: first scientific capability

## Static graph from JSON

Run `node cli.mjs examples/scientific/mediation.json` from the repository root with Node 20+ and Python 3. No build or npm install is needed. The CLI writes `output/mediation.svg`. Use `--dark` for the dark palette and `--out directory` to keep variants separate. Recompiling replaces the same output file. Keep the JSON as editable source.

```json
{"kind":"graph","title":"Two paths","layers":[["X"],["A","B"],["Y"]],"edges":[["X","A"],["X","B"],["A","Y"],["B","Y"]]}
```

Append `["X","Y","c"]` to edges to add a direct effect labelled c. Each layer lists unique 1–3 character alphanumeric math labels. Each edge is a directed pair with an optional TeX string. Use one edge per ordered pair. Optional `direction` is right (default), down or up. Set a distinct figure `id` when combining several graphs inline.

For a fully connected feed-forward network, set `"edges":"dense"` to connect consecutive layers only. See [3–4–2 topology](../examples/scientific/dense.json). This represents connectivity without weights or numerical inference. For a state machine, mark the starting node with `"initial":"E"` and accepting states with `"final":["E"]`. Supply the transitions explicitly as in the [parity example](../examples/scientific/parity.json).

This repository command uses the shared SDK profile and validates the static SVG. It is separate from the portable SDK recipe catalog and MCP. Inspect spacing and crossings, especially in dense graphs. For custom positions, parallel edges, long labels or styled nodes use the JavaScript API below.

## JavaScript API

Use one resolved Math Diagrams SDK profile and compose graph data:

```js
import {GraphFigure,layerPositions,svg} from '../index.mjs';
import {prepareDirect} from '../sdk/generation.cjs';
const context=prepareDirect({theme:'light',format:'static-svg'});
const at=layerPositions([['a'],['b','c']],{direction:'right'});
const scene=GraphFigure({
  id:'example',title:'One-to-many connection',
  nodes:['a','b','c'].map(id=>({id,at:at[id],label:id})),
  edges:[{id:'ab',from:'a',to:'b'},{id:'ac',from:'a',to:'c'}]
},context);
const result=svg(scene,{theme:'inherit'});
```

Use the existing SDK direct acceptance route when packaging the SVG. See examples/scientific/connectivity.mjs for the complete invocation.

- Nodes: unique stable ID, finite SVG coordinates (520 x 300), circle or rounded box, optional MathJax label, size, semantic role, initial arrow and accepting outline.
- Edges: unique ID, existing endpoint IDs, optional label, directed flag, explicit bend, loop side and size, semantic role, width, opacity and dash.
- Layers: explicit ordered arrays of unique IDs, rightward, upward or downward order and finite layout box. Preserves author order, not an automatic graph optimizer.
- Circular edge and self-loop Bézier geometry is preserved from the original renderer. The terminal tangent places the round marker join against the painted node outline. A grazing head can turn toward the nearest boundary normal. A broad shaft cap is clipped at the outer stroke. Rounded corners participate in tip placement, while the existing path control points stay fixed. Low-level named markers retain their legacy allowances.
- The same renderer supplies path trimming against circles and boxes, reciprocal arcs, self-loops, labels and export. Semantic palette roles are emitted as inherited CSS custom properties with profile fallbacks. A gallery embeds one SVG per illustration; one global theme toggle changes those variables without replacing or regenerating any SVG.
- Current bounds: 1–64 nodes, up to 256 edges. No named ports, automatic crossing minimization, general graph optimizer, graph animation or interactive compiled specifications. Label checks detect bounding-box collisions, not all overlaps between edges and labels.

The showcase now contains 13 distinct patterns: parity and multi-state automata, weighted neural network, divisor Hasse diagram, binary tree, dependency DAG, RAG pipeline, bipartite matching, process-state graph, star network, parallel transitions, grid graph and directed cycle with chord. The scientific models stay in examples, not in the rendering API. Tests independently verify language recognition, numerical dimensions, divisibility and graph structure.

Run:
```sh
node --test tests/authoring.test.mjs tests/scientific-*.test.mjs
node checks/scientific-connectivity.mjs
node checks/scientific-connectivity-browser.mjs
node checks/scientific-contact-browser.mjs
```

The optional browser check uses an installed Playwright and local Chromium; neither is needed for viewing the generated offline HTML or SVG. The generated report records bytes, content hashes and one render-and-validate measurement per artifact, not general performance benchmarks. The gallery and screenshots are local build outputs, not committed artifacts.

## Visual regression

Run both browser scripts from the repository root after installing Playwright and Chromium in `sdk/`. Set `CHROMIUM_PATH` to use a local browser build. The gallery test opens each standalone file, compares its checksum and palette, samples paths against formula bounds, and checks the same SVG nodes through a light, dark, light cycle at 1280 and 390 CSS pixels. It writes full-page images and checks an exact return to the first image. For a cross-revision comparison, pass an output directory and a separate, reviewed screenshot directory as the first two arguments. Pin the browser build, fonts, OS and scale for this check. Treat a missing baseline as an unperformed comparison.

The contact test renders 11 arrangements with open and filled heads, both palettes, at 1x and 12x. For each crop it measures the marker alone, the complete arrow, and the target with the stroke included. Adjacent pixels at 20% coverage count as contact. Simultaneous coverage above 70% flags intrusion. The report and PNGs are in `output/contact/`. Pair this finite raster check with the independent continuous geometry tests, including headless edges and the exact original parity path. Review changes to tiny arrowheads on heavy strokes closely. Test coverage cannot guarantee the aesthetics of arbitrary graphs.
