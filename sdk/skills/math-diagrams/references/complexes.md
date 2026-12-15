# Triangulated complexes

Define dot points first, then construct a finite simplicial complex using
`simplicialComplex(triangle(A,B,C), triangle(A,C,D))`. Vertex identity is the
point name, not its coordinates. Triangles must have three distinct vertices;
duplicate triangles are rejected. Up to 256 triangles are supported. The
result draws the faces and edges and exposes `euler` (V − E + F).

`complexBoundary(K)` draws the edges occurring in an odd number of triangles.
`complexCycle(K, edge(A,B), edge(B,C), edge(C,A))` draws an edge chain.
Repeated edges cancel. The result exposes `isCycle`, true when every vertex
has even incidence, and `isBoundary`, true when the chain is a sum of triangle
boundaries. Both checks use coefficients modulo 2; no orientation is needed.
A cycle around a hole can be a cycle without being a boundary. These are
combinatorial checks; the constructor does not test intersections, degeneracy,
or whether the complex is a manifold.

```text
model()
A=dot(0,0)
B=dot(2,0)
C=dot(1,2)
D=dot(1,1,2)
K=simplicialComplex(triangle(A,B,C),triangle(A,D,B),triangle(B,D,C),triangle(A,C,D))
Z=complexCycle(K,edge(A,B),edge(B,C),edge(C,A))
show(K,Z)
```
