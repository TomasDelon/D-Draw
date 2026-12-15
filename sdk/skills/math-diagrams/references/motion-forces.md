# Motion and forces

See [Kinematics](kinematics.md) for trajectories, rolling contact and single oscillators. See [Loads](mechanics.md) for beams and stress.

## Components and moments

```text
model()
O=dot(0,0);A=dot(-1,0);B=dot(1,0);C=dot(-1,2);D=dot(1,-2)
F=vector(A,C);G=vector(B,D);L=segment(A,B)
R=resultant(O,F,G);M=torque(R)
show(L,F,G,M)
```

Name geometry and loads separately. To isolate one body, show only that body's lines and its applied vectors. The resultant records the sum and moment about O. Here the sum vanishes and the torque points along negative z. Force and torque have different units. Values use the drawn vector differences, so use a consistent physical scale for input forces.

For a head-to-tail decomposition, replace the last line with `H=segment(C,D);X=component(F,H);Y=remainder(F,H);show(F,X,Y)`. H supplies the direction in two or three dimensions. Zero contributions have no visible shaft.

## Linked readings

```text
model()
u=parameter(1,0,2)
T=trajectory(t,t^2,0,2,128);P=position(T,u)
Y=ordinate(P,u,y,2)
show(T,P);handle(P);panel(Y)
```

Drag P to move the numerical marker. Select x, y or z and optionally request 0 to 6 decimals. Omitting both optional arguments keeps the original unlabelled y reading. Use a separate input name such as u so t remains the trajectory variable.

## Oscillators and orbits

```text
model()
u=time(0,12,8)
S=spring(1,.08,1,1,0)
P=coupled(S,.4,0,0,u)
show(P)
```

`coupled(S,link,x2,v2,time)` uses two identical grounded mass-spring oscillators with identical viscous damping and a nonnegative spring between them. S supplies the first initial state. The two rows show signed displacements from equilibrium. Observations include positions, velocities, accelerations and mechanical energy. The symmetric and antisymmetric modes use stiffness k and k+2 link respectively.

```text
model()
u=time(0,6.28318530718,8)
B=binary(2,.6,3,5,u)
show(B);cycle()
```

`binary(axis,e,m1,m2,time)` draws barycentric paths for two positive point masses at relative semimajor axis axis, starting at periapsis with G=1. It solves Kepler's equation for an ellipse with 0 ≤ e < 1. The period is 2 pi sqrt(axis^3/(m1+m2)). Close a cycle only over whole periods. Highly eccentric periapsis motion can be undersampled in playback. For a fixed orbit outline use `kepler(axis,e)`.

For rolling, arguments may also be named quantities. `R=quantity(150,cm);V=quantity(10.8,kmph);T=quantity(500,ms);W=rolling(R,V,T)` uses metres, metres per second and seconds internally. Use mps for metres per second. Bare numbers must already use consistent units.

## Fluid motion

```text
model()
A=dot(-2,-1);B=dot(2,1);V=controlVolume(A,B)
P=ports(V,.25,left,.5,-5,right,.75,2,top,.5,1)
show(V,P)
```

Define the lower left and upper right corners, then the arrow scale and up to 16 side, fraction, signed rate triples. Fractions increase rightward on top and bottom, upward on left and right. Outflow is positive. P records inlet, outlet and net accumulation rate in a common unit. Rates are prescribed integrated fluxes. No interior flow field is inferred.

```text
model()
A=flowTrace(1,t,0,0,0,2,stream,32)
B=flowTrace(1,t,0,0,0,2,path,32)
C=flowTrace(1,t,0,0,0,2,streak,32)
show(A,B,C)
```

`flowTrace(vx,vy,x0,y0,start,end,kind,steps)` integrates planar velocity expressions in x, y and t with 2 to 128 fixed steps. A streamline freezes the field at the end time. A pathline follows a particle released at the start. A streakline samples particles released at equal time intervals and observed together at the end. Streakline work grows quadratically with step count. maxError estimates local RK4 error by step doubling. The solver rejects detected poles and nonfinite states but can miss singularities between probes.

## Collision bodies

```text
model()
u=time(0,3,6)
D=discCollision(-2,0,1,0,2,.5,2,.4,-1,0,1,.5,u)
A=disc(D,1);B=disc(D,2)
show(A,B)
```

Select a current circle and its center with `disc(D,index)`. Each exposes the instantaneous velocity. Show D directly to compare both initial and current outlines. See [Transport](model-transport.md) for the elastic contact assumptions.

## Fast circular motion

Start with `cycle()` for a closed model. Check the last pose against the first and inspect the midpoint between two sampled poses. A tip can follow a chord inside the intended arc even when both sampled poses are exact. Try `cycle(192)` for one revolution or `cycle(288)` for a faster coupled part. The optional integer from 48 through 288 sets a minimum sample count within the model work budget. It does not close an open trajectory. More samples can increase export size.

Place `handle(B)` on a visible point that goes around once per cycle. A point on a faster part can reach the same position twice with the rest of the mechanism in different states. For explicitly sampled cycles the exporter can share a rigid outline when its vertices agree with uniform rotation across the samples. Keep the actual geometry in the source.
