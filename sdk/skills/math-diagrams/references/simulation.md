# Constrained planar motion

Use a named simulation to compute positions and velocities once. Keep drawing
and observation code separate. Time is in seconds. Use one consistent length
unit and one consistent mass unit. For a taller diagram apply a single scale
after simulation. Coordinates point right and down in the following example.

```text
scene(440,360,4)
W=simulate(.004,1000,0,9.81)
 O=body(0,0,0,0)
 A=body(.6,.8,1,0)
 rod(O,A,1)
end()
O=point(220,80)
P=O+180*at(W.A.p,t/.004)
path(none,#bed1dd,2,1,M(O),L(P))
circle(O,4,#bed1dd)
circle(P,13,#ffbc7e)
observe(position,P)
```

* `simulate(step,steps,ax,ay)` stores the initial row plus one row per step.
  Use `item(W.A.v,i)` for the velocity at a step. Interpolation with `at`
  is appropriate for display but can smooth a discontinuous impact.
* `A=body(x,y,mass,radius[,vx,vy])` defines a point mass. Zero mass pins
  the center. A positive radius participates in `contacts(restitution)`.
  Use zero radius for an invisible anchor. Define bodies before their links.
* `rod(A,B,length)` fixes distance. Share a body between rods for a pin joint.
  `cable(A,B,length)` permits slack and projects out separating velocity when
  taut. `spring(A,B,restLength,stiffness[,damping])` applies equal and opposite
  axial forces. A mesh of springs can represent elastic deformation.
* Contact uses frictionless, nonrotating disks, uniform restitution from zero
  to one and swept time of impact in each drift. Simultaneous events resolve
  sequentially. This is not a continuous resting-contact solver. Kicks
  approximate acceleration, and length projection can dissipate energy.
  Halve the step and check the quantity being taught. Use up to 32 bodies,
  4096 steps, 40000 scalar history entries and 600000 units of work.
* For static liquid loads, `load(dynamics)` gives `pressure(y,surface,rho,g)`
  and `panelLoad(A,B,surface,rho,g,width)`. The latter integrates gauge
  pressure exactly over the submerged part of a planar rectangle. Draw
  `force` normal to the loaded face at `center`. At zero load the returned
  position is a placeholder. Omit the resultant and its label.

Try [two rods](../../../examples/worlds/constraints/articulation.dd),
[coupled masses](../../../examples/worlds/constraints/coupling.dd),
[oblique impact](../../../examples/worlds/constraints/oblique.dd) or
[hydrostatic pressure](../../../examples/worlds/constraints/pressure.dd).
