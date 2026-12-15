# Spatial equations

Write geometry directly. Choose the output format and theme separately. For dark backgrounds use the dark theme. The SVG contains the interaction. No external controls are required.

```text
surface(sin(x)*cos(y),-pi,pi)
surface((x^2-y^2)/2,-1.7,1.7).view(30,-25)
surface(cosh(v)*cos(u),cosh(v)*sin(u),v,0,2*pi,-1.2,1.2).v(0)
torus(2,.7).u(0).v(pi/2)
sphere(1).v(.4)
cut(sphere(1),z=.38)
curve3(cos(t),sin(t),t/5,0,6*pi).tube(.08)
```

- `surface(z)` plots a height over x and y in [−2,2]. Add two bounds for a square domain or four for separate x and y intervals.
- `surface(X,Y,Z,u0,u1,v0,v1)` maps parameters u and v into space. `curve3(X,Y,Z,t0,t1)` uses t. Its default interval is [0,2π].
- Append `.tube(radius)` to `curve3(...)` to shade a tube with a positive radius in world units. Use smooth, regular curves and a radius small enough to separate nearby strands. Closed curves with matching tangents join at the seam. Open tubes have open ends. A shaded drawing made entirely of tubes keeps the same mesh during rotation and at rest. The camera target and scale stay fixed. Animated output traces the centerline as an overlay.
- `sphere(R)` uses longitude u and latitude v in radians. `torus(R,r)` uses the revolution angle u and cross-section angle v. Require R > r > 0.
- Append `.u(a)` or `.v(b)` to hold one parameter constant and highlight the resulting curve. On a height graph u means x and v means y. A latitude is an angle. A cutting plane uses a height in world units. Use `cut(sphere(R),z=h)` for that construction and append `.radius` only if requested. See [sections](sections.md).
- Surfaces default to shading. A sphere, torus or highlighted parameter line selects translucency. Override with `.wireframe`, `.translucent` or `.shaded`. Set `.view(azimuth,elevation)` in degrees. The separate cut construction has its own camera and controls.
- Use explicit multiplication, parentheses, +, − (ASCII minus), *, /, ^, pi, sin, cos, tan, sinh, cosh, exp, log, sqrt and abs. Use continuous, bounded expressions. The mesh checks sampled values only. Avoid poles, discontinuities and high frequencies. Each expression allows 96 tokens, each drawing 1024 characters.
- Open interactive SVGs directly. Drag to orbit and scroll to zoom. Home resets. Drag the cutting plane to change height and Shift-drag to orbit. Animation traces the highlighted curves or a middle parameter line. The cutting plane sweeps through the sphere. Animated SVG runs without scripts. Traces are overlays.

From the SDK directory, edit a domain or a parameter in source and recompile.

```sh
node generate-cli.cjs draw 'torus(2,.7).u(0).v(0)' cycles.svg interactive
node generate-cli.cjs edit cycles.svg thinner.svg replace .7 .45
node generate-cli.cjs source thinner.svg
node generate-cli.cjs sample 'cut(sphere(5),z=3)' 0
```

## Named objects

Use semicolons between assignments and finish with `show(...)`. Names are case-sensitive. A scalar assignment can be used in coordinates, radii, domain bounds, and other numeric arguments. The coordinate variables x, y, u, v and t keep their local meaning inside parameterizations.

```text
R=2; S=torus(R,.7); P=point(S,0,0); Q=point(0,0,0); C=chord(P,Q); show(S,P,Q,C)
```

- `point(S,u,v)` evaluates the surface at parameters within its declared domain. Editing the surface or the parameters recomputes the point and objects derived from it.
- `ruled(A,B)` makes a surface between two named `curve3` curves with identical parameter bounds. Its `u` follows the curves' parameter and its `v` runs from 0 on A to 1 on B, along straight segments. Surface modifiers and `point(S,u,v)` work as usual.
- `point(x,y)` lies in the xy plane. `point(x,y,z)` takes world coordinates. `chord(P,Q)` draws a segment between two points.
- `show(...)` takes up to eight drawable objects or patterns. The first shown spatial object with an explicit view sets the scene camera. The first with an explicit material sets the scene material. Parameter lines belong to their own surface.

```text
A=curve3(cos(t),sin(t),0); B=curve3(cos(t),sin(t),2); S=ruled(A,B).v(.5); show(S)
```

## Repeated rotations

`repeat(count,seed,angle[,scale])` applies successive rotations about the z axis, using radians. The optional positive scale multiplies the radial distance on each step. The first copy is the seed. Use `at(pattern,index)` for a zero-based reference to a copy. Increasing the count adds copies while keeping the existing indices.

```text
N=6; V=repeat(N,point(1,0),2*pi/N); G=polygon(V); show(G)
N=6; V=repeat(N,point(1,0),2*pi/N); C=chord(at(V,0),at(V,2)); R=repeat(N,C,2*pi/N); show(R)
N=12; V=repeat(N,point(1,0),pi/3,1.18); S=path(V); show(S)
```

`polygon(pattern)` connects the points in order and closes the last edge. Generate its vertices with a step of `2*pi/N` and count `N` so the final copy does not repeat the first. `path(pattern)` connects the points in order and leaves the ends open. Scenes made from points and paths in the xy plane start face-on.

Repeat counts range from 1 to 64. Nested patterns share a budget of 256 expanded vertices, and the total shown geometry from points and paths is also limited to 256 vertices.

### Double cone

The SDK helper `classifyConeSection([a,b,c,d])` classifies the intersection of the infinite double cone x²+y²=z² with ax+by+cz=d. It returns circle, ellipse, hyperbola, parabola, point, line or intersecting-lines. A normalized slope difference within eight machine epsilons counts as parallel to a generator. Only d=0 counts as passing through the apex.

For the plane z=x+1, the section satisfies y²=2x+1. Show its bounded arc with the existing equation language.

```text
K=surface(v*cos(u),v*sin(u),v,0,2*pi,-3,3).translucent
C=curve3((t^2-1)/2,t,(t^2+1)/2,-2,2)
show(K,C)
```

The helper reports the conic type. The author supplies the parameterization and finite bounds. A draggable cone plane is still outside the cut command.

## Perspective and lighting

Append `.perspective(distance,near)` to select a perspective camera. Both values are relative to the radius of the scene's world-space bounding sphere: the camera is `distance` radii from its center, and `near` is the minimum distance from the camera. Require `distance > near > 0`. Without this modifier the camera remains orthographic. `.view(azimuth,elevation)` controls the orientation in either projection. Faces, mesh edges, curves and points are clipped at the near plane. Perspective can enlarge geometry near that plane beyond the drawing frame.

Append `.light(x,y,z,ambient,diffuse)` to select a world-space direction towards a directional light, and ambient and diffuse strengths in [0,1]. The direction must be nonzero. Shaded and translucent faces use their geometric normals; wireframe lines keep their existing legibility. Without the modifier the existing light and colors are preserved. In a named construction, the first shown object with a camera or lighting modifier selects both for the scene. The selected light does not follow camera orbit.

```text
surface(x*y,-1,1).view(30,25).perspective(3,.1).light(1,-1,2,.4,.7).shaded
```

Perspective trace markers are hidden beyond the near plane. Visibility changes interpolate the signed depth of successive samples. Surface depth ordering remains a painter's approximation, especially for intersecting or translucent surfaces.

Use `.mesh(16,8)` to specify the number of cells in each parameter direction. Add `.triangles` to split each cell into triangles. Add `.adaptive(.02)` for a world-space error target with a maximum of 8192 cells. A refinement budget can stop refinement before reaching the target.

```text
sphere(1).mesh(16,8).triangles.wireframe
surface(x^2+y^2).mesh(4,4).adaptive(.02).shaded
```

## Swept profiles and normals

`curve3(cos(t),sin(t),.1*sin(3*t)).tube(.12,.05)` sweeps an elliptical profile with two positive semiaxes. Both axes use the transported normal frame. Closed loops distribute the residual frame rotation over the full curve. Use a smooth centerline without reversals and keep the profile small relative to the curvature radius.

`surface(x*y,-2,2).normal(1,.5,1.5).wireframe` draws a normal segment from (1,0.5,0.5) to (0.5,−0.5,1.5). The order of the surface parameters determines orientation. Negate the length to reverse it. Up to 16 segments share the surface parameterization. Derivatives use finite differences clipped to the domain. Singular parameter positions can lack normals. Directional lighting remains independent.

## Choose a surface representation

Use `surface(x^2-y^2,-2,2)` for a height and `surface(u,v,u^2-v^2,-2,2,-2,2)` for the same patch with independently bounded parameters. For a level set with a moving horizontal section, write `surface(implicit,x^2+y^2+z^2,1,1.5,0,1).details()`. This uses the [level-set solver](lab-level.md) with level 1, symmetric domain bound 1.5 and heights from 0 to 1. It accepts the annotations and sampling limits of `level3`. Parametric mesh and material suffixes apply only to the first two representations.

`G=curve3(cos(t),sin(t),t/4,0,4*pi);P=point(G,pi);show(G,P)` marks the point of a named curve at a parameter inside its domain. Reusing the curve keeps the marker attached when you edit the expression.
