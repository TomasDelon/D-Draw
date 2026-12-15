# Complex expression grids

`require('./complex-grid.cjs').grid(expression, radius, count)` maps a square grid in the complex plane. It returns an array of polylines, each an array of `[x, y, 0]` points in the image plane. The domain spans `[-radius, radius]` on each axis, with `count` evenly spaced lines in each direction. Defaults are radius 2 and count 9.

```js
const { grid } = require('./complex-grid.cjs');
const paths = grid('(z-i)/(z+i)', 2, 9);
```

Expressions accept decimal and scientific-notation numbers, `z`, `i`, `pi`, `e`, parentheses, unary signs, `+`, `-`, `*`, `/`, `^` or `**`, and the one-argument functions `exp`, `sin`, `cos`, `log`, and `sqrt`. Multiplication must be explicit. Powers associate to the right, and exponentiation binds more tightly than a unary sign. Logarithms, square roots, and noninteger powers use the principal argument in `[-π, π]`; integer powers are single-valued.

Each input line is sampled at 257 points, with midpoint checks between them. Non-finite or very large values, detected poles, and crossings of principal branch cuts split paths. This is a bounded visual approximation: singularities or cut crossings between samples can be missed, and rapidly varying smooth maps can also be split. Points with magnitude above 1,000,000 are omitted. The radius must be positive and at most 1,000,000; count must be an integer from 2 through 40. Expressions are limited to 256 characters and 64 levels of nesting. Invalid expressions and parameters throw errors. No JavaScript evaluation or external dependencies are used.

## Domain colors and sheets

`domain(expression, radius = 2, n = 40)` returns `{ faces, colors }`: triangles in the input plane as `[x, y, 0]` points and one `#rrggbb` color per face. Hue represents the argument of the value at the triangle's center, and lightness increases with its modulus.

`sheets(expression, radius = 2, n = 40, component = 'imaginary')` returns triangles `[x, y, height]`, using the imaginary part of the principal value for height. Pass `'real'` as the fourth argument to use the real part. For the exact expression `sqrt(z)`, it returns both the principal sheet and its negative; other expressions return their principal sheet only.

Both functions subdivide each axis into `n` cells (2–100), omit triangles with invalid or overly large sampled values, and split detected principal branch cuts. They sample vertices and triangle centers, so singularities and cuts between samples can be missed. At most 20,000 triangles are returned for domain coloring and 40,000 for the two square-root sheets.
