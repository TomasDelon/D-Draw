# Named mathematical objects

Start with `model()`. Name each object before use and finish with `show(A,B)`. Only the selected geometry is drawn. Use semicolons or new lines. A leading function declaration or parameter is expanded before evaluating the model.

```text
f(x,y)=sin(x*y)
model()
G=graph(f(x,y),-2,2)
P=point(G,1,.6)
T=tangentPlane(G,P)
N=gradient(G,P)
show(G,T,N,P)
```

The graph domain is a square. The point determines the plane and a horizontal gradient vector. Use an interior point. Derivatives use finite differences. `refine(G,.01)` splits cells where edge or center samples differ from linear interpolation. Inspect unresolved for cells remaining after three subdivisions. Fine features can be missed. Use `curvature(G,mean)` or `curvature(G,gaussian)` for a signed color scale. Blue is negative and orange positive, normalized to the largest absolute sample.

## Solids

```text
model()
box(-2,2,-2,2,-2,2,16)
A=sphere(1.5)
B=solid(x^2+y^2-1.5*x)
C=intersect(A,B)
show(A,C)
```

A field is negative inside. Use `sphere(radius,x,y,z)` for an offset center. `overlap(A,B)`, `union(A,B)` and `difference(A,B)` return fields. `intersect(A,B)` returns a sampled curve. Use `slice(A,z,.5)` for an axis-aligned cut. Use `clip(A,1,1,0,.4)` for the mesh on the side x+y ≤ .4. Clipping is open and adds no cap. The optional initial box defines the sampling volume and cells per axis, default ±2 and 12, range 4 to 32. Empty samples do not certify an empty set. Surface depth and transparent overlaps are approximate. Lines are drawn over faces. See [sampling limits](isosurface.md).

## Curves and motion

`C=curve(cos(t),sin(t),t/5,0,4*pi)` gives a path. Apply `S=sweep(C,.13,12)`, `S=extrude(C,0,0,1)` or `S=revolve(C,x)`. `project4(x,y,z,w,start,end,distance)` uses functions of t with w below the projection distance. `geodesic(S,1,0,0,0,1,0)` follows mesh edges between nearest vertices.

`C=solve(y,-x,0,1,0,0,0,2*pi,256)` gives the derivatives of x,y,z, initial coordinates, time interval and step count. See [ODE](ode.md). Use `heat(exp(-5*(x^2+y^2)),.1,.2,1,21)` or `wave(sin(pi*x)*sin(pi*y),1,.1,1,21)` for a fixed-time [PDE](pde.md) surface.

## Transformations

```text
model()
M=matrix(1,0,0,-1)
G=grid(4)
H=transform(M,G)
T=sequence(G,H)
show(T)
```

Enter four or nine row-major entries. `inverse(M)`, `transpose(M)`, `U(M)`, `S(M)`, `V(M)` return matrices. Apply them to geometry before showing them. A sequence interpolates corresponding path vertices through up to eight keys and back. The static view shows the last key. Animated SVG otherwise reveals path lengths over six seconds. This is a geometric trace, independent of physical integration time. Surface-only drawings support static export and interactive orbit. Use animated SVG for playback.

`map((z-1)/(z+1),2,11)` maps a complex grid. `domain(z^2,2,24)` colors input cells by argument and modulus. `sheets(sqrt(z),2,18)` lifts both branches. See [complex functions](complex-grid.md). For planar geometry declare `P=sites(-1,0,0,1,1,0,0,-1)`, then `V=voronoi(P)`, `D=delaunay(P)` or `H=hull(P)`.

See examples/verification/models.json for complete sources. Inspect sampleDrawing(...).observations.objects for numerical results. Use [math notes](math-note.md) only for requested annotations.

In interactive SVG, include the point in `show(G,T,N,P)` to drag it along the graph. The tangent plane and gradient follow it. The local inverse refuses jumps at projection folds and unresolved derivatives. Rotate the view to approach a fold from another angle. Home restores the initial camera and point. Flat models pan and zoom.
