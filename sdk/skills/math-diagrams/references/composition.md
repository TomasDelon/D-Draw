# Composing scientific figures

Use ASCII powers such as `x^2`, explicit multiplication and earlier definitions. Write paint declarations first, followed by numeric parameters, then functions, then the drawing. Parameters substitute a number at compile time. Function arguments are parenthesized before the plot or surface parser evaluates them. Functions are nonrecursive and accept one or two single-letter variables.

```text
param(a,2);f(x)=a*x^2;fn(f(x)).tangent(1)
f(x,y)=(x^2-y^2)/2;tangentPlane(f(x,y),-2,2,-2,2,1,1,45)
f(x)=2*cos(x);g(x)=2*sin(x);frenet(f(t),g(t),t,0,2*pi,0)
```

## Directed edges and feasible controls

Use the slider itself as the vertex in every dependent object. The three following squares face outwards because the vertices are counterclockwise.

```text
A=(0,0);B=(3,0);L=(0,1).hide;H=(0,6).hide
C=slide(L,H,.6)
triangle(A,B,C)
square(A,B).fill
square(B,C).secondary.fill
square(C,A).tertiary.fill
```

For a 5-unit vertical leg, change .6 to .8. When a point can only move within a region, start it at a feasible position. The example below keeps P in the upper half of an annulus. Replace the first two restrictions with `distanceBand(P,O,2,5)` for the same bounds. The half-plane uses ax+by ≥ k. Centers are fixed. Restricted controls support direct manipulation. Scheduling their travel requires a separate feasible path.

```text
O=(0,0);P=drag(3,1,-6,6,-6,6)
outside(P,O,2);inside(P,O,5);halfplane(P,0,1,0)
circle(O,2);segment(O,P)
```

## Paint

Apply named styles to a palette role. Child styles inherit earlier assignments. A paint declaration overrides individual properties. Assign distinct roles to objects with different finishes. Fill applies to polygons, circles and ellipses. Opacity controls the interior. Use gradients to suggest depth, and use an explicit quantity scale for data. Do not encode measurements by decorative gradients.

```text
style(glass,fill=linear(blue,gold),opacity=.32,width=2,join=round)
style(warm,glass,fill=radial(gold,red),dash=4:2)
paint(primary,glass);paint(secondary,warm,width=3,cap=square)
A=(0,0);B=(3,0);C=drag(1,3)
triangle(A,B,C);circle(A,1).secondary;move(C,2,2)
```

Color values accept palette names and six-digit hex. Use stroke, fill, opacity, width, dash, cap or join. Round joins change painted corners while preserving vertices. Geometry, hit tests and label anchors stay in the original coordinates.

## Scheduled motion

Normalized intervals can overlap. Use linear or smooth easing and once() to hold the conclusion. Omit both during and once for traditional looping motion. A delay or gap between intervals holds the current position.

```text
A=(0,0);B=(4,0);P=slide(A,B,0);Q=on(A,2,0)
segment(A,P);vector(A,Q)
move(P,1);swing(Q,90)
during(P,0,.5,linear);during(Q,.25,.75,smooth);once();time(4)
```

Use `triangle(A,B,C).fill.rounded` or `polygon(A,B,C,D).rounded` for visibly trimmed corners. The outline uses six chords per quadratic bend and trims at most eight SVG units or one quarter of each adjacent edge. The vertex coordinates and handles stay exact. Use a round stroke join alone for a precise corner.

For a slope display write `tangent([0,0,.5],1);domain(-2,2);axes();read(x,slope)`. Keep the letter x in the readout when changing the initial coordinate. Curve studies already include axes. To hide a marker use `hide(B)` or `B.hide`. A final semicolon is optional.

Use `paint(primary,fill=scale(50,0,100,blue,gold),opacity=.6)` for a measured value on a fixed domain. It produces one solid color by interpolating the two sRGB endpoints channel by channel. Out-of-range values are rejected. The mapping is computed when compiling. Supply a legend separately when readers need the numeric scale. Linear and radial gradients vary across the shape for illustration.

Use `symbol(P,x_1^2/y^-3,above)` to stack a fraction with an index and signed powers. This small label grammar supports one index and one power per term. The expression parser evaluates `-2^2` as −4, `(-2)^2` as 4 and `2^-2` as 0.25.
