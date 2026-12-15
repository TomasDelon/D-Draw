# Models of mathematical spaces

These operations produce reusable model objects. Use `box` to set sampling resolution from 4 to 32; default resolution is 12. Paths are sampled approximations.

## Hyperbolic geometry

```text
model()
A=hyperbolicArc(.5,0,0,.5)
B=hyperbolicArc(-.7,0,.7,0)
show(A,B)
```

`hyperbolicArc(x1,y1,x2,y2)` draws the Poincaré disk geodesic between two points strictly inside the unit disk. The disk boundary is not drawn automatically.

## Projective and higher-dimensional geometry

```text
model()
C=curve(cos(t),sin(t),0,0,2*pi)
P=stereographic(C)
show(P)
```

`stereographic(path)` projects sampled points on the unit sphere from the north pole onto z=0. Points at or near the pole are rejected; split paths at the pole. Straight segments between samples approximate the projected curve. For 4D perspective use the existing `project4` operation:

```text
model()
C=project4(cos(t),sin(t),cos(2*t),sin(2*t),0,2*pi,2)
show(C)
```

## Lattices and matrix orbits

```text
model()
L=lattice(1,0,.5,1,3)
M=matrix(0,-1,1,0)
O=orbit(M,L,4)
show(O)
```

`lattice(x1,y1,x2,y2,extent)` uses independent planar basis vectors and an integer extent from 1 to 32. `orbit(matrix,path,count)` includes the original geometry and successive matrix images, up to 64 stages and 50,000 vertices. A 2D matrix requires flat geometry; a 3D matrix accepts spatial geometry. Rapidly diverging coordinates are rejected. Orbits are geometric images, not animation frames.

## Number theory and topology

```text
model()
F=modularPath(13,8)
show(F)
```

`modularPath(numerator,denominator)` draws semicircles in the upper half-plane between successive continued-fraction convergents of a rational number. The denominator must be positive; numerator magnitude and denominator are limited to 1000. An integer has no consecutive convergents and produces no arcs.

```text
model()
K=torusKnot(2,3,2,.6)
show(K)
```

`torusKnot(p,q,majorRadius,minorRadius)` samples the closed curve with integer windings of magnitude at most 32 and major radius greater than positive minor radius. Coprime windings produce a knot; non-coprime windings retrace a component rather than drawing every component of a torus link.

## Finite interval refinement

`intervals(lo,hi,k,u1,v1,...)` starts at [lo, hi]. Each step keeps the indicated fractions of each surviving interval. Specify one to eight ordered subintervals of [0, 1] with disjoint interiors. Rows are spaced by one tenth of the original width. Depth is limited to 0–16 and the full drawing to 4096 intervals. Rescale if a retained interval collapses numerically.

`intervalMeasure(C)` yields the point (depth, surviving length) for that finite step. For the middle-thirds construction the length is (2/3)^k.

```text
model();k=steps(2,0,5,8);C=intervals(0,1,k,0,1/3,2/3,1);P=intervalMeasure(C);N=ordinate(P,k,y,3);show(C);panel(N)
```
