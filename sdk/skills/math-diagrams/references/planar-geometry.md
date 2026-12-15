# Planar geometry

`require('./planar-geometry.cjs')` exports three dependency-free functions. Points are finite `[x, y]` pairs; the functions do not mutate their inputs.

- `hull(points)` returns the convex hull vertices counterclockwise, starting at the lexicographically smallest point. Duplicate and intermediate collinear points are omitted. An entirely collinear input returns its endpoints.
- `voronoi(points, [xmin, xmax, ymin, ymax])` returns one counterclockwise clipped polygon per input site, in input order. Bounds must be finite and strictly increasing. Empty cells are `[]`; duplicate sites receive identical cells. Vertices are not repeated to close polygons.
- `delaunay(points)` returns counterclockwise triangles as arrays of actual point coordinates. Duplicate sites are ignored. Fewer than three distinct non-collinear sites yield `[]`. For cocircular sites either valid diagonal may be chosen.

These routines use floating-point arithmetic; nearly degenerate or extreme-scale inputs can be numerically unstable. They are intended for diagram generation rather than exact geometric predicates.

Run `node sdk/test-planar-geometry.cjs` from the repository root to check the module.
