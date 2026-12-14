# Loci and envelopes

| Editable source | Geometry |
| --- | --- |
| `locus(cycloid,1,2).details()` | A marked point on a rolling circle traces a cycloid. |
| `envelope(-2*t,1,t^2,-2,2,5).details()` | The tangents to a parabola sweep out their envelope. |
| `envelope(-1.5*t,1,.5*t^3,-2,2,5).details()` | The envelope follows `(t^2,t^3)` through its cusp. |

Append `.details()` for labels. In an interactive SVG, Space plays or pauses, the arrow keys step, and Home resets. Drag the rolling circle horizontally to change how far it has rolled. Drag horizontally inside the line diagram to change the active family member. Both sweeps play once over the authored interval.

## Rolling circle

`locus(cycloid,radius,turns)` defaults to radius 1 and two turns. Radius ranges from .01 to 100. Turns must be an integer from 1 to 8. The center travels a distance `r*θ` while the rim point follows `(r*(θ-sin(θ)),r*(1-cos(θ)))`. The point meets the ground after each turn. The reported `cusps` mark these contacts and their horizontal spacing is the circumference `2*pi*r`. Each arch uses 32 intervals with cosine spacing to concentrate vertices near both cusp endpoints.

## Family of lines

`envelope(a(t),b(t),c(t),min,max,extent)` defines the line `a*x+b*y+c=0` for each parameter. The interval defaults to `[-2,2]`. Bounds must lie within `[-100,100]` and differ by at least .0001. The square viewport extends from `-extent` to `extent` on each axis. Extent defaults to 5 and ranges from .05 to 100. `envelope()` supplies the parabola family from the table.

The blue curve joins the computed contacts where the active line and its parameter derivative both vanish. For the parabola, those equations give contact `(t,t^2)`, where the line has slope `2*t`. The teal line and gold dot show the active member and its contact. Homogeneous coefficients allow vertical lines. Observations report the normalized `line` coefficients, the model-space `contact` when available, and `stepDifference` between two finite-difference estimates.

Sampling starts with 48 intervals and uses up to four levels of subdivision. It drops unresolved segments at the refinement limit and breaks the path at detected poles, singular contacts and viewport exits. A parallel family may have no finite envelope. Smooth families work best. Narrow gaps, rapid oscillations, nondifferentiable expressions and singularities between probes can exceed the sampler’s resolution.

## Reproduce the checks

From the repository root, run the tests and sample or render an editable original. Use unused output filenames.

```sh
node sdk/test-lab-locus.cjs
printf '%s\n' 'envelope(-2*t,1,t^2,-2,2,5).details()' > locus-parabola.dd
node sdk/generate-cli.cjs sample locus-parabola.dd .75
node sdk/generate-cli.cjs draw locus-parabola.dd locus-parabola.svg interactive
```

At phase .75, the parameter is 1 and the parabola contact is `(1,1)`. The tests cover two cycloid radii, vertical tangents, equivalent line scalings, a cusp and distinct SVG paths across a pole. They also edit, rebuild and recover both studies in static, interactive and animated SVG.
