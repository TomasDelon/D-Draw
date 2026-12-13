# Cubic divided difference

## Brief

Create one interactive illustration of a divided difference for f(x)=x³/4−x with two independently draggable abscissas in [-2,2], initial -1 and 1.5. Show the secant slope including its tangent limit at coincidence.

## Choice and interaction

I chose the compiled curve specification. The distributed curve guide supports this polynomial exactly, including the continuous extension of the secant. No extra script, custom profile or separate tangent line is needed. The guide, public examples and CLI were sufficient to author this figure.

The illustration ID is `cubic-divided-difference`. Drag A or B along the cubic, or focus a handle and use the arrow keys. Point A has abscissa a and point B has abscissa b. Both snap to −2, −1, 0, 1, 1.5 and 2. Drag B onto A at −1 to see the limit. Move it past A to see that the same formula works in either order. Four decimal places preserve both initial slope values.

For a ≠ b, the secant slope is (f(b) − f(a))/(b − a) = (a² + ab + b²)/4 − 1. At b = a this last expression gives the tangent slope f′(a) = 3a²/4 − 1. The ordinary quotient is undefined there. The green line uses this limit and the readout labeled “Limit f′(a)” matches the secant readout at coincidence. Initially the secant slope is −0.5625 and the tangent slope at A is −0.2500.

## Attempts and checks

I ran the CLI commands `capabilities`, `context` and `check-profile examples/profile-technical.json`. The technical profile was a validation example only. The default profile was used for generation. One specification and one generation attempt produced a ready compiled SVG with exit status 0.

From the SDK root, with the output directory in place, I ran the following commands.

```sh
node generate-cli.cjs generate benchmarks/qualification/cubic/spec.json output/qualification/cubic/cubic.svg
node output/qualification/cubic/check.cjs
```

The second command uses the scratch verification script and the existing Node Playwright installation. Python Playwright was unavailable. The first check used the browser's single-precision SVG coordinate properties with a tolerance of 1e−10. A residual of about 3e−6 in drawing units led me to read the full coordinate attributes instead. The unchanged illustration then passed.

- In offline Chromium I checked the actual line slope, incidence at both points, coordinates, derivatives and displayed values for 12 parameter pairs. These included the initial pair and its reversal, both endpoint orders, equal points at both endpoints, −1, 1.5, 0 and a stationary point, and gaps of ±1e−12 near 1.5.
- Pointer tests covered B onto A, undo, A to zero and both outer clamps. ArrowRight independently changed each coordinate. Wheel zoom, fit and dark mode were exercised.
- I inspected 850 × 520 and 360 × 280 views in the initial and coincident states, plus the dark view. Both the initial illustration and a script-free export at a = b = 0 displayed with JavaScript disabled at 640 × 401.

## Observed limitations

The A and B labels overlap at coincidence. Initially the B label intersects the rising cubic. The published curve format offers no per-point label offset. The slope readout keeps its “Secant slope” label at equality. The adjoining limit readout and the accessible description clarify its meaning. All readouts fit the narrow view, though the text is small.

The public snapshot exposes point positions and derivatives, so checking the actual secant required reading the line and the visible slope text. The CLI summary did not expose a profile coverage breakdown. These checks cover a standalone SVG in Chromium only.
