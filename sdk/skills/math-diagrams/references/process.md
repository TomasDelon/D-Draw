# Numerical processes

These named objects return flat paths. They are numerical approximations; sampling can miss fine structure and does not prove convergence. Use `box` to set the visible area when necessary.

## Discrete dynamics

```text
model()
box(0,30,0,1,-1,1,12)
A=iterate(3.7*x*(1-x),.2,30)
show(A)
```

`iterate(expression,initial,steps)` plots iteration number against value. The expression uses `x` for the previous value. Steps are limited to 4096.

## Optimization

```text
model()
A=descent(x^2+2*y^2,1,1,.1,20)
show(A)
```

`descent(expression,x0,y0,rate,steps)` draws gradient descent in the xy plane. The gradient uses central finite differences and the rate must be positive. The method can diverge or miss a minimum.

## Stochastic processes

```text
model()
A=walk(42,100)
show(A)
```

`walk(seed,steps)` draws a one-dimensional symmetric random walk against step number. The seed is an unsigned 32-bit integer; the deterministic pseudorandom generator makes a given seed reproducible. It is intended for illustration, not statistical simulation requiring a validated generator.

## Complex dynamics

```text
model()
A=mandelbrot(64,100)
show(A)
```

`mandelbrot(grid,iterations)` draws horizontal runs of sampled cells that have not escaped radius 2 for the quadratic map. The domain is [-2,1] × [-1.5,1.5]; grid is at most 128 and iterations at most 256. Finite iteration counts approximate the set.

## Numerical analysis

```text
model()
A=euler(y,0,1,2,100)
show(A)
```

`euler(derivative,start,initial,end,steps)` plots forward Euler's approximation of dy/dx, with `x` and `y` available in the expression. The interval must increase. This fixed-step method can be unstable and has no error estimate.

## Fourier series

```text
model()
A=fourier(x,8,128)
show(A)
```

`fourier(expression,terms,points)` plots the Fourier partial sum on [-π,π], using 512 equally spaced samples to estimate coefficients. The expression uses `x`; terms are limited to 64 and points to 512. The function is treated as periodic, and discontinuities can produce ringing.
