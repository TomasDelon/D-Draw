# Spatial equations

Write geometry directly. Choose the output format and theme separately. For dark backgrounds use the dark theme. The SVG contains the interaction. No external controls are required.

```text
surface(sin(x)*cos(y),-pi,pi)
surface((x^2-y^2)/2,-1.7,1.7).view(30,-25)
surface(cosh(v)*cos(u),cosh(v)*sin(u),v,0,2*pi,-1.2,1.2).v(0)
torus(2,.7).u(0).v(pi/2)
sphere(1).v(.4)
cut(sphere(1),z=.38)
curve3(cos(t),sin(t),t/5,0,6*pi)
```

- `surface(z)` plots a height over x and y in [−2,2]. Add two bounds for a square domain or four for separate x and y intervals.
- `surface(X,Y,Z,u0,u1,v0,v1)` maps parameters u and v into space. `curve3(X,Y,Z,t0,t1)` uses t. Its default interval is [0,2π].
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
