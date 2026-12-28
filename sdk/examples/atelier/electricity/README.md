# Electric fields in cross section

Look along an infinitely long charged wire. Its field spreads in a plane and its strength falls as the reciprocal of distance. Both pictures assume a uniform dielectric. The small arrowheads mark direction. The mint vector at the probe has a fixed length scale. Home restores each drawing.

## [Following an equipotential](equipotential.dd)

Drag the mint probe around the gold circle. Compare the field where the probe passes between the wires with the field on the far left. The two wires have equal and opposite line charge. On this circle the field is strongest between them, where the contributions point the same way. On the outside they partially cancel.

The distance to the positive wire is a fixed fraction `k` of the distance to the negative wire. The potential depends only on this distance ratio. The field remains perpendicular to the gold tangent, so moving a test charge around the circle requires no electrical work even as the field strength changes. Try changing `k` in the source from `.275` to `.30`.

## [A wire above a grounded plane](grounded-plane.dd)

Drag the positive wire down. Watch the minus signs gather and the graph deepen. The graph shows surface charge density against horizontal position. Negative values extend below its baseline. Both the metal and the blue tails extend beyond the drawing.

The gold field lines leave the wire in opposite directions and enclose half its outgoing flux. They meet the plane one wire height to either side of the midpoint. The strip between them therefore carries half the total induced charge at any height. At each edge the density has half its central magnitude. Compare `y=96` and `y=206` to halve the height. The strip narrows by half and the peak magnitude doubles.

The construction uses an imaginary negative wire reflected across the surface. Both wires are equally far from every point on the plane, so the potential there is zero. Only the field above the conductor is drawn. The plotted samples also give a trapezoidal estimate of the charge in the gold strip. The observation `captured` is approximately −0.5 in units of the positive line charge.

## Reuse the field

[The electro library](../../assets/electro.dd) supplies the field calculation, circular arcs, direction markers and signed sources. Coordinates increase rightward and downward. Multiply `wireField` or `pairField` by $\lambda/(2\pi\varepsilon)$ for a positive line density $\lambda$ and permittivity $\varepsilon$, using consistent length units. Potential uses the same factor times the natural logarithm of `wireRatio`. Keep evaluation points away from both sources.

This query follows a field line halfway to the second wire. Change the launch angle in radians. The distance ratio stays one at the midpoint and the field there points along the line joining the wires.

```text
program()
load(electro)
a=input(.8,-3,3)
A=point(0,0)
B=point(2,0)
P=fieldPoint(A,B,a,1)
observe(ratio,wireRatio(P,A,B))
observe(field,pairField(P,A,B))
```

Run `node checks/atelier-electricity.cjs` from the repository root to verify the geometry, density, charge integral, SVG exports and revision recovery. Add `--browser` for offline Chromium mouse and touch gestures.
