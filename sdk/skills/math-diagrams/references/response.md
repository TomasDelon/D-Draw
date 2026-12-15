# Dynamic systems

Use angular frequency in radians per second. Vary its base-ten logarithm to inspect two decades on each side of the corner frequency.

```text
u=drag(0,-2,2)
H=relaxation(1,1)
P=frequency(H,10^u)
G=bode(P,gain)
A=bode(P,phase)
show(P)
panel(G)
panel(A)
handle(G)
```

The left arrow is the complex response. Drag the magnitude marker in the middle panel. The right panel follows the same frequency. Values are available in the sample. The magnitude is in decibels, the phase in principal degrees. Wrapped phase can jump at the negative real axis. Use a sweep within one branch. Exact poles and logarithms of zero are rejected.

Use constant-first polynomial coefficients for a proper transfer function of order at most eight. For example, `H=transfer(coeff(1),coeff(1,.001))` denotes 1/(1+.001s). The `stable` flag tests denominator roots through order two. Higher orders return null. Poles and zeros are not canceled. `T=feedback(H,2,negative)` forms H/(1+2H). Positive feedback reverses the sign.

```text
u=drag(.001,0,.005)
H=relaxation(1000*.000001,5)
P=stepResponse(H,u,0)
show(P)
handle(P)
```

This first-order step starts at zero and tends to 5 V with time constant RC. For an RL current, replace the system with `H=relaxation(.02/20,100/20)`. The time constant is L/R and the final current is the source voltage divided by resistance. Both examples assume ideal components and a single exponential response. For free decay set the final value to zero and supply a nonzero initial value. This operation accepts strictly proper first-order functions with finite DC gain.

## Composing a feedback loop

Use `H=relaxation(1,2);T=feedback(H,1,negative);D=loopDiagram(T);K=loopGain(T);show(D,K)`. The diagram uses the name of the forward system and the sign of the summing input. K displays the scalar feedback gain. Use `poles(T)` for the roots of a first- or second-order denominator before any pole-zero cancellation. Singular or improper closed loops are rejected.

## Planar linear systems

Use `M=linearSystem(-.4,-2,2,-.4);P=dot(1,0);R=stateFlow(M,P,8);Z=poles(M);show(R,P);panel(Z)`. Entries are row-major. The unforced trajectory solves the constant two-state system starting at P. The points in the second panel are eigenvalues in the complex plane. The stable flag tests asymptotic stability. The exponential is sampled using the trace and discriminant, including repeated eigenvalues. Time windows are bounded to 100 divided by the sum of the magnitudes of the half-trace and square root of the reduced discriminant, with no spectral restriction when both vanish. Ill-conditioned matrices can lose precision.

## Uniform sampling and finite filters

Use `X=sampleTone(7,10,20);F=plot(cos(2*pi*7*x),0,2);G=plot(cos(2*pi*3*x),0,2);show(F,G,X)`. Frequencies are in Hz. X contains cosine samples from index 0 through the final index (1–512). The signed alias belongs to [−rate/2, rate/2).

Use `X=samples(1,0,0);H=samples(.25,.5,.25);Y=fir(X,H);show(X);panel(Y)`. The output is the full discrete linear convolution with zeros outside the finite inputs. Each source accepts up to 256 samples and each result up to 512. The values array retains the unscaled samples.
