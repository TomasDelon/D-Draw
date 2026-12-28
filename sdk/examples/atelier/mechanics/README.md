# Mechanics on the drawing board

These eight editable scenes use [rig.dd](../../assets/rig.dd) for dimensions, forces, supports, gears, springs and joints. The crank, pinion and pendulum reuse [vectors.dd](../../assets/vectors.dd) for polar geometry. The SVG is transparent. Use a dark background such as the gallery's `#101010`. Screen y increases downward. Linear coordinates and vector lengths are drawing units. All angles reported by the model are radians.

Drag the pulley, rack, slide or glider to seek its current half-cycle. Under reduced motion the mechanism stays at the chosen pose. For the pendulum and vertical springs, drag the dashed release position. The balance has two independent inputs and no clock-driven motion. Home restores the initial configuration.

| Study | Manipulate | Test a change |
| --- | --- | --- |
| [Travelling pulley](travelling-pulley.dd) | Pull the grip or lift the block. The two vertical strands change length together. | Change the period from 6 to 8 seconds. The displacement ratio remains two. The tension varies less because the prescribed acceleration decreases. |
| [Resolving gravity](pendulum-forces.dd) | Drag the bob to either side. Its weight remains vertical. | The tangential component reverses at the bottom. The projection residual stays zero within rounding error. |
| [A pendulum in phase space](pendulum-portrait.dd) | Drag the dotted bob along the arc. Compare the angle and angular speed at the bottom and at a turning point. | Set `A=0.52` through the input API. The orbit approaches an ellipse as the release angle decreases. |
| [Rack and pinion](rack-and-pinion.dd) | Drag the rack. Compare the marked travel with the arc on the pitch circle. | Set `sweep=1.5`. The travel decreases in proportion to the swept angle. |
| [Exchanging energy](coupled-energy.dd) | Drag the gold release outline vertically. Each color tracks one part of the total energy. | At `b=57` the masses move together. At `b=-57` they move in opposite directions and the middle spring changes length. |
| [Unequal gliders](twin-gliders.dd) | Move either glider. The light mass travels twice as far while G stays fixed. | Set `a=64`. Peak extension and spring force both decrease. The period is unchanged. |
| [Sliding fulcrum](sliding-balance.dd) | Slide either weight. The support follows the combined center of mass. | Move both loads by equal distances in the same direction. The support translates with them. |
| [Crank and slider](crank-slider.dd) | Drag the copper slide. Compare its speed at the ends and the middle of the stroke. | Set `length=284`. Rod inclination changes while stroke length stays fixed. |

The pulley assumes an inextensible cord, a concentrated load, negligible rotating inertia and no slip. Its tension arrows include the acceleration needed to drive the motion. The gears use sampled 20° involute flanks and a straight rack with ideal pitch motion. Root fillets, clearance under load and tooth deformation are outside this model. The gliders move without friction on a level track with a massless linear spring. The force arrows on the gliders show only the horizontal forces. The balance solves static moments with a weightless beam. The slider follows a prescribed harmonic displacement, so the crank turns at variable angular speed.

## Reading the two linked plots

The rigid pendulum has a point mass and no damping. The mint arrow is tangent to the bob's path. The gold point on the right follows the same angle and angular speed. The dotted release angle controls the energy. The calculation uses an arithmetic–geometric mean for the period, a fourth-order Runge–Kutta scan of the auxiliary angle on a quarter cycle, cubic interpolation and reflection. Playback stretches one physical cycle to six seconds at every amplitude. Read the actual period from `period`. The output `energy` is energy divided by mass times length squared.

The energy chart uses two equal masses, ideal springs and displacements relative to static equilibrium. The outer spring and the moving mass of each oscillator share a color. Purple represents elastic energy of the middle spring. The bar at the left of the chart shows the present shares. The chart to its right shows the next twelve seconds, normalized to the total energy of the chosen release. Both masses start at rest. The two normal modes complete five and six cycles in that interval.

The checks compare the phase portrait with a separate 4,096-step integration of the angle and angular velocity. Across seven releases and 513 instants per release, the largest sampled angle difference was below 1.5 × 10⁻⁸ radians and the largest relative energy residual was below 8 × 10⁻¹². For five spring releases and 505 instants per release, the relative energy residual stayed below 1.3 × 10⁻¹². The sampled chart boundaries differed from instantaneous energy shares by less than 0.34 drawing units, including halfway between chart samples.

## Reuse a measurement

The last point in `dimension` shifts the upright label relative to the midpoint. The two witness lines run from the exact endpoints to the dimension. The signed offset is perpendicular to the segment. Positive points to the right when moving from P to Q on the screen.

```text
scene(400,300,1)
load(rig)
P=point(45,50)
Q=point(165,210)
rail(P,Q,#92abc5)
D=dimension(P,Q,50,#d5e6f4,"L",point(-12,18))
V=vectorAt(Q,40,-30,#ffb780)
tex("F",V.tip+point(16,-10),28,#ffb780)
```

Use `sdk.compileProgram(source)(seconds, inputs)` for numerical observations. For the balance, try `{left:217,right:570}`. For a rendered sample, `sdk.compileSampler(source)(phase)` takes a fraction of a cycle from 0 to 1. Run `node checks/atelier-mechanics.cjs` from the project root for the physical checks. Append `--browser` to check touch, mouse and Home in offline Chromium.
