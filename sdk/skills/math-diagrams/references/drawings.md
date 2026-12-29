# Author a scientific drawing

Use Node 20+ in the SDK directory. Keep the generated SVG and matching JSON. The CLI writes new files exclusively. For example, take a known altitude, check the foot at the far end of the motion, then annotate the midpoint of the base.

```sh
node generate-cli.cjs studies altitude > triangle.dd
node generate-cli.cjs sample triangle.dd .5
node generate-cli.cjs draw triangle.dd a.svg
node generate-cli.cjs edit a.svg b.svg append 'M=mid(A,B).below.tertiary;labels(M)'
node generate-cli.cjs edit b.svg c.svg mode animated
node generate-cli.cjs edit c.svg d.svg theme dark
node generate-cli.cjs revision-share d.json d.svg editable.svg
node generate-cli.cjs source editable.svg
node generate-cli.cjs edit editable.svg e.svg replace '1.8,1.4' '1.6,1.4'
```

The example below adds a duration to a different source. Use `replace` only when the old text occurs exactly once. Preserve the original on a conflict. An editable export reveals its source, including comments and settings. Integrity verification checks reproducibility, not identity.

```sh
node generate-cli.cjs draw 'O=(0,0);P=on(O,2,0);vector(O,P);spin(P)' orbit.svg animated
node generate-cli.cjs edit orbit.svg slow.svg append 'time(8)'
node generate-cli.cjs frame examples/studies/flight.dd .25 peak.svg
node generate-cli.cjs gif examples/studies/pendulum.dd pendulum.gif 640 20
```

## Language

Use one drawing family per file. Write commands on separate lines or separate them with semicolons. Use ordinary decimals, case-sensitive names and earlier references. A hash starts a comment in a 2D study. Limits are 8192 UTF-16 code units, 128 commands, eight simultaneous tracks and four traces. Underlying SDK constraints still apply. Use `expand` to inspect generated data when debugging. It includes track descriptions, so it differs from a standalone SDK input.

| Intention | Forms |
| --- | --- |
| Fixed or draggable | `A=(0,0)`, `P=drag(1,2)`, `P=drag(1,2,-3,3,0,4)`. The short box extends 1.5 units in each direction. |
| Segment slider | `P=slide(A,B)`, `P=slide(A,B,.25)`, `P=slide(A,B,.4,.2,.8)`. Endpoints can move. Use `move(P,.7)` to target a fraction of the current segment. Fractions run from A (0) to B (1). |
| Circle or annulus | `P=on(A,2,30)`, `P=ring(A,2,30,1,3)`. Fixed center, initial radius, degrees and optional lower and upper radii. |
| Inline points | `segment(A,mid(B,C))`, `P=mid(foot(C,A,B),C)`, `vector(A,rotate(B,60,A))`. Bare point expressions have no marker, label or handle. Use up to eight levels and 48 total points including helpers. Name controls and their inputs separately. |
| Triangle guides | `median(C,A,B)` joins C to the midpoint of AB. `altitude(C,A,B).dash` projects C onto the infinite line AB and marks the right angle when large enough. Use `M=median(C,A,B)` or `H=altitude(C,A,B)` to mark the endpoint and reuse it. Add `names()` for automatic label placement. In `H=altitude(C,A,B).below.dash`, the label side applies to H and the dash applies to the segment. An exterior foot does not extend the drawn side automatically. Use `line(A,B)` to show the full support. |
| Derived points | `M=mid(A,B)`, `T=mix(A,B,.25)`, `H=foot(P,A,B)`, `G=centroid(A,B,C)`, `S=sum(A,B)`, `D=diff(A,B)`. Sum and difference use position vectors. |
| Intersections | `P=meet(A,B,C,D)` intersects two infinite lines. `P=intersectLine(A,B,O,3,-1)` intersects an infinite line and a circle. `P=intersect(O,3,Q,2,1)` intersects two circles. |
| Transformations | `Q=reflect(P,A,B)`, `Q=inverse(P,O,2)`, `Q=rotate(P,60,O)`, `Q=scale(P,2,O)`, `Q=shift(P,1,2)`, `Q=map(P,1,.5,0,1,0,0)`. The matrix is row-major with optional translation. `rotate` and `scale` accept a fixed or moving center and default to the origin. |
| Square on a side | `square(A,B).fill` builds to the right of directed AB. Reverse A and B for the other side. For a counterclockwise triangle use `square(A,B);square(B,C);square(C,A)` for exterior squares. |
| Closest point on a segment | `Q=nearest(P,A,B)` clamps to the finite segment. Use `foot(P,A,B)` for the whole line. |
| Regular polygons and stars | `regular(O,P,7)` starts at P about center O. `regular(O,P,7,2)` advances two vertices per edge. Use 3–12 vertices and a positive integer step below half the order. All cycles are drawn. `Q=vertex(O,P,7,2)` names the second counterclockwise step from P (index 0). Both O and P may move. |
| Label clearance | Use `names().range` to sample each independent control over its domain when choosing stable label sides. Explicit sides win. Sampling considers one control at a time and cannot guarantee clearance for all combinations. |
| Geometry | `segment(A,B)`, `line(A,B)`, `vector(A,B)`, `circle(O,2)`, `polygon(A,B,C).fill`, `right(A,H,C)`. Place the right-angle marker at H only if the underlying geometry warrants it. |
| Style and viewport | `.primary`, `.secondary`, `.tertiary`, `.quaternary`, `.ink`, `.muted`, `.grid`, `.warning`. Shapes accept `.dash`. Circles and polygons accept `.fill`. Points accept `.hide` and label sides `.above`, `.below`, `.left`, `.right`. Use `labels(A,B)`, `axes()`, `view(-4,4,-3,3)`. Check moving derived points at the extremes. |
| Optional readouts | `x(P)`, `y(P)`, `distance(A,B)`, `angle(A,B,C)`, `area(A,B,C)`, `dot(A,B,C,D)`. For dot, use endpoints of two arrows. |
| Calculus | Start with `tangent(sin,0)`, `normal([0,0,.5],1)` or `secant(cos,-1,1)`. Use sin, cos or coefficients starting with the constant term. Add `domain(-2,2)`, `equation()`, `read(x,slope)` or `move(P,1)`. A secant also has Q. Inputs to the trig functions are radians. |
| Projection | `project(3,4,1,0)` gives vector and line direction. Optionally add `move(direction,45)` in degrees or `read(length,projection)`. |
| Space | Use a single [section expression](sections.md), such as `cut(cone(2),-.5).radius`. |

`Q=rotate(P,90,C)` rotates P counterclockwise by 90 degrees about the current position of C. If C is draggable or derived from a movable point, Q follows changes to both P and C during dragging and playback. Use Q as an endpoint in forms such as `line(C,Q)`.

### Moving intersections and projections

`L=intersectLine(A,B,O,3,-1)` selects the earlier intersection along the direction from A to B. `R=intersectLine(A,B,O,3,1)` selects the later one. For a line moving horizontally with A to the left of B, those are the left and right branches. Circle–circle intersection `intersect(O,3,Q,2,1)` selects the branch to the left of the directed line O to Q. Use `-1` for the other branch. Both branches reach the same point at tangency.

Moving intersections disappear on disjoint or degenerate inputs. A moving line intersection also disappears when it leaves `view()`. Its label reports a collapsed line, parallel lines, coincident lines, or an intersection outside the view. Samples return `null` for absent intersection points and an `intersections` map with their statuses. Shapes that reference an absent point disappear until it returns. Use a segment between two circle intersections to draw a common chord. Conditional intersections can define shapes, while point operations, numerical readouts and traces require points throughout the domain. Script-free playback interpolates at 288 intervals per loop for these studies, with visibility changing at the sampled times.

`F=foot(P,A,B)` projects onto the infinite line through A and B. The endpoints can move over separated domains or translate together, for example `B=shift(A,1,1)`. If the construction cannot establish that the endpoints stay distinct, it reports that the projection line may collapse.

Try `studies cycle-plane-line-circle` for a bounded slider, `studies cycle-plane-line-meet` for a rotating line, or `studies cycle-plane-common-chord` for a loop.

## Motion and delivery

- Use `move(P,2,1)` for a box point, `spin(P)` or `swing(P,60)` for a circle point. The swing angle is relative to the starting angle. Keep the complete trajectory inside the domain.
- `ellipse(P,2,1)` starts at the right extreme. `wave(P,2,1,2,3)` uses two amplitudes and integer frequencies 1 through 8. `flight(P,3,0,2)` adds a parabolic arc two units above the straight path at its midpoint and retraces it. These are geometric illustrations.
- `trace(P)` draws a planned path, including for dependent points. Add `lock()` after the motion commands when manual dragging must follow the animation. All tracks then share a phase. Untracked inputs stay fixed. For example, `P=drag(3,0,-3,3,-1,1);ellipse(P,3,1);trace(P);lock()` keeps P on its ellipse. Use this for constrained constructions and coupled curve points. Without `lock()`, dragging obeys the input's geometric domain independently of playback. A trace alone never constrains motion.
- `time(4)` sets loop duration from 0.5 to 30 seconds. Default is six seconds.
- Static SVG accepts fixed constructions. Interactive constructions require a free point. Open interactive SVG as its own document to use scripts. An image tag shows its poster. Animated SVG loops without JavaScript in compatible viewers. It requires visible motion and constant labels. Omit numeric readouts. Interpolation approximates trajectories between samples.
- `sample` returns calculated observations at phase 0 through 1. `frame` saves a plain static SVG at that phase. `gif` requires local FFmpeg with librsvg, an even width and 2 through 600 frames. The CLI composites GIFs onto white to preserve translucent shading. Append `transparent` after width and fps for the original binary transparency, which can discard faint fills. Keep the original .dd file alongside these derivatives.
- Use a fourth argument after the output mode for a settings JSON file, e.g. `node generate-cli.cjs draw triangle.dd print.svg static examples/settings-technical.json`. Use full JSON for advanced constraints, grouped or linked views and host integration. Existing graph and automaton tools remain separate.

## Shortcuts for larger figures

- Search by topic with `node generate-cli.cjs studies --find "perpendicular"`. Fetch a single key with `studies midline`. The search matches every word in the title, key, group or description.
- Use `path(A,B,C).dash` for two connected segments. Use `vectors(A,B,C)` for arrows from A to B and B to C. Both accept up to 32 ordered points. Repeat the first point to close a chain.
- `Q=translate(P,A,B)` adds the directed displacement from A to B to P. The displacement can move. `product(O,P,Q)` displays the product of distances OP and OQ in a still or interactive construction.
- `names(A,B,C)` chooses a stable label side for each point using the planned motion and circle outlines. Omit arguments for all visible points. Line–circle labels follow the chord and ease around the circumference. Explicit sides take priority. `labels` keeps the original fixed defaults.
- `fit()` includes conservative bounds for visible derived points and circles over the allowed controls. It can leave extra space for correlated motions. Use `view(...)` instead for a deliberate crop. Check long labels, lines crossing labels, arbitrary drags and values near the coordinate limits of ±100.

## Geometric language 2.0

- `bisector(A,B)` draws the perpendicular bisector of the segment between two named points, including moving points. It accepts line styles such as `.dash` and `.secondary`. The endpoints must be distinct; if they coincide during motion, the bisector is undefined.
- Keep movement independent from animation. `P=slide(A,B,.4,.2,.8)` starts 40% of the way from A to B and clamps dragging to the interval from 20% to 80%. Bounds must increase within `[0,1]`, and the start may equal either bound. The optional target `move(P,x,y)` uses Cartesian coordinates and must lie in the same interval. Without bounds, the whole segment is available. `P=arc(O,3,0,180)` starts at zero degrees and permits only the upper semicircle. The end angle must exceed the start by at most 360 degrees. Optionally add `swing(P,180)`. A constrained point needs no lock. Use `lock()` to synchronize tracks, such as `spin(A);spin(B,2)` for a 1 to 2 frequency ratio. Signed turns are integers from −8 to 8 except zero.
- Use `X=meet(A,B,C,D)` for two infinite lines through fixed points, `O=circum(A,B,C)` for a circumcenter, `circle(O,A)` for a circle through a fixed point and `X=intersect(A,3,B,3,1)` for two circles with fixed centers and radii. Use −1 for the other side. Coincident circles and parallel lines are rejected. `H=ortho(A,B,C)` is a live orthocenter. Fix A and B. The domain of C must stay strictly on one side of the base.
- `triangle(A,B,C)` is a polygon. `bezier(A,B,C)` samples a quadratic with three fixed controls. `plot(sin,0,12.56637)`, `plot(cos,-3,3)` and `plot(decay,0,4)` plot sine, cosine and exp(−x) using 256 intervals. Add `axes()` if wanted. Use a static format for fixed geometry.
- Give a shape a name for later edits, e.g. `edge=segment(A,B)`. Append `style(edge,secondary)`, `hide(edge)`, `show(edge)` or `label(A,Peak)`. Use a short identifier for label text. Point visibility is independent of geometry. Editing an earlier definition recalculates the entire graph.
- For spatial work see [space](space.md). The editor and CLI share the same bounded grammar.


## Compare related figures

Use `panels()` followed by two to four independent drawings. Start each drawing on a fresh line. Separate them with a line containing only `---`. The output is a static SVG with an independent namespace for each panel and a shared palette. Each drawing uses its own coordinates and control values. To change one panel, use a unique replacement. For repeated values change the relevant source lines together. Inspect the panel observations with `sample`.

For compact directed or undirected graphs and state machines use [graphs](graph.md). For explicit measurements and units use [data](data.md). Keep a copy of the source and verify the numerical observations after an edit.

### Mathematical symbols

Use `symbol(object,expression)` for a typeset annotation on a point or a named
line, segment, vector or circle. A point constrained by `arc(...)` carries
its symbol as it moves along the arc. On a circle the anchor is its top rim,
and on a straight object it is the midpoint of the visible stroke.

```text
A=(-3,0)
B=(3,0)
P=slide(A,B,.25).above
L=segment(A,B)
symbol(P,x_1)
symbol(L,1/2,below)
x(P)
```

Use letters and digits, an underscore for a subscript, and a slash for a
stacked fraction, as in `a_1/b_2`. An optional third argument
(`above`, `below`, `left` or `right`) overrides the point's side modifier.
A symbol on a point takes precedence over its plain `label` or `names`
annotation. A numerical readout such as `x(P)` updates independently.

For `space()` anchors, see [Spatial constructions](space.md).

## Repeated samples

For batch work use `const frame = sdk.compileSampler(source, {theme:'dark'})` once. Call `frame(phase)` for SVG and observations at any phase from 0 to 1. Compile a new sampler when the source or profile changes.

## Moving Euclidean constructions

- Use `O=circum(A,B,C)` and `circle(O,A)` for a moving circumcircle. An undefined or offscreen moving center disappears. Provide an explicit view for extreme triangles. Fixed collinear inputs are rejected.
- Use `I=incenter(A,B,C)` and `circle(I,foot(I,A,B))` for an incircle. At collinearity the weighted center is a limiting position and the radius may vanish.
- `H=altitude(C,A,B).extend` adds a dashed extension between the nearest endpoint and an exterior foot. `angleBisector(A,B,C)` and `externalBisector(A,B,C)` use A as the vertex and require a nondegenerate angle.
- `T=contact(P,O,2,1)` is a point of tangency from P to the circle with center O and radius 2. Use -1 for the other branch. Both contacts coincide on the circle and disappear inside it. Draw `segment(P,T)` separately.
- `P=ray(A,B,1.5,3)` starts at 1.5 times AB, bounded from zero to three times AB. For playback, move P by a fraction of that full bounded interval.
- `names().joint` adds 32 simultaneous control samples to independent domain probes. It accounts for line direction and arrow tips. Explicit label sides still win. This is a bounded search and can miss collisions.

## Mixing constructions and plots

Keep `plot(sin,-1,1)` in a planar drawing. For named functions that share objects with a solid, declare the compiler family explicitly, as in `model();S=sphere(2);F=plot(x^2,-1,1);show(S,F)`. A potentially ambiguous assigned plot raises `DD_FAMILY_CONFLICT` so it cannot silently reinterpret an existing construction. Older recorded SVGs still use their historical parser for recovery. Add the explicit header when editing them.

Use separate coordinate systems for independent pictures. Each panel selects its own grammar. Export the following as static SVG.

```text
panels()
S=sphere(2);show(S)
---
F=plot(x^2,-1,1);show(F)
```

### Test the promised edit

If the question compares an interior and exterior altitude, give the apex room to cross both endpoints. For a base from (−3,−1) to (3,−1), use `C=drag(-1,2,-5,5,.25,3)` and `H=altitude(C,A,B).dash.extend`. Check the two endpoint coincidences as well as positions inside and beyond the base. A narrow drag range can make a correct projection useless for this question.

For exterior squares on a counterclockwise triangle, use `square(A,B)`, `square(B,C)` and `square(C,A)`. Preserve the directed order and change the leg lengths to verify the corners follow. Hardcoded corner coordinates can pass a single screenshot and fail the first edit.

## Portable labels on an existing interactive figure

```text
liveMath()
A=drag(0,0)
B=(2,1)
segment(A,B)
names(A,B)
```

Prefix an interactive drawing with `liveMath()` once to typeset ordinary
point names and short mathematical labels with embedded MathJax paths.
The live player follows the original text anchors. The compiler builds a
bounded dictionary from the opening labels and numeric characters. Unrecognized
strings retain native text. Still and script-free viewers retain the base
drawing's typography. For explicit formulas use `tex` in scenes or
`mathjax()` in graphs. The directive is independent of the gallery.
