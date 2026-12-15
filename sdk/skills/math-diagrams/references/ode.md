# Coupled ODE solver

`require('./ode.cjs').solve(expressions, initial, start, end, steps)` integrates three coupled first-order equations. `expressions` is an array of three lab-api arithmetic expression strings for dx/dt, dy/dt, dz/dt; expressions can refer to `x`, `y`, `z`, and `t`. `initial` is an array of three finite coordinates. `start` and `end` are distinct finite time bounds; decreasing time is supported. `steps` is an integer from 1 to 10,000. Coordinates, derivatives, and time bounds are limited to ±1e12.

The result has `points` (three-coordinate arrays including the initial point), corresponding `times`, `stepsCompleted`, `maxError`, and `diagnostic`. Each accepted step uses two half RK4 steps. `maxError` is the largest componentwise local step-doubling estimate, `|fine - coarse| / 15`; it is not a bound on accumulated or chaotic trajectory error. A non-null diagnostic means integration stopped early because a state or derivative was non-finite or exceeded the limit, or a possible denominator or tangent singularity was detected. Singularity detection is numerical and cannot prove continuity. Invalid inputs and expressions throw. Compare results with more steps when accuracy matters.

For example: `solve(['y', '-x', '0'], [1, 0, 0], 0, 2 * Math.PI, 100)` traces an oscillator. The constant `pi` is also available inside expression strings.
