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

[Accretion disk](../../../examples/worlds/astronomy/black-hole.dd) uses a thin equatorial disk around a nonrotating black hole. Drag the upper rim vertically to change the observer elevation. For visual context see [NASA’s accretion disk visualization](https://science.nasa.gov/svs/black-hole-accretion-disk-visualization/).

Use `load(bending)` and `impact(radius,phi)` for a distant observer. Radius and impact parameter are measured in Schwarzschild radii. The data covers 3–15 in steps of 0.5 and 0–3π radians in steps of π/56. The function interpolates both axes and clamps outside them. The primary band uses the angle from the observer, with each successive half-turn reaching the opposite side of the disk. In particular a secondary image is not a scaled ellipse.

Regenerate the numerical data with `node sdk/scripts/bending.cjs` followed by `node sdk/scripts/scene-library.mjs`. The generator shoots rays from infinity with initial inverse radius zero and derivative 1/b. It bisects the initial slope until the RK4 orbit reaches the specified inverse radius at the specified azimuth. Run `node sdk/test-bending.cjs` to check the inverse map by centered differences at 72 points. The sampled tolerance applies to inverse radius. It gives no global accuracy guarantee. The illustrative shading, opacity, orbital speeds and filaments do not model relativistic radiative transfer, spin or light travel delay.

Use `concat(list(0,1),list(2,3))` to pack numeric columns for interpolated reads with `at`. Use `soften(2)` around a group followed by `end()` for a Gaussian blur in drawing units. To add scattered light without losing detail, stamp the same symbol at lower opacity in the softened layer and retain a sharp copy.

The solar system compresses sizes, periods and distances. The spiral galaxy uses a rotating density pattern without mutual gravitational forces. Use the binary system to explore a circular Newtonian model.

## Textures

Use a seeded texture around existing shapes. For example, a patch of mist can use the following source.

```text
scene(320,220,4)
texture(.015,.1,3,44,7,.42,5)
 circle(120,110,85,#bfdafe)
end()
```

The two frequencies set horizontal and vertical grain. Use 1–6 octaves, an integer seed and displacement in drawing units. The optional final pair controls the transparency threshold and contrast. Omit both for displacement alone. A scene supports 16 filters. Keep layers bounded and apply a crop outside the texture to preserve a silhouette. Check performance on the intended display as these filters require pixel processing by the SVG viewer.

[Sun](../../../examples/worlds/astronomy/sun.dd) uses these layers for granulation and looping prominences. Drag the right limb to change the prominence height. This is a plasma illustration, without magnetohydrodynamic simulation.

[Earth](../../../examples/worlds/astronomy/earth.dd) uses simplified [Natural Earth 1:110m land](https://naturalearth.s3.amazonaws.com/110m_physical/ne_110m_land.zip) in the [public domain](https://www.naturalearthdata.com/about/terms-of-use/). The land asset is a fixed orthographic projection centered at 16° E, 16° N with a radius of 200 drawing units. Crop it to the disk before scaling. Drag the illuminated hemisphere horizontally. Clouds, volcanic glow and surface colors are illustrative and do not represent observations.

## Experimental interactive paint cache

Wrap expensive, stable paints in cache(x,y,width,height) and end(). Include all filter bleed inside this local rectangle. Keep controls, inherited paint styles and continuously changing shapes outside it. Move a cached group through a parent transform. The interactive player can reuse a transparent bitmap at 1.25 times device resolution. A resized viewport, viewBox change or changed layer restores vectors and schedules a fresh paint. A layer over four million pixels or a blocked image decode keeps its vectors. Static and script-free exports stay vector-only. The three astronomy close-ups are experimental.

### Choose a reusable construction

Search ingredients with `ddraw assets --find impulse`. Search finished sources
with `ddraw find merge`. Copy a program with `ddraw start world-merge example.dd`.
The gallery loads source from the same directory as the public examples.

* [Mechanics](../../../examples/worlds/mechanics/). Choose the system boundary before drawing forces. Mark the physical point of application and use a separate two-ended dimension for distance. Test momentum across contact, including the instant the velocity changes. The figure-eight integrates equal masses from [Chenciner and Montgomery, figure 1](https://perso.imcce.fr/alain-chenciner/huit.pdf#page=1). Changing mass requires changing the equations and testing closure again.
* [Mathematical methods](../../../examples/worlds/methods/). Give a free parameter a handle. Show its consequence through geometry on the same scale. In PCA, the perpendiculars are residuals and the axis is the control. In the Cauchy study, the tail depends on the tolerance. Test both ends of that tolerance range.
* [Computing systems](../../../examples/worlds/systems/). Put a comparison between the operands it reads. In a merge, preserve the identity of equal keys and hide the comparator when a row is exhausted. For a register, distinguish the address marker from the stored value. Test the first step, a tie and termination.

A fixed example such as a tree rotation illustrates one local transformation.
Do not describe it as a general balancing algorithm. Expose quantities through
`observe` for verification without adding a dashboard to the illustration.
