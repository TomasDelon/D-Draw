# Spatial scenes and scientific studies

Find a source with `ddraw find galaxy`, copy it with `ddraw start world-spiral-galaxy stars.dd`, then change the equations in the file. The [study sources](../../../examples/worlds/) are ordinary programs. Adapt one relation at a time and verify it with observations.

## Rotating samples

```text
scene(600,420,12)
camera(.2,.6,1,0,0,0)
G=samples(i,160)
 a=i*.13
 x=(35+i)*cos(a)
 y=(35+i)*sin(a)
 z=.55*i-44
 rate=1
 w=.2+.8*i/160
end()
particles(G.x,G.y,G.z,G.rate,G.w,2*pi*t/duration,2,#8cdafe)
```

The first five columns are equally sized finite constant arrays. Each point rotates around the z axis by rate times phase in radians. A weight of zero hides the point. Other weights up to one select eight batches of opacity and stroke size. The size argument must be positive and at most 64. Use flat RGB hex colors. These batches are drawn in brightness order and do not compute occlusion. Use separate layers for different colors. For periodic motion, test that the accumulated angle for each rate closes at the loop boundary.

## Other reusable tools

- Append `,1` inside the closing parenthesis of `mesh(...)` to specify the light vector in world coordinates. Rotate the camera and check a fixed patch. See [membrane modes](../../../examples/worlds/fields/membrane-modes.dd).
- Use `load(orb)` for a light-facing radial highlight on a projected circle. Pass the center, radius, source point and three colors. This is a shading cue. See [binary system](../../../examples/worlds/astronomy/barycenter.dd).
- Use `load(phasors)` for complex amplitude arithmetic. See [packet scattering](../../../examples/worlds/quantum/scattering.dd).
- Use `solve` with constant seeds in a bounded replication. All integrations share the scene budget. See [fluid mixing](../../../examples/worlds/fluids/mixing.dd).
- Use `frames(72)` once at the top level for script-free animation. The range is 2–900, capped at 32 poses for mesh or particle layers. The interactive clock and integration accuracy are independent.

## Choosing an astronomical model

[Spatial curvature](../../../examples/worlds/relativity/spatial-curvature.dd) shows an equatorial spatial slice outside a Schwarzschild black hole. Drag the rim to change the Schwarzschild radius, proportional to mass. The vertical direction is an embedding coordinate. Time does not run along it. At zero mass the slice is flat.

[Photon capture](../../../examples/worlds/relativity/photon-capture.dd) integrates null geodesics using azimuth as the independent variable. In units of the Schwarzschild radius the unstable circular orbit lies at 1.5 and the critical impact parameter is 3√3/2. Marker speed illustrates traversal. See [Gourgoulhon, Geometry and Physics of Black Holes, §8.5](https://relativite.obspm.fr/blackholes/bholes.pdf#page=248).

[Accretion disk](../../../examples/worlds/astronomy/black-hole.dd) illustrates apparent bending with a movable image arc. It does not ray-trace a disk. The solar system compresses sizes, periods and distances. The spiral galaxy uses a rotating density pattern without mutual gravitational forces. Use the binary system to explore a circular Newtonian model.
