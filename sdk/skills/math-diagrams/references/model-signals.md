# Signals and complex integrals

## Sampled convolution

```text
model()
A=convolution(exp(-x^2),exp(-x^2),-4,4,-3,3,100,256)
show(A)
```

`convolution(f,g,tMin,tMax,xMin,xMax,samples,steps)` plots the trapezoidal approximation to the integral of `f(t)*g(x-t)` over the finite interval `[tMin,tMax]`. Both expressions use `x` as their variable. The output has `samples+1` points; `steps` is the number of integration subintervals. Samples range from 1 to 512, steps from 1 to 2048, and their combined evaluation budget is 500,000. Nonfinite samples fail. Truncation and sampling can miss tails or singularities.

## Haar reconstruction

```text
model()
A=haar(1,2,3,4)
show(A)
```

`haar(average,detail...)` reconstructs a piecewise constant function on `[0,1]`. Supply a power of two coefficients, at most 1024, ordered as the global average followed by detail coefficients from coarse to fine and left to right. At each level a value `a` and detail `d` reconstruct the two child values `a+d` and `a-d`. This convention uses averages rather than orthonormal coefficients. Vertical segments connect jumps.

## Circular contour integral

```text
model()
A=contour(1/z,0,0,1,256)
show(A)
```

`contour(expression,centerReal,centerImag,radius,samples)` integrates counterclockwise by default. Append a sixth argument of -1 to reverse orientation or 1 to keep it. The residue estimate divides by the signed winding as well as 2*pi*i. Integration proceeds around a circle using midpoint quadrature and draws the cumulative complex integral in the complex plane. The result also contains `estimate=[real,imaginary]` and `residue=[real,imaginary]`. The latter represents the sum of enclosed residues only when the residue theorem applies. Radius must be positive and at most one million; samples range from 4 to 4096. Expressions use the complex-grid expression language. Detected nonfinite values, large samples, and branch-cut crossings fail; finite sampling can still miss a pole or branch cut and does not establish accuracy or analyticity.
