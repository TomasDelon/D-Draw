# Fields and induction

These four transparent scenes are designed for a dark background. Screen coordinates increase to the right and down. Angles are in radians. Numerical values use scaled units. The same equations drive the arrows and the observations available from `sdk.compileProgram(source)(seconds, inputs)`. Home restores the initial pose.

## [Adding electric fields](adding-fields.dd)

Drag either charge along its horizontal line. The white probe scans the region above the pair without disturbing it. The two colored vectors start at the probe. Their dashed translations close a parallelogram whose diagonal is the electric field. All three vectors use one length scale. The smaller background arrows use the same local directions and a compressed length scale.

For positive charge at A, negative charge at B and probe P, the field is proportional to $(P-A)/|P-A|^3 + (B-P)/|B-P|^3$. At time zero, try `{left:120,right:504}`. The vertical contributions cancel because the probe is on the perpendicular bisector.

## [A magnetic dipole](dipole.dd)

Turn the gold moment arrow. The probe sweeps a segment of one meridian field line. Its arrow always points along the magnetic field, even when the probe travels back. The glyph at the center masks the singularity of an ideal point dipole.

With polar angle $a$ measured from the moment, a field line obeys $r=R\sin^2 a$. The radial and angular components are proportional to $(2\cos a,\sin a)/r^3$. At four seconds the probe crosses the equator, where the field points opposite to the moment. The displayed lines illustrate direction. Their spacing does not measure flux.

## [Two parallel currents](parallel-wires.dd)

Drag the right wire horizontally. The two wires move symmetrically. The first current stays positive and the second reverses every four seconds. The green circle traces the field of wire 1 alone and the blue circle traces that of wire 2 alone. Each passes through the axis of the other wire, where the tangent arrow shows the field used to calculate its force. The circles occupy different heights for clarity. Lengths are foreshortened by the orthographic projection.

The calculation treats both wires as long, straight and externally supported. It uses the quasistatic approximation, neglecting end effects, retardation and induction. For separation $d$, the mutual force per unit length scales as $I_1 I_2/d$. Compare times two and six seconds at the same `gap`. The two forces reverse together.

## [A sliding conductor](motional-emf.dd)

Drag the rod to seek along its current half-cycle. The crosses indicate a uniform field into the page. A drive prescribes the rod position. The coral arrow is the magnetic force on the rod, and the resistor brightens with instantaneous Joule heating. The model assumes negligible self-inductance, ideal contacts and negligible resistance outside the load.

Anticlockwise traversal is positive. For rod length $L$, flux is $-BLx$, induced emf is $BLv$ and magnetic force is $-BLI$. At either end of the stroke, the flux is stationary and the current vanishes. At every instant $-Fv=I^2R$.

## Verification

Run `node checks/atelier-fields.cjs` from the repository root. Add `--browser` for offline Chromium with touch and mouse input, reduced motion, Home and live playback. The checks cover all three SVG exports, revision recovery, numerical gradients, dipole tangency, force balance, flux differentiation and energy conversion.
