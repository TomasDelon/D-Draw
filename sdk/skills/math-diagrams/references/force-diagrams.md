# Force and measurement conventions

Identify the body, instant and question. Keep assumptions in the editable source and accessible description.

- Anchor a force tail at its physical application point. Use the center of mass for uniform gravity, the attachment for a pull and the resultant contact point for a support. For a point mass all forces share its position. Keep the whole shaft visible. Move a label if necessary, never the force.
- Draw a vector with one head. Use a common force scale, shorten the head with short shafts and omit zero vectors.
- For propagation along a path use `directed(A,B,.6)`. The line reaches B and its arrowhead sits 60% along the path. Choose a fraction in (0,1]. For mirror rays draw virtual extensions dashed without arrows and check reflection angles as the source moves.
- For a variable overlap, use the exact width. A zero width or height in `block` produces no painted area. Check first contact and full overlap.
- Check the rendered endpoints after screen transforms. For tension, the shaft must be collinear with the string and point toward the support. Test both sides of vertical.
- For a scalar separation, join the two projected landmarks with a thin double-headed dimension arrow. Center its MathJax symbol beside it. Use matching dashed guides all the way to the landmarks. Omit the number line unless coordinates matter. Use an arc between the defining rays for an angle.
- Keep a reference pose faint and dashed when it clarifies a comparison. Prefer local symbols to equations, legends or instructions. Hide drag cues until hover. Allow temporary label crossings during manipulation.
- Check the initial view without its title. Change one input. Verify the fixed quantities, moving anchors, force directions and limiting case independently. Review four numbered drafts together. Add only approved drawings to the selection.

## Approved examples

In the horizontal spring, the restoring force starts at the spring attachment, weight at the block center and the normal at the floor contact midpoint. The green dimension between the dashed equilibrium and current center projections measures separation. When the block crosses equilibrium the force reverses. At equilibrium the force and dimension disappear. The double arrow encodes magnitude alone.

For the approved pendulum at release, the bob is a point mass. Tension and weight share its center. Only at release from rest does tension reduce to the radial component of weight. Keep the tension label on the same side in the string frame and the weight label fixed relative to gravity. Check the sweep through vertical in both directions.

For the approved frictionless incline, the weight remains vertical at the centroid. The reaction starts at the contact midpoint and stays perpendicular to the plane. For this uniform block with no normal acceleration, check that the reaction balances the normal component of weight. At vertical it vanishes.

For the approved projectile, draw instantaneous velocity tangent to the path at the particle. Derive it from position with respect to time. Use one scale for velocities and an independent scale for acceleration. At the apex the vertical velocity vanishes while the horizontal component remains and gravity still points down.

For the approved rolling wheel, both velocities use the ground frame and the same scale even when the camera tracks the wheel. Check the derivative of the rim position relative to the ground. The rim speed is zero at contact and twice the center speed at the top. Hide the arrowhead at zero.

For the approved slider-crank, derive the slider position from the rigid rod and rail constraint. Draw links to their actual pins. Verify rod length and compare both velocities with position differences through a whole turn. Check both reversals and keep the labels continuous across the angle wrap.

For the approved four-bar linkage, distinguish changing a configuration from changing the construction. Turning the crank moves the probe along a fixed locus. Repositioning the probe redraws the locus. Keep the same assembly branch throughout the turn and verify velocity at fixed local probe coordinates.

## Authoring from a reference

Inspect the approved picture at rest, then write down the application point, direction, scale and zero case for each arrow. Identify one quantity the reader can vary. Locate the physical handle that controls it. Draw the rest from dependencies. Keep a reference pose fixed in the same coordinate system.

Use the model operations below with named planar points. Angles are in radians, positive counterclockwise. Dimensions and offsets are in scene units.

| Expression | Meaning |
|---|---|
| `shiftBy(A,dx,dy)` | A point translated from A. Use this for the attachment on a moving body. |
| `polarAt(A,r,u)` | A point at radius r and angle u about A. |
| `block(M,w,h,u)` | Rectangle about M. The rotation u defaults to zero. |
| `support(A,B,pitch)` | Solid edge with hatching on the right when moving from A to B. Reverse endpoints to swap sides. |
| `coil(A,B,turns,r)` | Spring with straight leads and 1–32 turns. Keep endpoints apart throughout the gesture. |
| `arcFrom(A,r,start,sweep)` | Signed angle arc of at most one turn. |
| `push(A,dx,dy)` | Open arrow starting at A. Components are relative to A. A zero vector draws nothing. |
| `span(A,B)` | Two arrowheads at the ends of the measured separation, omitted at coincidence. |
| `tag(A,symbol,dx,dy)` | MathJax outline at a fixed offset. An optional fifth numeric argument hides it at zero. Use `vec_F_s`, `mvec_g`, `theta`, `v_P` or similar short symbols. |

The supported alphabet is Latin letters, digits and a subset of named Greek symbols. For rotation use a sine/cosine offset that rotates continuously. Place the dimension between the ends of two matching projections. Point the force away from the contact along the actual line of action.

A movable attachment with a restoring force can be expressed directly.

```text
u=drag(1,-1.5,1.5)
A=dot(-4,0)
M=dot(u,0)
B=shiftBy(M,-.5,0)
show(
  coil(A,B,8,.24).construction,
  block(M,1,1).ink,
  push(B,-u,0).focus,
  tag(B,vec_F_s,-u/2,.67,u).focus,
  M.ink
)
handle(M)
```

Check the exact point where the arrow disappears. Then change sign. Inspect the label position on both sides. Test the drag on the actual compiled output at a narrow width, with the code button closed. Check for clipped symbols, arrows floating off the body and misleading motion. Compare with the original reference before using the pattern again.
