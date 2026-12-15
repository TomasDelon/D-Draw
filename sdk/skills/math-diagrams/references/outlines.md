# Outlines, local coordinates and detail views

```text
model()
O=dot(0,0)
A=dot(1,0)
B=dot(-1,0)
C=dot(-2,0)
P=contourPath(A,arc(O,pi/2),smooth(.6,B,C))
show(P)
```

A path starts at a named point. Append up to 64 segments. Use `to(end)`, `arc(center,signedRadians)`, `cubic(firstControl,secondControl,end)` or `smooth(firstControlDistance,secondControl,end)`. A smooth join continues the previous tangent. A closed contour ends with `close()`. Curves are sampled. The default sampling can be visible at extreme zoom.

```text
model()
O=dot(0,0)
A=dot(2,0)
B=dot(.8,0)
X=contourPath(A,arc(O,2*pi),close())
Y=contourPath(B,arc(O,2*pi),close())
R=regionOf(X,Y)
M=place(R,O,0,-1,1)
N=clip(M,1,0,0,1.25)
material(Paper,teal,2,.75,hatch)
use(N,Paper)
show(N)
```

Use one exterior and disjoint, contained holes. Winding is normalized before transforms. Self-intersections and overlapping holes are unchecked. `clip(M,u,v,w,d)` retains the side ux+vy+wz ≤ d. `place(shape,origin,angle,sx,sy)` scales in local axes, rotates in radians, then translates. `stamp(shape,P,Q,...)` copies geometry to the named points, up to 128 instances and 50,000 vertices. Apply labels to the new objects for upright text.

```text
u=drag(1,-2,2)
F=plot(x^2,-3,3)
P=at(F,u)
T=tangent(F,P)
show(F,T,P)
handle(P)
inset(P,.7,F,T,P)
```

The detail panel shows a square with the specified half-width in model units. Its center follows P. Use already visible planar objects. Drag only the overview point.
