# Standalone spatial vector fields

`field3(fx,fy,fz)` samples a vector field on a 5 × 5 × 5 grid in the cube [-2,2]³. Components use `x`, `y`, `z`, `pi`, arithmetic `+ - * / ^`, parentheses and `sin`, `cos`, `tan`, `sinh`, `cosh`, `exp`, `log`, `sqrt`, `abs`. Multiplication must be explicit.

Example: `field3(-y,x,0).domain(-2,2,-2,2,-1,1).grid(5).seed(1,0,0).seed(0,1,0).trace(.04,300).view(-53,24)`.

`domain(xmin,xmax,ymin,ymax,zmin,zmax)` sets the box; `grid(n)` accepts integers 2–9; each `seed(x,y,z)` adds a streamline (up to 32); `trace(step,steps)` sets integration step in coordinate units (0 < step ≤ 1) and the maximum steps in each direction (1–2000); `view(azimuth,elevation)` uses degrees. Seeds must lie in the domain. Arrows are normalized; midpoint integration follows normalized direction in both directions. Zero or nonfinite vectors are omitted and terminate traces. Traces terminate before leaving the domain. The finite sampling cannot guarantee detection of a singularity between sampled points; choose an appropriate step and avoid crossing excluded surfaces.

Integration: require `./field3.cjs`, route sources beginning `field3(` to `parse(source)`, then pass its `spec` to `renderer(spec, theme, zoom)`. The returned renderer has `seconds`, `moving`, `render(format, phase)` and `sample(phase)` like equation. Interactive SVG supports rotation, keyboard orbit, zoom and pan. Animated export is unavailable. `observations.traces` contains two directions per seed, each with points and a termination reason (`domain`, `singularity`, or `steps`). Camera orientation matches the existing orthographic spatial camera; the domain box fixes framing.
