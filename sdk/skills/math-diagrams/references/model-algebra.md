# Bases, eigenspaces and finite probability

```text
model()
M=matrix(2,1,1,3)
P=dot(4,-2)
C=resolve(M,P)
E=eigensystem(M)
D=decomposition(M)
show(C,P)
panel(E)
panel(D)
```

Use row-major entries. The columns of M are the basis. Resolve draws the coordinate contributions. Decomposition draws the left singular directions scaled by singular value. The observations include U, S, V and the Frobenius residual of U S Vᵀ. Numerical rank uses a threshold of 10^-12 relative to the largest singular value. Both operations accept two or three dimensions. The planar eigensystem reports continuous-time stability at the origin. A complex pair gives no real axes. A scalar matrix admits all directions, recorded by fullPlane. Classification near repeated or zero eigenvalues is sensitive to rounding.

```text
model()
k=steps(0,0,8,6)
P=mass(.25,.75)
Q=condition(P,.9,.1)
T=matrix(.8,.2,.1,.9)
R=markov(Q,T,k)
show(P)
panel(Q)
panel(R)
```

Use two to 64 normalized outcome probabilities. Condition takes likelihoods in outcome order and rejects zero evidence. Markov transitions multiply a row distribution by a row-stochastic 2×2 or 3×3 matrix. Zero to 1024 steps can be evaluated. For animation, `steps(initial,minimum,maximum,seconds)` selects discrete integer states on a reversible timeline spanning at most 256 increments. Use the arrow keys to advance one state in the interactive SVG. Each stem occupies a fixed horizontal position between zero and one.
