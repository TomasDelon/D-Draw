# Surface operations

These operations produce reusable model objects. Meshes are sampled approximations; increasing the box resolution improves their detail.

## Explode faces

`explode(A,d)` translates each face by signed distance `d` along its oriented normal. Degenerate faces stay in place. The result is a collection of separated faces, not a closed solid.

```text
model()
box(-2,2,-2,2,-2,2,12)
A=sphere(1)
E=explode(A,.15)
show(E)
```

## Parametric patch

`patch(x(u,v),y(u,v),z(u,v),uMin,uMax,vMin,vMax)` samples a rectangular parameter domain into quadrilateral faces. Both intervals must increase.

```text
model()
P=patch(u,v,u*v,-1,1,-1,1)
show(P)
```

## Point in parameter coordinates

`uvPoint(P,u,v)` evaluates the original parameterization of a patch at a point within its domain.

```text
model()
P=patch(u,v,u*v,-1,1,-1,1)
Q=uvPoint(P,.5,-.5)
show(P,Q)
```

## Mesh section

`sectionMesh(A,a,b,c,d)` intersects mesh faces with the plane `a*x+b*y+c*z=d`, interpolating along edges. It accepts implicit solids as well as explicit surfaces. Segments are returned separately; coplanar faces and isolated points are not filled or traced. Nonconvex faces with more than two intersections are omitted.

```text
model()
A=sphere(1)
C=sectionMesh(A,1,1,1,.3)
show(A,C)
```

## Principal curvatures

`principal(G,x,y)` estimates the two ordered signed principal curvatures of a graph at `(x,y)` using centered finite differences and the upward normal. Its `value` is `[minimum, maximum]`; the marker lies on the graph. Estimates can be inaccurate near discontinuities or at poorly scaled coordinates, and samples extend slightly beyond the graph domain at its boundary.

```text
model()
G=graph(x^2+2*y^2,-1,1)
K=principal(G,0,0)
show(G,K)
```

The optional final arguments of patch set the two directional subdivision counts independently. See [Short spatial declarations](model.md#short-spatial-declarations) for moving frames, planes, cylinders and depth-aware materials.
