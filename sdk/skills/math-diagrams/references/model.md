# Named mathematical objects

## Start from a related drawing

In the development CLI, run `ddraw find rolling` or `ddraw find fuego`. Search returns up to three lines with an ID, mode, title and available scalar controls. It matches words in IDs, titles, groups and operation names, with some English and Spanish equivalents. Check that the underlying construction fits the problem.

```sh
ddraw start rolling wheel.dd u=.85
ddraw start wheel.dd wheel.svg u=1.2
ddraw start scene-fire wind.svg wind=-35
ddraw start scene-caustic mirror.svg x=270 y=300 --mode static
ddraw source mirror.svg
```

The catalog is only used to locate the initial editable source. A saved file contains ordinary D Draw statements. Subsequent compilation needs no gallery, search service or network. A .dd output is checked before writing. An SVG output includes a JSON revision alongside it. Each output must have a fresh filename.

Use name=number to change initial values on unique scalar declarations of drag, parameter, steps or choice with three arguments. Keep domain and styling intact. Edit the .dd for other changes, including free 2D coordinates or nested expressions. A source file defaults to interactive mode. An example ID inherits its catalog mode. Use --mode static, interactive or animated to override it. The start command uses the dark gallery theme.

## Make a draggable point in a new drawing

```text
f(x)=x^3-x
P=at(f,drag(.7))
show(f,tangent(f,P),P.focus)
labels(P)
```

The inline control uses the preceding plot's domain. A function written as f(x) has the default interval from −2 to 2. For a different interval use an explicit plot, for example `F=plot(cos(x),-pi,pi);P=at(F,drag(.4));show(F,P.focus);labels(P)`.

For a scalar argument of another point construction, give the bounds explicitly, as in `O=dot(0,0);P=polarAt(O,3,drag(1,0,pi));show(circle(O,3),segment(O,P),P.focus);labels(P)`. The named point must be visible. One inline drag creates a single control and handle. For coupled expressions that use the same scalar elsewhere or multiple controls, use named drivers and explicit handles.

## Explicit models

Start with `model()`. Name each object before use and finish with `show(A,B)`. Only the selected geometry is drawn. Use semicolons or new lines. A leading function declaration or parameter is expanded before evaluating the model.

```text
f(x,y)=sin(x*y)
model()
G=graph(f(x,y),-2,2)
P=point(G,1,.6)
T=tangentPlane(G,P)
N=gradient(G,P)
show(G,T,N,P)
```

The graph domain is a square. The point determines the plane and a horizontal gradient vector. Use an interior point. Derivatives use finite differences. `refine(G,.01)` splits cells where edge or center samples differ from linear interpolation. Inspect unresolved for cells remaining after three subdivisions. Fine features can be missed. Use `curvature(G,mean)` or `curvature(G,gaussian)` for a signed color scale. Blue is negative and orange positive, normalized to the largest absolute sample.

## Solids

```text
model()
box(-2,2,-2,2,-2,2,16)
A=sphere(1.5)
B=solid(x^2+y^2-1.5*x)
C=intersect(A,B)
show(A,C)
```

A field is negative inside. Use `sphere(radius,x,y,z)` for an offset center. `overlap(A,B)`, `union(A,B)` and `difference(A,B)` return fields. `intersect(A,B)` returns a sampled curve. Use `slice(A,z,.5)` for an axis-aligned cut. Use `clip(A,1,1,0,.4)` for the mesh on the side x+y ≤ .4. Clipping is open and adds no cap. The optional initial box defines the sampling volume and cells per axis, default ±2 and 12, range 4 to 32. Empty samples do not certify an empty set. Surface depth and transparent overlaps are approximate. Lines are drawn over faces. See [sampling limits](isosurface.md).

## Curves and motion

`C=curve(cos(t),sin(t),t/5,0,4*pi)` gives a path. Apply `S=sweep(C,.13,12)`, `S=extrude(C,0,0,1)` or `S=revolve(C,x)`. `project4(x,y,z,w,start,end,distance)` uses functions of t with w below the projection distance. `geodesic(S,1,0,0,0,1,0)` follows mesh edges between nearest vertices.

`C=solve(y,-x,0,1,0,0,0,2*pi,256)` gives the derivatives of x,y,z, initial coordinates, time interval and step count. See [ODE](ode.md). Use `heat(exp(-5*(x^2+y^2)),.1,.2,1,21)` or `wave(sin(pi*x)*sin(pi*y),1,.1,1,21)` for a fixed-time [PDE](pde.md) surface.

## Transformations

```text
model()
M=matrix(1,0,0,-1)
G=grid(4)
H=transform(M,G)
T=sequence(G,H)
show(T)
```

Enter four or nine row-major entries. `inverse(M)`, `transpose(M)`, `U(M)`, `S(M)`, `V(M)` return matrices. Apply them to geometry before showing them. A sequence interpolates corresponding path vertices through up to eight keys and back. The static view shows the last key. Animated SVG otherwise reveals path lengths over six seconds. This is a geometric trace, independent of physical integration time. Surface-only drawings support static export and interactive orbit. Use animated SVG for playback.

`map((z-1)/(z+1),2,11)` maps a complex grid. `domain(z^2,2,24)` colors input cells by argument and modulus. `sheets(sqrt(z),2,18)` lifts both branches. See [complex functions](complex-grid.md). For planar geometry declare `P=sites(-1,0,0,1,1,0,0,-1)`, then `V=voronoi(P)`, `D=delaunay(P)` or `H=hull(P)`.

See examples/verification/models.json for complete sources. Inspect sampleDrawing(...).observations.objects for numerical results. Use [math notes](math-note.md) only for requested annotations.

In interactive SVG, include the point in `show(G,T,N,P)` to drag it along the graph. The tangent plane and gradient follow it. The local inverse refuses jumps at projection folds and unresolved derivatives. Rotate the view to approach a fold from another angle. Home restores the initial camera and point. Flat models pan and zoom.

## Composing a drawing

Use the smallest source that expresses the relationships. Use `^` for powers and `*` for products. A model has up to 32 named objects. Reserve lowercase letters for scalar parameters. Objects are uppercase identifiers.

```text
model()
a=parameter(1,-1.5,1.5)
F=plot(x^2,-2,2)
P=at(F,a)
T=tangent(F,P)
D=derivative(F)
Q=dot(a,2*a)
handle(P)
show(F,T,P)
panel(D,Q)
```

The handle selects the nearest of 49 sampled positions on its projected path. Keep the path unambiguous in the initial view. All panels share the selected state. Use arrow keys to advance one step. Home restores the construction. Use the wheel or pinch to zoom from 1× to 4× by default. Double-click empty space or press 0 to fit. Rotate a spatial panel on its background. Alt-drag pans the drawing.

A driver can be a `parameter(initial,min,max[,seconds])` or `time(min,max,seconds)`. Declare one immediately after model(). Choose a name distinct from all local variables and operations. Use a single shared driver to move several objects. Add one or two panel() statements after show(). A view may also accept a direct expression such as `panel(dot(a,2*a))`. Name objects for local edits.

For a plot use `at(F,x)`, `tangent(F,P)`, `perpendicular(F,P)`, `roots(F)`, `extrema(F)`, `derivative(F)` or `integral(F,0)`. The last draws the signed integral from zero to the moving upper bound. See [algebra](algebra.md) for the symbolic subset. Searches for roots and extrema are numerical. For a graph use `normal(G,P)` and `C=intersect(G,T)` for contact with its tangent plane. The contact calculation samples sign changes, with the point of tangency included separately. Other isolated contacts can be missed.

For nonlinear geometry use `W=warp(G,x^2-y^2,2*x*y)` on a planar grid, or supply three coordinate expressions for a spatial surface. A two-vertex line is subdivided before mapping. Use `M=sequence(G,W)` to animate a grid through the warp. The map is evaluated at vertices. Split singular domains first.

## Style and time

```text
model()
a=time(0,6*pi,8)
P=dot(a*cos(a),a*sin(a))
material(Accent,gold,2,.25,solid)
use(P,Accent)
trace(P)
ease(smooth)
show(P)
```

Material arguments are name, color, width, opacity and fill. Colors include blue, gold, teal, purple, red and ink. Choose solid, wire, hatch, linear, radial, dash or hidden. The hidden material compares mesh edges with the selected hidden triangles in camera depth. Use it for static, interactive or animated meshes. It does not hide unrelated overlay paths. Use `label(P,A)` only when requested. A label keeps its chosen offset to avoid jumping during motion. Check extreme views for collisions.

Animated driver drawings travel forward and back in the declared duration. Use `ease(smooth)` for smoothstep driver motion, `trace(P)` for a moving point, `reveal(L,0,.4)` for path progress and `fade(L,.7,1)` for opacity. Stage intervals are fractions of the forward trip. `orbitCamera(-50,100,24)` interpolates azimuth in degrees at a fixed elevation. Animated SVG interpolates projected geometry between sampled frames. Changing captions, changing path structure and hidden meshes switch the scene to discrete playback with 49 forward samples reused in reverse. This keeps readouts and geometry synchronized without JavaScript. For higher frame rates use GIF or MP4. Sampled views have a 350,000 vertex budget. Material and panel views use the stage renderer. For unconstrained two-coordinate graph picking, use a plain single-view graph without stage directives.

## Domains and local edits

- [Dimensions and geometric marks](model-annotations.md)
- [Functions, limits, bifurcation and probability](model-analysis.md)
- [Iteration, numerical methods, random walks, Fourier and fractals](process.md)
- [Convolution, Haar and complex contours](model-signals.md)
- [Curved spaces, symmetry and lattices](spaces.md)
- [Surfaces, cuts and principal curvatures](model-surface.md)
- [Fields, vectors and orbital paths](fields.md)
- [Parallel transport, potentials, wavefunctions and collisions](model-transport.md)
- [Visual warnings](model-audit.md)

Inspect a target with `inspectDrawing(source,{target:'T'})`. Use `editDrawing(source,{op:'set-argument',target:'a',index:0,value:-.5})`. Argument and panel indices begin at zero. Use `show` or `hide` with a target and optional panel index to change visibility. Include the inspected sourceHash to reject stale edits. Revise saved artifacts with reviseDrawing and preserve the parent manifest for undo.

Run `node generate-cli.cjs audit-model figure.svg` for heuristic warnings. Use `node generate-cli.cjs mp4 source.dd movie.mp4 640 24` or `node generate-cli.cjs gif source.dd movie.gif 640 24` for local FFmpeg output with librsvg. MP4 also requires libx264.

### Rendering detail

A point-only scene with a trace uses 288 intervals per direction. With a fixed camera, playback reveals one path by projected distance so the moving point follows its stroke. Other driver scenes use 48 intervals. Directly displayed `curve(...)` objects refine curved spans by up to four midpoint subdivisions. This leaves the original samples used by downstream constructions intact. Midpoint sampling can miss rapid oscillations.

In staged spatial views, overlapping solid-color translucent meshes are ordered by average camera depth per face. Opposite windings are painted separately to avoid cancelling the fill. Faces that intersect within one cell may still be ordered incorrectly. Gradient and hatch paints keep their original surface bounds and do not participate in this sort.

## Short spatial declarations

Use the following source directly. The front end expands it to model statements. The original source stays editable in the SVG.

```text
S=sphere(2)
P=plane(z=h)
h=drag(-2,2)
C=intersect(S,P)
show(S.glass,P.faint,C.highlight)
```

The driver can appear after use. A two-argument drag starts at the midpoint. For a different start use `h=drag(.5,-2,2)`. Drag the center of the plane. For other moving objects, choose one point with `handle(P)`. Use a parameter name distinct from local expression variables. Use `plane(nx,ny,nz,k[,halfWidth])` for nx*x+ny*y+nz*z=k, with a default drawing half-width of 2.3. The intersection uses the infinite plane. A tangent slice is one point. A missed slice is empty.

```text
f(x,y)=sin(x)*cos(y)
S=graph(f)
P=on(S,1,1)
show(S,P,tangentPlane(S,P),normal(S,P))
```

The default graph domain is [-2,2] on both axes. Set it with `graph(f,-3,3)`. For free dragging of both graph coordinates, keep this single view without material or driver directives. Named arguments can be reused by other operations. Inline show expressions are anonymous.

A compact sphere lowers to `globe(radius[,x,y,z])`, with a parametric shell and an implicit field. Explicit models can also use globe directly. `cylinder(r,zMin,zMax[,x,y])` draws a finite upright lateral wall without caps. Intersect the globe with the wall in either order. The traces sample the analytical branches, with domain boundaries at the height limits. The legacy explicit model sphere still uses a sampled field for Boolean solids.

Use `.glass` for a surface with depth-separated edges, `.faint` for a transparent secondary object, `.highlight` for a curve whose rear portions should be dashed behind glass, `.wire` for a mesh or `.shaded` for directional face shading. Choose one material per object. For ordinary shaded facets, give `light(-1,-2,3)` in the opening camera frame. The direction then stays fixed in the scene during orbit. Explicit split-mesh partitions use world coordinates. Shading uses two-sided facets. It sorts by mean depth, so intersecting facets can disagree at individual pixels. Hidden strokes use sampled triangles. Only explicitly highlighted lines participate in this visibility check. Label and vector overlays are drawn separately.

Use `patch(x,y,z,u0,u1,v0,v1,nu,nv)` to specify separate subdivision counts. Each count is 1–192 with at most 8000 faces. `frame(M,u,v,length)` computes a finite-difference orthonormal frame on a regular patch. Use `uvPoint(M,u,v)` as the handle. See examples/verification/frontier.json for ten complete editable inputs.

## Spatial constructions

Use named points in 3D. A line or plane has a finite drawing extent and infinite mathematical support. Change the extent to frame the construction. Use a segment for a finite connection.

```text
h=drag(1.7,-2,2)
A=dot(-.8,.85,h)
P=plane(1,0,2,0)
H=project(A,P)
B=reflect(A,P)
show(P.faint,segment(A,B),A,H,B)
handle(A)
```

- `line(A,B[,halfLength])` centers the drawn line between distinct points. Its direction is A to B.
- `plane(A,B,C[,halfWidth])` centers a square at the centroid of three noncollinear points. Reverse B and C to reverse the normal.
- `project(Q,L)` and `reflect(Q,L)` work with either a plane or a line. Reflection about a line is a half-turn.
- `tangentPlane(S,Q)` requires Q on sphere S. The plane normal points outward. Graph tangents keep their existing syntax.

```text
h=drag(.2,-2.2,2.2)
S=cylinder(1.4,-1.5,1.5)
P=plane(1,0,1,h)
C=intersect(S,P)
show(S.glass,P.faint,C.highlight)
```

Use `intersect(A,B)` in either order. The following results are available under the named object's `type` in sample observations.

| Operands | Results |
| --- | --- |
| Line and plane | point, line, empty |
| Line and sphere | ordered pair along the line, point, empty |
| Plane and plane | line, coincident, empty |
| Sphere and sphere | circle, point, coincident, empty |
| Finite vertical cylinder and plane | circle, ellipse, arcs, generators, point, empty |

The cylinder is its lateral wall, including the two rims. Caps add no segments. Coincident surfaces have no unique intersection curve. They produce no extra stroke. Downstream operations requiring a single point cannot accept a pair or an empty result. Near parallelism, tangency and large coordinate offsets are sensitive to floating-point rounding. Curves use analytic parameterizations sampled into SVG paths. The view and dashed visibility of meshes remain approximate.

The ten standalone examples are in `examples/verification/spatial-tools.json`. Use a style suffix such as `.glass` on a sphere for the analytic spatial model. The older bare field form `model();A=sphere(1);B=sphere(1,1,0,0);C=intersect(A,B);show(C)` retains sampled implicit surfaces.

## Visual roles and dimensions

Use `.ink` for the structural line, `.construction` for the curve or working geometry, `.context` for a fine dashed guide and `.focus` for the result. Assign only the roles the reader needs. Custom swatches called ink or context retain their definitions. The editable sources in `examples/verification/visual-roles.json` apply the same hierarchy to seven constructions.

For a 2D parametric curve use `curve(x(t),y(t),start,end)`, for example `model();C=curve(cos(t),sin(t),0,2*pi);show(C.ink)`. Adding a third coordinate chooses spatial projection even when that coordinate is zero. A planar curve can still drive a spatial sweep.

Use `show(S.shaded)` to read exterior shape. When the section is the subject, keep the same sphere and cut definitions and switch to `show(S.glass,P.faint,C.highlight)`. The camera fits the visible objects, so the scale can change when a plane is added.

For one 640-unit model view, pass `profile: publicationProfile('print',365)` to set the placement width in CSS pixels. Stroke correction is bounded from 0.65 to 1.6 times natural size. The same optional width works with screen, dark and gray presets. Omit it for the original profile. Multi-panel layouts need their own scale. Transparent pointer targets are excluded from fine stroke correction when their width is 10 units or more.

## Linking an equation to a drawing

Use `derive` only when an equation is requested. Link each symbol as `Object:notation` to a visible object. Use plain numbers, +, -, ×, ÷ and = between linked terms. For example, these two rows rearrange the same signed horizontal lengths.

```text
model();A=dot(0,0);B=dot(2,0);C=dot(5,0);U=segment(A,B);V=segment(B,C);P=dot(0,1);Q=dot(5,1);W=segment(P,Q);show(U,V,W);derive(U:u,+,V:v,=,W:w);derive(W:w,-,U:u,=,V:v)
```

Select a symbol to isolate its geometry. Select it again or press Escape to clear. Activate the equals sign to advance. With focus on a term, use Enter to select and the left and right arrows to change steps. Home returns to the first step.

Static SVG shows the conclusion. Animated SVG steps forward and back on the figure clock without JavaScript. Up to 12 stages and 24 tokens per stage are permitted within the available width. Names must refer to shown objects. These are authored relationships. Check the identity independently and keep the term links current when changing the geometry.

## Static placement

Call `sdk.publicationSVG(source,{width:320,paper:'transparent',mode:'print'})` for SVG sized in CSS pixels. Use `paper:'white'` for opaque stock and `mode:'gray'` for the grayscale profile. The adapter sizes a freshly compiled poster using its viewBox. It removes the outer paper rectangle and keeps intentional opaque fills inside the diagram. Use a light backing for transparent print artwork. Keep the source or the original editable revision alongside this presentation copy.

### Choose a range that tests the claim

For a transformation that changes a vector's direction, show both signs and
include zero in the reachable range. Check the identity, the collapse and
the reversal. Omit a zero vector's arrowhead. Keep its origin and the
surviving direction visible. A point used to drive the parameter must remain
reachable through collapse. For a distance, use a dimension between extension
lines. Reserve arrow vectors for directed quantities.

Use `show(A,B,vector(A,B))` for a single vector between two named points.
Bind `V=vector(A,B)` if later operations need that vector. A point argument
takes a named point, so `segment(A,V)` cannot reuse the vector as an endpoint.
