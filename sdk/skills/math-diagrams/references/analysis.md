# Functions and experiments

Use a direct expression. The horizontal interval defaults to [−4,4]. One unit has the same length along both axes. Widen the interval if the curve falls outside the viewport.

```text
fn(sin(x)).tangent(0).taylor(3)
fn(x^3-2*x,-5,5).tangent(.6).color(teal)
fn((x^2-1)/(x-1),-5,5)
fn(1/(x-.0123))
fn(sqrt(x))
```

Add `.symbols()` to label the tangent and polynomial. A tangent sets the expansion center. Otherwise Taylor starts at zero. Drag horizontally to move the center. Taylor orders 1 through 5 use local interpolation with a second step size as a numerical check. A derivative can be unavailable at a boundary, a corner or a discontinuity. Check `sample` for warnings, coefficients and detected holes. The exponent operator is `^` and multiplication requires `*`. For example, replace `2x` with `2*x`.

These are bounded numerical studies. Sampling can miss events between probes. Paths split at nonfinite values and detected zeros of divisors, including factored products and positive integer powers. Finite tests cannot classify every removable singularity. Check both sides when editing a denominator. For an autonomous animation, specify a moving construction. Use a static SVG for a stationary expression.

## Multiple views of one relationship

- [Local geometry](lab-local.md) covers a curve frame, gradient and directional section.
- [Level sets](lab-level.md) covers bounded regions, contours and cuts of an implicit surface.
- [Transformations](lab-map.md) covers a basis, oriented area, complex squaring and branch choices.
- [Physics](lab-physics.md) covers planar fields, a pendulum, refraction and Fourier synthesis.

For those families, omit annotations by default. Append `.symbols()` to retain short mathematical symbols where provided or `.details()` for instructional text. Numerical observations remain available through `sample`. Open the interactive file directly to drag geometry. Space starts or pauses playback, arrows step through time and Home resets. Animated SVG uses discrete native visibility changes with a six-second presentation time. Open continuations hold their final state. The portable size budget can reduce the frame rate. Check `data-fps` on the animation group.
