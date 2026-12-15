# Fields and physics in model()

Each example is a complete drawing. Expressions use `x`, `y`, and `z`; angles are in radians. A graph's domain applies to both x and y. Surface field components describe rates in x and y; their z coordinate is lifted onto the graph.

```
model();G=graph(.2*(x^2+y^2),-2,2);F=fieldArrows(G,-y,x);show(G,F)
model();G=graph(.2*(x^2+y^2),-2,2);S=streamline(G,-y,x,1,0,6,240);show(G,S)
model();C=curl(-y,x,0,0,0,0);show(C)
model();D=divergence(x,y,z,0,0,0);show(D)
model();M=matrix(2,0,0,1);E=tensorEllipse(M,0,0);show(E)
model();B=bloch(pi/3,pi/4);show(B)
model();O=kepler(2,.5);show(O)
```

`fieldArrows(graph,dx,dy)` samples directions on a regular grid, normalizing arrow lengths to make direction visible. The optional fourth argument is the fraction of a grid step in the xy-plane, greater than zero and at most one. The default is .35. Try `fieldArrows(G,-y,x,.63)` on an eight-cell grid for longer shafts. Arrowheads scale with projected length as the camera moves. `streamline(graph,dx,dy,x0,y0,duration,steps)` integrates those components with RK4 until the duration ends or the path leaves the graph domain; steps must be an integer from 1 to 2000. Both reject non-finite samples.

`curl(Fx,Fy,Fz,x0,y0,z0)` and `divergence(Fx,Fy,Fz,x0,y0,z0)` estimate derivatives at a point using centered finite differences. Their `value` is available in model observations. Curl draws its vector; divergence draws the signed scalar along the z axis. These are numerical approximations and require a smooth field near the point.

`tensorEllipse(matrix,x,y)` draws the image of the unit circle under a 2×2 matrix, centered at (x,y). `bloch(theta,phi)` draws the unit Bloch vector from spherical angles. `kepler(a,e)` draws a planar Kepler ellipse with a focus at the origin, semimajor axis `a > 0`, and eccentricity `0 <= e < 1`.
