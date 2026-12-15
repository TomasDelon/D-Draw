# Bounded algebra helpers

`sdk/algebra.cjs` exports three synchronous helpers. Require the module directly:

```js
const {differentiate, dual, rational} = require('./algebra.cjs');
differentiate('x^3 + sin(x)'); // expression accepted by lab-api's expr
dual('x^2 + 3*x', {x: 2});   // {value: 10, derivative: 7}
rational('1/3 + 0.125');     // '11/24'
```

Expressions use decimal literals, parentheses, unary `+` and `-`, and `+`, `-`, `*`, `/`, `^`, with the same precedence and right-associative powers as lab-api. Multiplication must be explicit. Symbolic and dual expressions also support identifiers, `pi`, `e`, and `sin`, `cos`, `exp`, `log`, `sqrt`. Their exponents must be nonnegative numeric literals (decimal exponents are allowed). Pass the differentiation variable as the second argument to `differentiate` or the third argument to `dual`; it defaults to `x`. Supply all other identifiers as finite numbers in the `values` object. Symbolic results are unsimplified and preserve the original expression's domain restrictions; they are not proofs of differentiability at singularities. Dual evaluation throws on non-finite intermediate values or derivatives.

`rational` accepts numeric expressions only and performs exact arithmetic on decimal literals. Its powers require an integer exponent between -256 and 256. Results are reduced, with a positive denominator; integers have no `/1`. Division by zero throws.

Inputs are limited to 1,024 characters, 96 tokens, and 64 levels of parser nesting. Symbolic output is also limited to 96 tokens so it can be passed to lab-api. Rational intermediate numerators and denominators are limited to 4,096 bits. Invalid syntax and unsupported operations throw; no source is dynamically evaluated.
