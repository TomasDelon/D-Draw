# Coordinates and sections

```text
model()
F=dot(1,2)
A=dot(-4,4)
B=dot(4,-4)
D=segment(A,B)
K=conic(F,A,B,1,7)
show(K,D,F)
```

The first point is the focus, the next pair defines a directrix. Eccentricity 1 gives a parabola. The last argument bounds distance to the focus, trimming infinite branches. Use 0.6 for an ellipse or 1.6 for a hyperbola. Use distinct directrix points and keep the focus off that line.

```text
model()
O=dot(0,0)
A=dot(1,0)
C=circle(A,1)
I=invert(C,O,2)
show(C,I,O)
```

The last argument is the inversion radius. Invert a point or planar circle. The pole itself gives an excluded result. When a circle passes through the pole, the line image is shown up to two inversion radii on either side of the nearest point.

```text
u=drag(1,0,2*pi)
O=dot(0,0)
C=circle(O,1)
P=polarPoint(O,1,u)
R=vector(O,P)
S=ordinate(P,u)
show(C,R,P)
panel(S)
handle(P)
```

The ordinate panel tracks the y coordinate against the angle in radians.

```text
model()
K=section4(1,1,1,1,0)
show(K)
orbitCamera(-50,310,25)
```

The hyperplane ax+by+cz+dw=h cuts the unit hypercube with coordinates from −1 to 1. The first four arguments give the normal, the fifth gives h. The output is a 3D isometric representation of the section. Its observations include the original 4D coordinates and adjacency pairs. Projected crossings never create new vertices. Near coincident vertices within 10^-10 in each coordinate merge. Outside the cube the result is empty, so show an additional reference point for sweeps through empty states.
