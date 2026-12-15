# Sampled mesh analysis

```js
const { geodesic, curvature } = require('./mesh-analysis.cjs')
const path = geodesic(faces, [0, 0, 0], [1, 1, 0])
const { mean, gaussian } = curvature((x, y) => (x*x + y*y)/2, 0, 0)
```

`geodesic` accepts faces as arrays of at least three `[x,y,z]` vertices, as returned by `isosurface.cjs` for triangles. Equal coordinates identify shared vertices. It finds the nearest vertex to each input point and uses Dijkstra's algorithm with Euclidean edge lengths. The result includes both selected vertices; it is an edge-constrained approximation, not a continuous surface geodesic. Empty meshes and disconnected endpoints return `[]`. Nearest-vertex ties use the first encountered vertex.

`curvature` estimates derivatives of the height graph `z = f(x,y)` by centered finite differences. `mean` uses the upward normal; `gaussian` is orientation-independent. The optional positive step `h` defaults to `1e-4`. Samples and results must be finite; invalid inputs or non-finite results throw. Accuracy depends on scale, smoothness and step size: compare results at several steps, since finite values do not guarantee accurate derivatives.
