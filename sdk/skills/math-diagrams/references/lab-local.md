# Local geometry of curves and surfaces

Use the same source with `draw` in static, interactive or animated mode. The static view starts at the authored point. Interactive views support dragging the selected point and Shift-dragging to orbit. Space plays or pauses the six-second loop, arrow keys step through it, and Home restores the authored view. The `.details()` suffix displays the guide controls, readouts and diagnostics. Run `sample` for numerical observations at a chosen phase.

## Frenet frame

```text
frenet(x(t),y(t),z(t),tMin,tMax,t0[,guides]).details()
frenet(2*cos(t),2*sin(t),t,0,2*pi,0).details()
frenet(t^3,t^4,0,-1,1,0).details()
```

The `Curve`, `T`, `TNB` and `Circle` controls reveal successively more of the construction. Set `guides` to an integer from 0 to 3 to choose the starting view. It defaults to 3. Drag the point on the curve or use the horizontal parameter control. Playback moves from the authored parameter to the upper bound and back, or to the lower bound and back if it starts at the upper bound.

For the helix, the speed is √5, curvature is 2/5 and circle radius is 5/2. At zero its normal is (−1, 0, 0), so the circle center is (−1/2, 0, 0). The radius from the center to the selected point is perpendicular to the tangent. The polynomial variation has zero velocity at zero; move away from zero to recover the frame. On a regular straight line the tangent remains available and the curvature is zero. A circle much larger than the drawing is shown by the arc near the point. Its full center and radius remain available in the observations.

## Tangent plane and directional section

```text
tangentPlane(z(x,y),xMin,xMax,yMin,yMax,x0,y0,angleDegrees[,stage]).details()
tangentPlane(X(x,y),Y(x,y),Z(x,y),uMin,uMax,vMin,vMax,u0,v0,angleDegrees[,stage]).details()

tangentPlane((x^2-y^2)/2,-2,2,-2,2,1,1,45).details()
tangentPlane(sin(x)*cos(y)+.15*x,-2,2,-1.6,1.6,2,.4,125,2).details()
tangentPlane(x^2,y,x*y,-1,1,-1,1,0,0,30,2).details()
```

The optional stage is 0 for the surface and point, 1 for the tangent plane, normal and steepest ascent, and 2 for the level curve and directional section. The saddle starts at stage 0. Select `Plane` or `Section` to reveal its guides. Drag the gold-ringed point on the surface or in the parameter domain. At stage 2, drag the purple direction handle around the domain point. The purple slice is the surface's intersection with the vertical plane through the point in the chosen horizontal direction. The right view plots height against signed horizontal distance along that direction. Its dashed gold line has the local directional slope.

For the saddle at (1, 1), the gradient is (1, −1), the upward unit normal is (−1, 1, 1)/√3, and the directional slope at 45° is zero. At (0, 0) the gradient vanishes and the steepest arrow disappears. The wave shows the same construction at the exact edge of its rectangular domain. The 125° slice is one-sided there. If a direction leaves the domain on both sides, the slope display is suppressed. The parametrized example uses `x` and `y` as names for its two input parameters. At (0, 0) the partials lose rank, leaving the surface mesh and point visible when the tangent plane and normal are undefined. If a tangent plane is vertical, it remains visible and the graph-based slope and gradient are unavailable.

## Reproduce the checks

From the repository root:

```sh
node sdk/test-lab-local.cjs
node sdk/generate-cli.cjs sample sdk/examples/studies/cycle-local-saddle.dd 0
node sdk/generate-cli.cjs sample sdk/examples/studies/cycle-local-wave.dd 0
node sdk/generate-cli.cjs draw sdk/examples/studies/cycle-local-saddle.dd saddle.svg interactive
node sdk/generate-cli.cjs frame sdk/examples/studies/cycle-local-saddle.dd .5 saddle-section.svg
node sdk/generate-cli.cjs edit saddle.svg saddle-loop.svg mode animated
node sdk/generate-cli.cjs source saddle-loop.svg
```

The numerical tests compare the helix with its analytic frame and curvature and check the circle's tangency. They also check the saddle against exact partials, normal and directional slope, and the wave against an independent one-sided difference. The examples are in the `Local geometry` study group. Open an interactive SVG as a document to exercise the drag controls. An animated SVG uses SVG animation.

The constructions assume smooth expressions on a bounded interval or rectangular parameter domain. Derivatives use finite differences, with inward stencils at boundaries. Level curves and parametric slices use a sampled mesh, so thin features can need smaller authored domains. The domain view remains available at overlapping projections. On a non-injective parametrization a slice can include multiple sheets, while its slope comes from the selected point's local sheet.

Across the 145 checked phases, the worst absolute errors were 9.1 × 10⁻¹¹ for helix curvature, 1.1 × 10⁻¹³ for the saddle's directional slope, and 1.2 × 10⁻¹² for the wave's directional slope where defined. Brave's Chromium engine was tested in both themes at viewport widths of 420 and 1080 pixels. The saddle checks covered guide selection, direction drag, orbit, dragging to the critical point, and reset. The wave's script-free loop showed one frame at a time and returned to the starting frame. GIF export requires FFmpeg with librsvg, which was unavailable in this run.
