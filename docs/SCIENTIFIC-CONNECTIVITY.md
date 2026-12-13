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

- Nodes: unique stable ID, finite SVG coordinates (520 x 300), optional MathJax label, radius, semantic role, initial arrow, accepting ring.
- Edges: unique ID, existing endpoint IDs, optional label, directed flag, explicit bend, loop side and size, semantic role, width, opacity, dash.
- Layers: explicit ordered arrays of unique IDs, rightward or upward order and finite layout box. Preserves author order, not an automatic graph optimizer.
- The same renderer supplies path trimming, reciprocal arcs, self-loops, labels and export. Profile supplies colors, background, geometry scales and arrow style. Do not apply a second theme override to the rendered scene.
- Current bounds: 1–64 nodes, up to 256 edges. Circular nodes only. No generic ports, automatic multiedge separation, crossing minimization, graph animation or interactive compiled specifications. Label checks detect bounding-box collisions, not all overlaps between edges and labels.

The pilot covers a deterministic automaton, a weighted feedforward network and a divisor Hasse diagram. Scientific models stay in examples, not in the rendering API. Test language recognition, dimensions and numerical weights, and partial-order cover relations independently of the drawing.

Run:
```sh
node --test tests/scientific-connectivity.test.mjs
node checks/scientific-connectivity.mjs
PLAYWRIGHT_MODULE=/path/to/playwright CHROME_PATH=/path/to/chrome node checks/scientific-connectivity-browser.mjs
```

The optional browser check uses an installed Playwright and local Chromium; neither is needed for viewing the generated offline HTML or SVG. The generated report records bytes, content hashes and one render-and-validate measurement per artifact, not general performance benchmarks. The gallery and screenshots are local build outputs, not committed artifacts.
