# Numerical expression analysis

`sdk/calculus.cjs` exports `calculus(source, domain, options)`. It uses the lab expression syntax and accepts a finite increasing domain `[min, max]`. The optional `samples` is an integer from 32 to 8192 (default 512). Example for SDK integrators:

```js
const calculus = require('./calculus.cjs');
const curve = calculus('sin(x)', [0, 3.2]);
const roots = curve.roots();          // { values, diagnostic }
const extrema = curve.extrema();      // [{ x, y, kind: 'min' | 'max' }]
const derivative = curve.derivative(1); // { value, error, diagnostic }
const tangent = curve.tangent(1);     // { x, y, slope, intercept, error, diagnostic }
const area = curve.integral(0, 3.2);  // signed; reversed limits reverse the sign
```

`curve.evaluate(x)` returns the finite value or `null`; out-of-domain points and limits throw. `curve.domain` preserves the supplied interval and `curve.gaps` reports detected singularities or non-finite samples. Integration across a detected gap returns `null`, including removable holes; split the domain explicitly if appropriate. Derivatives at interval boundaries and detected gaps are unavailable. A failed or uncertain derivative returns `null` and a diagnostic. Integral error is an estimate based on two Simpson grids, and a large estimate produces a diagnostic.

These are bounded numerical probes, not symbolic proofs. A finite grid can miss closely spaced roots, oscillations, discontinuities and narrow invalid regions; an error estimate can also be overly optimistic. Roots include sign changes and near-zero sampled extrema, and extrema are interior local candidates; endpoint extrema and stationary inflections are not returned. Increase `samples`, inspect gaps, and independently validate results when correctness matters. Use the package export `sdk.calculus`.

`sdk.calculus('x', [-1,1]).between('-x')` returns signed integral 0 and area 2. Optional arguments after the second expression set the two integration limits. Reversing them reverses only the signed value. Check `status`, `gaps`, `error` and `diagnostics` before using a result. A zero-width interval gives exact zero. Other finite results are approximate or unresolved. Detected gaps make the integral undefined.
