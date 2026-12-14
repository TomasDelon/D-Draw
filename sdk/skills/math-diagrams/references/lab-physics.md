# Physics studies

Use a study's single editable expression for static, interactive and animated SVG. Append `.details()` to see units and labels. In an interactive SVG, Space plays or pauses, the arrow keys step, and Home restores the authored state. Time in each model is independent of the six-second presentation loop.

| Study | Editable original | Variation |
| --- | --- | --- |
| Planar field | [Oscillator](../../../examples/studies/physicslab-oscillator.dd) | [Saddle](../../../examples/studies/physicslab-saddle-flow.dd) |
| Pendulum | [Conservative](../../../examples/studies/physicslab-pendulum.dd) | [Damped](../../../examples/studies/physicslab-damped-pendulum.dd) |
| Optics | [Critical angle](../../../examples/studies/physicslab-critical-angle.dd) | [Reversed media](../../../examples/studies/physicslab-reversed-media.dd) |
| Waves | [Odd harmonics](../../../examples/studies/physicslab-odd-harmonics.dd) | [Beats](../../../examples/studies/physicslab-beats.dd) |

From `sdk/`, substitute any study key from the table in these commands. The output filenames must be unused.

```sh
node test-lab-physics.cjs
node generate-cli.cjs studies physicslab-critical-angle > demo.dd
node generate-cli.cjs draw demo.dd demo.svg interactive
node generate-cli.cjs draw demo.dd demo-loop.svg animated
node generate-cli.cjs frame demo.dd .25 demo-quarter.svg
node generate-cli.cjs sample demo.dd .25
node generate-cli.cjs gif demo.dd demo.gif 640 12
```

## Planar fields

`flow(vx,vy,x0,y0,halfWidth,duration,step).details()` takes two expressions in `x,y`. The remaining arguments default to `1,0,2,2*pi,.05`. Use a seed inside the square domain. Drag the selected tracer to project onto the computed orbit, or drag elsewhere to start an orbit from a new seed. Blue follows the field forward, teal follows it backward, and rings mark grid points where the velocity vanishes. The arrows show direction.

The fourth-order Runge–Kutta solver compares the requested step with two half-steps at shared times and shows their maximum position difference. The difference measures sensitivity to step size. Each direction is limited to 2,048 coarse steps and 4,096 fine steps. It stops at the last accepted point before a sampled domain exit or a nonfinite evaluation. Denominator and tangent-pole sign changes between sampled stages also terminate integration. A pole without a sign change may still be missed if none of the sampled stages reaches it. Equilibrium markers come from the arrow grid. Dragging to an equilibrium produces a stationary trajectory.

For `flow(y,-x,1,0,2,2*pi,.05)`, the oracle is `(cos(t),-sin(t))` with energy `(x²+y²)/2 = .5`. Across 101 forward phases, the largest position error was `2.03 × 10⁻⁸` and the largest step difference was `3.04 × 10⁻⁷`. For `flow(x,-y,.5,.5,2,.5,.1)`, the oracle is `(.5 exp(t), .5 exp(-t))` in both directions. Halving the requested step reduced the maximum forward position error from `2.22 × 10⁻⁸` to `1.41 × 10⁻⁹`. The saddle study stops at both domain exits.

## Pendulum

`pendulum(angle,length,damping,periods,step,gravity,energy).details()` defaults to `60,1,0,4,.04,9.81,0`. Angle is authored in degrees from the downward vertical. Length is in metres, gravity in m/s², damping in s⁻¹ and integration step in seconds. The solver releases from rest and evolves `θ″ = -(g/L) sin(θ) - damping × θ′`. The phase portrait uses radians and radians per second. The energy panel shows specific kinetic and potential energy in joules per kilogram. Use `0` as the seventh positional value to hide it. The rod drawing uses a bounded visual scale.

Drag the bob to release it from a new angle. Seeking, pausing and replaying use one trajectory for all three views. The duration is the requested number of small-angle periods. The presentation restarts the release when the loop wraps. `sample` reports both the small-angle estimate and a measured period when two downward zero crossings fit in the window. The step comparison uses the same sampling procedure as the planar field solver.

At 1° the measured periods at 1 m and 4 m are 2.006106 s and 4.012207 s, a ratio of 1.999997. At 65° and 1 m the period is 2.180438 s versus the small-angle prediction of 2.006067 s. Over four nominal periods, the largest conservative energy drift is `1.43 × 10⁻⁶ J/kg` at the fine step and `4.24 × 10⁻⁵ J/kg` at the coarse step. Changing the third argument from `0` to `.4` brings the energy from 5.6641 to 0.2239 J/kg with zero maximum sampled gain. For damped motion, the reported drift from the initial energy includes physical loss. Use `largestGain` to check monotonicity.

## Reflection and refraction

`optics(n1,n2,angle,sweep,arcs).details()` defaults to `1.5,1,25,60,1`. Angles are in degrees from the normal. Sweep runs from the authored angle to the sweep angle and back. The normal moves with the intersection. Drag the impact point or incident segment horizontally. The reflected and transmitted endpoints follow from the incident ray. Set the fifth value to zero to hide angle arcs.

The reflected angle has the same magnitude as the incident angle. Transmission uses the principal branch of `asin((n1/n2) sin(θi))`. The sweep holds at the critical angle when it crosses it. With 1.5 and 1, the critical angle is 41.810315°. At phase .25 the limiting transmitted ray grazes the interface. At phase .5 the transmission observation is `null` and its ray is absent. Reverse the first two arguments and phase .5 gives a transmitted angle of 35.264390° at 60° incidence. For numerical boundary checks, author angles `asin(2/3)*180/pi-.001`, `asin(2/3)*180/pi` and `asin(2/3)*180/pi+.001`.

For a mirror without a transmitted ray, use `optics(1.5,1,25,60,1,mirror).details()`. Drag the incident segment or impact point to edit the incidence angle; the reflected angle follows it. The two index arguments are retained for the shared optics syntax and do not affect reflection in mirror mode.

## Rotating vectors

`waves(seconds,staged,term(amplitude,frequency,phase),...).details()` takes one to seven terms, with frequencies in hertz and phases in degrees. The signed amplitude sets the phasor and its absolute value sets the spectrum bar. Drag along the waveform to select time. The gold endpoint and waveform cursor display the vertical projection of the vector sum. Each term keeps its color in the vector chain, its contribution at the cursor and the spectrum.

Use `waves(1,1,odd(4))` for the first four odd harmonics with reciprocal amplitudes. The staged poster shows the complete construction at phase .8. Set `staged` to 0 to show the full sum throughout. With `staged=1`, playback begins with the fundamental, introduces the other terms in order and reveals the spectrum. Export phase `.84` with `frame` for the final still. The added harmonics fade before the loop wraps. The waveform shows the same active coefficients as the vectors in every frame. For the odd sequence, the magnitudes are 1, 1/3, 1/5 and 1/7. Overshoot near the jump stays visible. Equal amplitudes at the same frequency and phases 90° and 270° cancel.

`odd(7)` extends the sequence through the thirteenth harmonic. Its spectrum uses a shared frequency unit to keep the seven labels apart.

The beat study uses 5 and 5.5 Hz, giving a .5 Hz beat. Change the second frequency to 5.75 Hz to obtain .75 Hz and expose a nonclosing two-second loop. The plotted samples use at least 12 intervals per shortest cycle up to a 384-interval budget. A trace beyond that budget is flagged and omitted, and the details view warns separately about more than 12 cycles in the animation. Loop closure checks whether each nonzero term completes an integer number of turns in the requested duration.

The public seam tests exercise these analytical checks, alternate field expressions, constrained drags and singularity termination. [Physics seam tests](../../../test-lab-physics.cjs)

## Rendering checks

For an independent four-term sine sum at 101 off-key phases, the largest difference from the observed waveform value was `3.34 × 10⁻¹⁵`. The observed endpoint projection and waveform sample agreed at all 101 phases.

All eight studies produced static, interactive and script-free animated SVGs in both themes. Browser checks at 360 and 960 pixels verified geometry changed on drag, Home restored the first frame, arrow stepping reproduced the same frame and pause stopped playback. They also checked grazing transmission and total internal reflection at their respective phases, plus transmission for the reversed media. The exported SVGs retained all 144 animation frames. The largest animated SVG was approximately 710 KB.
