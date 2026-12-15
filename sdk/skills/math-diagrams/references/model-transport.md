# Transport and physics

## Parallel transport on a sphere

```text
model()
A=sphereTransport(pi/2,t,0,pi/2,0,0,1,128)
show(A)
```

`sphereTransport(theta,phi,start,end,vx,vy,vz,steps)` transports a nonzero initial tangent vector along a curve on the unit sphere. The expressions for colatitude `theta` and longitude `phi` use `t` in radians. The initial vector is in Cartesian coordinates and must be tangent to the sphere. The output draws the curve, the path of the vector tip, and the final vector. Transport uses shortest rotations between successive samples, so curved paths are approximated; use more samples to improve accuracy. Steps must be an integer from 1 to 2048. Antipodal consecutive samples are rejected.

## Softened electrostatic potential

```text
model()
A=electrostatic(.25,1,-1,0,0,-1,1,0,0)
show(A)
```

`electrostatic(softening,q,x,y,z,...)` draws the potential on the xy plane as a surface, summing `q/sqrt((X-x)^2+(Y-y)^2+z^2+softening^2)` for one to 16 charges. The electrostatic constant is taken as one. Softening must be positive. The current model box supplies the xy domain and the current resolution supplies the sampling, capped at 64 subdivisions per axis.

## Probability density

```text
model()
A=probabilityDensity(exp(-x^2-y^2),0)
show(A)
```

`probabilityDensity(real,imaginary)` draws `real^2+imaginary^2` as a surface for the complex wavefunction whose two components are expressions in `x` and `y`. It does not normalize the wavefunction. The current model box and resolution define the sampled domain, with at most 64 subdivisions per axis; undefined samples are rejected.

## Elastic disc collision

```text
model()
A=discCollision(-2,0,1,0,1,.5,2,0,-1,0,1,.5,2)
show(A)
```

`discCollision(x1,y1,vx1,vy1,m1,r1,x2,y2,vx2,vy2,m2,r2,time)` evolves two freely moving discs through at most one frictionless, perfectly elastic collision. It draws initial and final circle outlines and center points. Masses and radii must be positive, time nonnegative, and initial discs must not overlap. Velocities and collision time are available in the returned object; a null collision time means no collision occurred within the interval. This idealized model ignores walls, spin, and external forces.
