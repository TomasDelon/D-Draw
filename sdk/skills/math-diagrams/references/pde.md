# Numerical PDE evolution

`require('./pde.cjs').evolve(kind, expression, rate, time, radius, n)` returns `{points}`, an `n` by `n` array indexed by x then y. Each point is `[x,y,z]`, with both coordinates sampled inclusively over `[-radius,radius]`. `expression` is a lab-api arithmetic expression in `x` and `y` specifying the initial displacement or temperature. Boundary values remain fixed at their initial samples. The wave equation starts with zero velocity.

`kind` is `heat` for ∂u/∂t = rate · ∇²u, or `wave` for ∂²u/∂t² = rate² · ∇²u. Rate and time must be finite and nonnegative; radius must be positive; each is at most 1e12. Grid size `n` is an integer from 3 to 201. Initial and evolved values must be finite and within ±1e12. Invalid expressions or values throw.

The solver uses explicit centered differences and automatically selects a time step satisfying the two-dimensional stability condition. It rejects requests exceeding 10,000 steps or 5,000,000 grid-cell steps. Stability does not guarantee accuracy: compare results at finer grid resolutions. For example, `evolve('heat', 'exp(-x^2-y^2)', 0.1, 1, 2, 51)` evolves a sampled initial temperature.
