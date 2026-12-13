# Connectivity: first scientific capability

Experimental static JavaScript authoring API. Not a new portable SDK compiled family.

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
- Routing: compact (default) uses tangential cubic self-loops, a smaller arrowhead, extra arrow clearance and tighter reciprocal bends. Standard preserves the older route for comparison. Parallel edges need explicit bends.
- The same renderer supplies path trimming against circles and boxes, reciprocal arcs, self-loops, labels and export. Profile supplies colors, background, geometry scales and arrow style. Do not apply a second theme override to the rendered scene.
- Current bounds: 1–64 nodes, up to 256 edges. No named ports, automatic crossing minimization, general graph optimizer, graph animation or interactive compiled specifications. Label checks detect bounding-box collisions, not all overlaps between edges and labels.

The showcase now contains 13 distinct patterns: parity and multi-state automata, weighted neural network, divisor Hasse diagram, binary tree, dependency DAG, RAG pipeline, bipartite matching, process-state graph, star network, parallel transitions, grid graph and directed cycle with chord. The scientific models stay in examples, not in the rendering API. Tests independently verify language recognition, numerical dimensions, divisibility and graph structure.

Run:
```sh
node --test tests/scientific-connectivity.test.mjs
node checks/scientific-connectivity.mjs
PLAYWRIGHT_MODULE=/path/to/playwright CHROME_PATH=/path/to/chrome node checks/scientific-connectivity-browser.mjs
```

The optional browser check uses an installed Playwright and local Chromium; neither is needed for viewing the generated offline HTML or SVG. The generated report records bytes, content hashes and one render-and-validate measurement per artifact, not general performance benchmarks. The gallery and screenshots are local build outputs, not committed artifacts.
