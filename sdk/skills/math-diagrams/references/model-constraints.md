# Simultaneous point constraints

`solvePoint(P, constraint, ...)` finds a point satisfying all constraints that is closest in the XY plane to the named seed point `P`. For example:

```
solvePoint(P,distance(A,3),perpendicular(A,B,A),inside(C,4))
```

Constraints are:

- `on(A,B)`: the infinite line through distinct points A and B.
- `perpendicular(A,B,C)`: the infinite line through C perpendicular to AB.
- `left(A,B)` and `right(A,B)`: the closed half-plane to the left or right of directed line AB, including the line.
- `distance(A,r)`: exactly distance r from A.
- `inside(A,r)`: within or on the circle centered at A with radius r.

All referenced objects must be named single points with finite XY coordinates and z = 0. Coordinates must have absolute value at most 1,000,000; radii must be finite and between 0 and 1,000,000 inclusive. Supply 1–32 constraints. The solver examines boundary projections and pairwise intersections, so its work is bounded and does not depend on sampling resolution. It throws for invalid, degenerate, or infeasible input. Feasibility uses a relative tolerance of 1e-8, so distinctions below that scale are not reliable. Among solutions whose squared distances differ by at most 1e-12 relative to their scale, it chooses the smallest x, then y. The result is a flat, drawable single dot.
