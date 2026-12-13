# Shear and triangle area

## Brief

> Create one interactive illustration of the shear (x,y) → (x+y,y) applied to a triangle with fixed base (0,0) to (3,0), apex free in [0.5,2]×[1,3]. Show both triangles and the two areas so one can see the invariant.

## Route and rationale

I chose a compiled construction. The distributed Math Diagrams guide, construction and integration references, and the affine and altitude examples cover the required dependencies and interactions. The source contains only data.

Drag C or focus it and press an arrow key. The orange arrow moves from C = (x, y) to C′ = (x + y, y). The original blue triangle and the green image share the fixed base AB of length 3. The dashed altitude ends at H = (x, 0). The arrow is parallel to AB, so both heights are y, even when C′ lies to the right of B. Each area is 3y/2. Changing x leaves both areas unchanged. Changing y changes them together.

The diagram ID is `shear-area`. The document API accepts `setParameters({CX, CY})`. In `snapshot().observations.points`, D denotes C′. The two values in `observations.quantities` are `quantity-0` for ABC and `quantity-1` for ABC′. Each uses its own polygon. C starts at (1.25, 2.5).

## Authoring attempts

1. The first CLI run rejected boolean polygon fills with `Unknown semantic role`. The guide lists the field without stating its type. Giving each fill the same palette role as the outline resolved this.
2. The compiled pair of areas was clear. Two scratch variants added lengths and produced an uneven second readout row. I kept only the areas, put the coordinates on A and B, and tightened the viewport to enlarge the drawing.
3. The final default build reported `ready`, one diagram, 32,969 bytes. The CLI summary did not expose a profile coverage report. I did not inspect SDK implementation or other submissions.

## Verification

From the SDK root, with Node 22.22.1 and the output directory present, run

```sh
node generate-cli.cjs generate benchmarks/qualification/shear/spec.json output/qualification/shear/figure.svg
```

- Playwright Chromium opened the generated file. I checked all 63 grid positions with x from 0.5 to 2 and y from 1 to 3, both in 0.25 increments. The fixed points, transformed apex, altitude foot and two areas matched the formulas within 1e-10. A pointer drag beyond the box stopped at (2, 1). Undo, redo, ArrowUp, wheel zoom and fit worked. No page, console or request errors were observed.
- The preset “Same height, new x” kept both areas at 3.75. “Minimum height” gave 1.50 and “Maximum shift” gave 4.50.
- I inspected the initial 850 × 550 view, both extremes at 360 × 255 across light and dark themes, and the 640 × 401 no-script views of the original file and live export. Both no-script views showed the triangles and correct areas. The export contained no script.
- CLI `verify-state` rejected direct vector equality with `Expected finite numeric result`. Using the documented norm operator instead, the initial area, equality of areas and distance AD all passed. The browser checks tested the coordinates individually.
- The optional restricted `static-subset` validator rejected the live export's `pointer-events` attribute. The export falls outside this restricted subset. Ordinary script-free rendering passed in Chromium. I did not test other browsers or embedded hosts.
