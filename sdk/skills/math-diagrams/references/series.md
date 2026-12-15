# Local approximation, series and orientation

```text
model()
F=plot(sin(x),-2,2)
P=at(F,.5)
T=taylor(F,.5,3)
show(F,T,P)
```

Supply a named plot, expansion center and degree from zero to six. Use a smooth expression supported by the bounded differentiator. An intermediate derivative may hit its expression budget before degree six. Coefficients in ascending powers of x minus the center are numerical. Use derivative(T) to differentiate the approximation.

```text
model()
S=partials(x^n,0,6,0,.5,128)
E=errors(S,1/(1-x))
show(S)
panel(E)
```

Each error point has coordinates (index, maximum sampled absolute error). The rms observation uses equal weights at the same sample points. Errors accepts family or partials with a finite target and no detected gaps. Between-sample errors can be larger.

```text
model()
A=contour(1/z,0,0,1,128,1)
B=contour(1/z,0,0,1,128,-1)
show(A,B)
```

The paths trace the cumulative complex integrals, not the integration circle. Their final imaginary coordinates are opposite. See [signals](model-signals.md) for quadrature limits.
