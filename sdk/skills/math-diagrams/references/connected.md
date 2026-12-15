# Connected models

Move the apex directly. The second panel tracks the right support's vertical reaction. The force vector scale is a drawing length per force unit.

```
u=drag(3,0,6);A=dot(0,0);B=dot(6,0);C=dot(u,4)
T=truss(pin(A),roller(B),bar(A,C),bar(B,C),bar(A,B),load(C,0,-8))
F=reaction(T,A,.24);G=reaction(T,B,.24);Q=reading(T,B,vertical,u)
show(T,F,G,C);handle(C);panel(Q)
```

Drag the voltage marker to vary the upper resistance. The last two resistors are parallel.

```
u=drag(1000,250,4000);A=dot(0,4);B=dot(4,4);C=dot(4,2);D=dot(4,0);E=dot(0,0)
Z=circuit(source(A,E,9),wire(A,B),resistor(B,C,u),resistor(C,D,4000),resistor(C,D,4000),wire(D,E))
Q=reading(Z,C,voltage,u);show(Z,C);panel(Q);handle(Q)
```

The solver uses ideal DC sources and positive resistances, or a statically determinate planar truss. A dedicated reading panel fits its horizontal and vertical scales independently. Use sampled observations for physical values. The response has 49 samples in a linked view or 193 in a single continuous plot with gaps at detected singularities. For a mechanism that can lose stability, attach the handle to a persistent input point. Voltage is relative to ground or the negative terminal of the first voltage source. A sample sweep represents parameter variation, without implied physical elapsed time.

## Units

`model();L=quantity(80,cm);D=quantity(1,m);W=total(L,D);P=coordinate(W,L,cm);show(P)` produces (180,80). Quantities store SI values. Total and coordinate conversion require matching dimensions. Units include m, cm, mm, km, s, ms, min, kg, g, N, kN, V, mV, A, mA, ohm and kohm. Ordinary untyped arithmetic does not check dimensions.
