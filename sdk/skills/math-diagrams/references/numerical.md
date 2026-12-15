# Numerical studies

Arrows indicate positive traversal along the curve or positive normals on the surface. Reverse the final argument to -1 to reverse both the arrows and the sign. Inspect value and contributions for the integral and its terms. Midpoints on ordered segments and centroids of triangle fans approximate the integral. The surface orientation follows the mesh winding. Use consistent, convex faces. A singularity between samples can be missed.

```text
model()
C=curve(cos(t),sin(t),0,0,2*pi)
A=lineIntegral(C,-y,x,0,1)
show(C,A)
```

```text
model()
G=graph(.25*(x^2-y^2),-1,1)
A=flux(G,0,0,1,1)
show(G,A)
```

Compare signed RK4 error at each solver time with the exact x coordinate of a harmonic oscillator. The display scales the vertical error by 100. Read maxAbs on A or B in original units.

```text
model()
S=solve(y,-x,0,1,0,0,0,2*pi,4)
T=solve(y,-x,0,1,0,0,0,2*pi,8)
A=errorTrace(S,x,cos(t))
B=errorTrace(T,x,cos(t))
M=matrix(1,0,0,100)
C=transform(M,A)
D=transform(M,B)
show(C,D)
```

Compare the exact solution and a second-difference approximation of y'' = f(x) on [0,1] with fixed endpoint values 2 and 3. Double the final interval count to refine the mesh.

```text
model()
F=plot(2+x+sin(pi*x),0,1)
B=boundary(-pi^2*sin(pi*x),0,1,2,3,4)
show(F,B)
```

Discard 180 iterations per parameter value before plotting eight successive states. Slow convergence can leave transient points near a bifurcation.

```text
model()
B=bifurcation(r*x*(1-x),2.5,3.8,.22,180,8,90)
show(B)
```

Heat diffusion with the initial boundary held fixed. Heat and wave choose a stable time subdivision automatically. An optional sixth argument sets the step count explicitly. Unstable choices fail. Inspect stability for the ratio and its limit.

```text
model()
u=parameter(.08,0,.2)
G=heat(sin(pi*(x+1)/2)*sin(pi*(y+1)/2),1,u,1,9)
show(G)
```
