# Fields, waves, heat and spacetime

```text
model()
A=wireField(1,1)
B=wireField(-1,1)
show(A)
panel(B)
```

For a straight wire perpendicular to the page, supply signed current and inner radius. Three rings of tangential arrows show relative strength within each diagram. A positive current emerges from the page. The observation relativeField gives I/r at each radius, omitting the common physical constant. Reversing the sign reverses the circulation.

```text
model()
u=parameter(0,-3,3)
E=induction(cos(t),-3,3,u,3)
show(E)
```

Supply smooth flux per turn as a function of t, lower and upper time, observation time and turn count. The point tracks the induced voltage on a sampled graph of minus the flux derivative times the number of turns. Finite differences can miss rapid changes or lose precision at large time offsets.

```text
model()
u=parameter(pi/2,0,pi)
P=polarization(1,1,u)
show(P)
```

The two component amplitudes and relative phase in radians define the electric field tip over one cycle.

```text
model()
C=pvCycle(1,1,1,3,4,3,4,1)
show(C)
```

Supply alternating volume and pressure values. A closed sequence of directed straight segments represents a quasistatic path. Positive work is work by the system, the signed integral of pressure against volume. Supply consistent physical units.

```text
model()
S=slab(2,100,20,2,2,1,1)
show(S)
```

Steady one-dimensional conduction with constant area and no internal sources. After area and two boundary temperatures, give thickness and conductivity per layer. Observations report signed flux and total power. Use matching units.

```text
model()
u=parameter(1,0,5)
P=boltzmann(u,0,1,1,2,3,4)
show(P)
```

Supply thermal energy kT followed by energies of individual states. Horizontal positions indicate state order. At zero temperature the population splits equally among the lowest states.

```text
model()
u=parameter(.5,-.65,.65)
A=dot(-1,1)
B=dot(1,1)
L=segment(A,B)
O=dot(0,0)
C=dot(-2.2,2.2)
D=dot(2.2,2.2)
X=segment(O,C)
Y=segment(O,D)
T=boost(L,u)
P=boost(A,u)
Q=boost(B,u)
show(X,Y,L,T,P,Q)
```

Planar coordinates are x and ct. A boost maps a point, path or polygon into a frame moving at signed speed u in units of c. The original horizontal chord joins simultaneous events. Their transformed images remain on the same pair of null rays.
