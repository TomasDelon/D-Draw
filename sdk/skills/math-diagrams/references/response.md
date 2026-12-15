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
