# Regions and level sets

Open a study in Studio or pass its editable source to the SDK drawing CLI. Drag the highlighted geometry. Drag through a point in the implicit plot to select its level. Drag vertically on a spatial cut to change its height. Drag the background to orbit, or Shift-drag over the plane. Space plays or pauses the authored motion, the arrow keys step its phase, and Home restores the authored state. With a target value, motion reaches it halfway through the loop and returns to the initial value at the end.

## Regions

```text
region(lens,1,0,2.4)
region(between,x,0.35*sin(2*x),-1.6,0.65,-2,2,2,1.8)
region(annulus,1.6,0.45,1.25)
```

- `region(lens,radius,separation[,target])` draws two equal disks. The separation is the distance between their centers. The overlap area uses the circular-segment formula and becomes zero at and beyond tangency.
- `region(between,f,g,a,b,xmin,xmax,ymax[,target][,hide])` integrates `f(x)-g(x)` on `[a,b]`. Teal and amber distinguish positive and negative contributions. Drag either bound. The target moves the right bound. The visible vertical range is `[-ymax,ymax]`. Choose a range that shows the filled region. Append `.details()` for readouts or add `hide` to omit the integral in a detailed view. The value report includes both signed and unsigned area.
- `region(annulus,outer,inner[,target])` draws a region with a genuine transparent hole. Drag the inner radius between zero and the outer radius.

Between-curve fills and integrals use the same piecewise linear samples and split at interpolated crossings. The report counts sampled gaps. Nonfinite samples and detected sign changes in divisors or tangent poles break the trace. Integrals with gaps cover sampled finite runs. Finite resolution can miss narrow gaps and even-multiplicity poles.

## Planar implicit curves

```text
implicit(x^2+y^2,1,1.5,1.65)
implicit(x*y,0.2,1.5,-0.2)
implicit(((x-1)^2+y^2)*((x+1)^2+y^2),0.49,2,1.69)
```

`implicit(f,level,bound[,target])` draws `f(x,y)=level` inside the square `[-bound,bound]²`. A sampled saddle can form a junction. The renderer ends its branches at the junction or the square boundary. It reports closed and open traces, a sample of vertices, maximum vertex residual, unresolved cells and the change between 31×31 and 63×63 cells. The refinement drift is the maximum sampled distance between the two polygonal traces, measured in both directions. A missing comparison or a topology change between grids raises the budget flag. Gold marks show the locations of unresolved cells.

The topology check is based on finite sampling. Features wholly inside a cell can escape both grids. A zero residual at a vertex measures the equation at that point. Between vertices the drawing remains a polyline.

## Bounded implicit surfaces

```text
level3(x^2+y^2+z^2,1,1.3,0.6,0.95)
level3((sqrt(x^2+y^2)-1)^2+z^2,0.25,1.7,0.3,0.49)
level3(x^4+y^4+z^4,1,1.25,0.5,0.96)
```

`level3(f,level,bound,height[,target])` draws `f(x,y,z)=level` in the cube `[-bound,bound]³` and cuts it with `z=height`. The wireframe traces the field on fixed coordinate planes. Both panes draw the same computed section vertices. Only their projections differ.

The section uses the planar contour refinement and exposes its residual, drift, unresolved cells and budget flags. The value report identifies both the displayed and requested heights and counts unresolved cells in the fixed wireframe. An unresolved drag retains the most recent verified section. For authored playback, the renderer checks up to eight earlier sampling phases and then the authored initial height. If no verified section is available, the requested section remains visible with uncertainty reported in the observations.

## Reproduce the checks

From the repository root, run `node sdk/test-lab-level.cjs`. For an editable example and an animated export, run the following from `sdk/`.

```sh
node generate-cli.cjs studies cycle-level-torus-cut > torus-cut.dd
node generate-cli.cjs draw torus-cut.dd torus-cut.svg animated
```

The tests cover the unit disk overlap at separations 0, 1, 2 and 3, signed and unsigned areas across a crossing, a moved integral bound, and gaps from square-root domains and poles. They compare contour samples with independent circle, saddle and Cassini equations, check the Cassini merger, and verify that a boundary-to-boundary trace stays open. Spatial checks use the analytic sphere radius 0.8 at height 0.6, the torus radii 0.6 and 1.4 at height 0.3, and the quartic equation at height 0.5. They also exercise orbit invariance, budget exhaustion and retention of a verified section.

The spatial wireframe uses a fixed finite set of coordinate planes and horizontal section heights. Small isolated features between sample planes and arbitrary tilted cuts are outside its coverage.

Use `region(lens,1,0,2.5,intersections)` for a pair of boundary points and `implicit(((x-1)^2+y^2)*((x+1)^2+y^2),.75,2,1.25,pin(-1,0,F₁),pin(1,0,F₂)).details()` for two fixed foci. Pins are annotations. They impose no constraint. At an uncertain crossing, inspect the residuals and use an explicit parametrization where available.
