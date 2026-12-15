# Real analysis, probability and dynamics

These commands sample numerical values; finite sampling is not a proof of continuity, convergence, a limit, or long-term behavior. Use `box` to adjust the visible area.

## Piecewise graphs

For explicit open and closed endpoints use [pieces](branches.md). The same guide covers signed area, limit bands, real algebraic branches and projective clipping.

```text
model()
A=piecewise(-1,-2,0,1,0,2)
show(A)
```

`piecewise(expression,start,end,...)` accepts one or more triples. Each expression uses `x` and each interval increases. Pieces are drawn as separate paths, including when their endpoints coincide, so jumps between pieces are never joined. Both endpoints are sampled; the drawing does not indicate whether an endpoint is included. Detected nonfinite values and sampled singularities break paths and are reported in `gaps`; narrow or undetected singularities may still be missed.

## Function sequences

```text
model()
A=family(x^n,1,5,0,1,64)
show(A)
```

`family(expression,first,last,start,end,samples)` plots each indexed function with variables `x` and `n`. Indices are integers from 0 to 256, with at most 65 functions; samples is 1 to 512. Nonfinite samples split paths and appear in `gaps`. Finite sampling may miss discontinuities between samples.

## Partial sums

```text
model()
A=partials(x^n,0,5,0,1,64)
show(A)
```

`partials(term,first,last,start,end,samples)` plots the sums from index `first` through each index up to `last`. The same index and sample limits as `family` apply. These are finite floating-point sums, not a convergence test; nonfinite samples are reported in `gaps`.

## Epsilon and delta

```text
model()
A=epsilon(1,2,.5,.25)
show(A)
```

`epsilon(x0,limit,epsilon,delta)` draws the boundary of the rectangle defined by the positive epsilon and delta. This is a visual aid and does not check a function or establish a limit. Boundary lines do not encode strict inequalities.

## Random walk distribution

```text
model()
A=walkdist(10,.5)
show(A)
```

`walkdist(steps,p)` draws probability masses for the endpoint of a walk starting at zero, with independent +1 steps of probability `p` and -1 steps of probability `1-p`. Steps range from 0 to 1024 and `p` from 0 to 1. Probabilities are computed by floating-point recurrence and very small tails can underflow.

## Bifurcation sampling

```text
model()
A=bifurcation(r*x*(1-x),2.5,4,.2,200,40,128)
show(A)
```

`bifurcation(expression,rMin,rMax,initial,burn,keep,samples)` iterates a map in `x` at `samples+1` equally spaced values of `r`, discards `burn` iterations, and plots the next `keep` values as dots. Burn is 0–4096, keep 1–256, samples 1–512, with at most one million total iterations. Divergent or nonfinite trajectories stop and are reported in `gaps`. Finite transient and parameter sampling can miss or misrepresent attractors.

## Areas between sampled plots

Use `S=enclose(F,G)` to shade between two continuous plots sampled on the
same horizontal interval. The polygon follows F forward and G backward.
A crossing reverses winding. This gives a visual region, without estimating
its signed or unsigned area. Detected domain gaps reject the construction.
For example, use `F=plot(sin(x),-1.6,1.6);G=taylor(F,.36,2)`.

Use `L=staircase(F,8,left)` or `U=staircase(F,8,right)` for endpoint
rectangles on 1 to 128 equal subintervals. Each total is a signed sum.
For increasing functions the left sum is lower and the right sum is upper.
The roles reverse for decreasing functions. For nonmonotone functions
endpoint samples need not give Darboux bounds.
