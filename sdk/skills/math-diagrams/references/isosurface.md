# Implicit 3D surfaces

`require('./isosurface.cjs')` exports `mesh(f, bounds, n)` and
`intersect(f, g, bounds, n)`. Each field is a function `(x, y, z) => number`;
its zero set describes the surface. Bounds are
`[xmin, xmax, ymin, ymax, zmin, zmax]`, with finite, increasing endpoints.
`n` is the number of grid cells along each axis (an integer from 1 to 128).
The result of `mesh` is an array of triangles, each containing three `[x,y,z]`
points. `intersect` returns an array of two-point segments approximating the
simultaneous zero set. Results are unindexed and have no guaranteed winding,
ordering, or connectivity; callers can join or deduplicate them as needed.

```js
const { mesh, intersect } = require('./isosurface.cjs')
const bounds = [-1.5, 1.5, -1.5, 1.5, -1.5, 1.5]
const sphere = (x, y, z) => x*x + y*y + z*z - 1
const cylinder = (x, y, z) => x*x + y*y - 0.36
const faces = mesh(sphere, bounds, 24)
const curves = intersect(sphere, cylinder, bounds, 24)
const union = mesh((x,y,z) => Math.min(sphere(x,y,z), cylinder(x,y,z)), bounds, 24)
```

For fields negative inside, `min(f,g)` represents union, `max(f,g)`
intersection, and `max(f,-g)` subtraction. The routines sample a regular
`n³` grid and split each cell into tetrahedra. Mesh vertices use refined edge
roots; curve endpoints are projected toward both zero sets. This is a sampled
approximation: features smaller than the grid, tangencies, coincident surfaces,
and zeros that do not change sign can be missed or ambiguous. Increase `n` to
resolve detail, within the time and memory cost of cubic grid growth. Fields
must return finite values, including near intersection points where numerical
gradients are evaluated.
