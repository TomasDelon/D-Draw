# Numerical methods and probability

Use a named plot and a bounded iteration count (1–128). Newton draws successive tangent steps. For a bracket use bisect(F,0,2,32). Inspect stop and residuals. A missing bracket, a detected gap, a cycle, an uncertain derivative or a step outside the domain can halt the iteration. Numerical stopping thresholds are absolute and depend on scale.

```text
model()
F=plot(x^2-2,0,2.1)
A=newton(F,.7,6)
X=plot(0,0,2.1)
show(X,F,A)
```

Compare a natural cubic spline and a global polynomial at up to 32 distinct abscissas. Both return signed residuals at the sorted knots. Large polynomial degrees or nearly repeated knots can amplify errors.

```text
model()
A=sites(-2,0,-1,1,0,-.6,1,.8,2,0)
P=interpolate(A,polynomial)
S=interpolate(A,spline)
show(P,S,A)
```

Maximize a linear objective on the convex hull of planar sites. The marked optimal vertices share the largest computed value. Ties use floating-point equality. Negate both coefficients for minimization.

```text
model()
A=sites(0,0,3,0,3,1,1,3,0,2)
H=hull(A)
P=maximize(A,1,1)
show(H,A,P)
```

Jacobi iteration takes a two by two matrix, right side, initial pair and step budget. Observe the residual norms and stop status. Growth beyond a million times the initial residual halts the trace.

```text
model()
M=matrix(1,.65,.65,1)
J=jacobi(M,1.65,1.65,0,1.7,10)
show(J)
```

Counts normalize to a finite mass. Sample means use outcome indices starting at zero, sampling with replacement. Read counts in increasing order with spacing 1/sample size. Specify sample size, number of independent draws of a sample, then an unsigned seed. The generator is deterministic and intended for illustration.

```text
model()
P=counts(1,2,1)
M=sampleMeans(P,5,1200,37)
show(P)
panel(M)
```

Compare seeded random walks. Give a seed, maximum steps, number of paths and an absolute stopping height. Each path gets its own seed and retains the first point on the barrier.

```text
model()
W=walks(7,28,5,7)
show(W)
```

Move the observation along the vertical line. The first panel shows ordinary least squares and vertical residuals. The second shows one sample standard deviation in each principal direction. Equal eigenvalues leave the choice of axes arbitrary.

```text
model()
u=parameter(1.6,-2,2)
A=sites(-2,-1,-1,.2,0,-.6,1,1,2,u)
P=dot(2,u)
F=leastSquares(A)
C=covariance(A)
handle(P)
show(F,A,P)
panel(C,A)
```

Use a uniform density on a bounded interval with optional interior atoms in location, mass pairs. Atom stems and the horizontal density have different units. With total atom mass one the law is discrete. Probability shades (a,b] and includes atoms there. The second panel shows the right-continuous CDF and its generalized inverse at probability u. Move u through the jump and the quantile stays at the atom.

```text
model()
u=parameter(.5,.05,.95)
L=law(0,2,1,.4)
F=cdf(L)
P=probability(L,.5,1.45)
Q=quantile(L,u)
show(P,L)
panel(F,Q)
```

For independent normal observations with known standard deviation, give the observed mean, population standard deviation, sample count and a positive standard normal critical value. From top to bottom the three rows show a confidence interval for the mean, prediction interval for one future observation and posterior credible interval for the mean with a normal prior (specify prior mean and standard deviation after the critical value). The kind field records the interpretation. An optional final argument offsets each row vertically so all three share a scale.

```text
model()
C=confidence(2,1,4,1.96,1)
P=prediction(2,1,4,1.96)
B=credible(2,1,4,1.96,0,1,-1)
show(C,P,B)
```

The direction field and both solutions share the same slope expression. Drag P vertically. The other trajectory starts at Q and remains fixed. The final field argument selects 2 to 32 rows and columns. Solution traces use the bounded RK4 solver from the seed to the right edge. Vertical limits define the field grid and allowed initial values. A solution can extend beyond those limits. Singularities between samples can be missed.

```text
model()
u=parameter(1.3,-1,2)
D=directions(x-y,0,3,-2,2,9)
P=dot(0,u)
Q=dot(0,-1.5)
A=solution(D,P,48)
B=solution(D,Q,48)
handle(P)
show(D,A,B,P,Q)
```
