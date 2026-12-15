# Domains, singularities and limits

```text
model()
u=parameter(1,.25,2)
F=pieces(x,-2,0,co,x+u,0,2,cc)
P=dot(0,u)
show(F,P)
handle(P)
```

Each pieces group contains an expression in x, its start and end and two endpoint flags. Use c for closed and o for open. The first flag describes the left endpoint. Order the groups without overlaps. Use finite endpoint values and at most 16 groups. Breaks inside each branch use the same numerical samples as piecewise. Two separate branches never share a stroke. For a common open and closed point the closed marker paints last.

```text
model()
e1=parameter(.5,.1,1)
F=plot(x^2,-.25,1.25)
B=limitBand(F,.5,e1)
P=dot(.5,.25+e1)
show(F,B,P)
handle(P)
```

limitBand takes a polynomial plot, an interior point and a positive epsilon. It chooses a symmetric interval inside the plot domain. For each trial delta, the absolute derivative coefficients evaluated at abs(x)+delta bound the derivative throughout the interval. The mean value theorem bounds the change in the polynomial. Sample the object's delta, bound, epsilon and value. The search uses floating point with a small margin. It gives a conservative interval and does not provide a formal rounding certificate.

```text
model()
R=radical(-2,1.25,1,-1,0,0)
show(R)
```

radical(lo,hi,c,r1,...,rn) draws both real branches of y^2 = c times the product of the factors (x-ri). Repeat a root to specify multiplicity. Sample singularities and empty. The solver splits at each root before sampling and preserves isolated points. It accepts up to twelve real factors and one nonzero scale. It does not factor general implicit equations.

```text
model()
A=dot(-2,1)
B=dot(2,1)
L=segment(A,B)
H=matrix(0,0,1,0,1,0,1,0,0)
D=projective(H,L,3)
show(L,D)
```

projective uses a nonsingular row-major 3×3 matrix on planar strokes and points, with the last argument setting the visible square's half-width. Opposite sides of the horizon clip separately. A point with zero homogeneous denominator appears in excluded. Curved inputs use the sampled polyline. See coordinates.md for circle inversion.

```text
model()
F=plot(x^3-x,-1.5,1.5)
A=area(F,-1.4,1.4,positive)
B=area(F,-1.4,1.4,negative)
show(A,B,F)
```

area clips the plotted polyline between the given bounds and splits fills at interpolated zeroes. Reversing the bounds reverses the signed integral and each contribution. An optional positive or negative filter selects the displayed patches only. Sample signedArea, area, contributions, complete and gaps. With missing intervals the values cover visible runs only. This is a numerical integral of the rendered interpolant. It cannot certify continuity or convergence of improper integrals.

## Following a branch

Use one definition for both the stroke and its moving points. The closures of `pieces` determine which value `at` returns at a shared endpoint. Both ends can be open. A hole, an uncovered interval, an input outside the domain or a nonfinite result rejects the point. Keep the driver in the domain throughout playback. Use `pickPoint` when you actually need to name an open limiting position.

```text
model()
d=parameter(.45,.01,1)
F=pieces(x^2,-1,0,co,x+1,0,1,cc)
P=at(F,-d)
Q=at(F,d)
B=at(F,0)
show(P.focus,Q.focus,F.ink,tag(B,b,-.12,.1).ink)
handle(Q)
```

Paint the branch endpoints after nearby moving points so a near miss leaves an open end visible. For a removable hole with a separately defined value, paint the value last. Exact coincidence must restore a filled point.
