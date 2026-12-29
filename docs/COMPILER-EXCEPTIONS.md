# Fixed examples in the public drawing compiler

This inventory covers the public figure dispatcher, the lab factories and the bundled historical catalog. The catalog exists so existing drawings can reopen. Never use a catalog key as an implementation shortcut for new science. New explanations belong in editable sources with tests of the underlying relationships.

## Fixed lessons

| Entry | How to express it using general operations |
|---|---|
| proof(pythagorean) | Start with the directed squares in sdk/examples/verification/squares.dd. For the historical dissection, copy four congruent triangles, attach pivoted rigid transforms, interpolate between poses, pause at the assembled partitions and check area, overlap and coverage. The square construction alone illustrates the theorem without proving the dissection. |
| proof(triangleArea) | Use translated vertices and a congruent copy as in sdk/examples/verification/lessons150/triangle-area.dd. Add a half-turn, the base and altitude, and staged area equality to match the fixed presentation. |
| locus(cycloid,…) | A parameterized rolling circle gives the center, rim position and contact. Trace the rim position over time with the same phase. The named locus currently only accepts this family. |

## Other specializations

The lab adapters constrain which objects can be combined. Their underlying models vary with the source. Keep these distinctions when replacing the adapters.

| Entry | Reusable objects required |
|---|---|
| linearMap, complexMap | domain grid, matrix or complex expression, image, inverse branches, cuts and linked selection |
| sliceBox, sliceCylinder, level3 | finite solid, clipping plane, boundary classification and linked cross section |
| tangentPlane, frenet | derivatives, moving point, normal, tangent plane, binormal and curvature |
| derivative, fn, envelope, implicit, region | domain, branch-aware sampling, derivatives, line family, level sets and clipped fills |
| pendulum, flow | initial values, vector field, numerical solution, projections and energy traces |
| optics, waves, polar, oscillation, gaussian | direction vectors, boundary conditions, phase, component sums, complex coordinates and scalar fields |
| sweep3 | parameterized points, paths and planes, shared time and annotations |

## Catalog migration index

Every gallery(id) below has two editable sources in sdk/examples/verification/scientific150.json. The index lists the function and modifier names found in the replacements. Literal coordinates, operators and dependencies remain in the sources. The migration evidence is in SCIENTIFIC-PARITY-150.md. Matching these tests does not establish identical artwork at every view.

Run node checks/compiler-exceptions.cjs to detect catalog drift and node checks/scientific-parity.cjs to render and verify the alternatives. The index extracts names from source. It cannot detect a new disguised special case in a renderer. Review additions to sdk/figure.cjs and sdk/lab.cjs when changing dispatch.

| Catalog ID | Operations used in the two replacements |
|---|---|
| asymptote | details, guide, mark, path, sweep3, tag |
| automaton | E, O, final, graph, initial, layer, math, node |
| ball | B, circle, math, segment, symbol |
| beats | cos, oscillation |
| cassini | cos, details, implicit, pin, plot, sin, sqrt, symbol |
| catenoid | cos, cosh, sin, surface, v |
| complex-plane | atan, axes, cos, note, param, plot, segment, sin, symbol, vector |
| complex-square | complexMap, details |
| cone | cos, sin, surface |
| cone-spiral | cos, curve3, sin |
| critical-points | derivative, details, extrema |
| cycloid | locus |
| cylindrical-helix | cos, curve3, show, sin, surface |
| damped-flow | cos, exp, field, mark, path, sin, sqrt, sweep3 |
| damped-wave | exp, oscillation |
| derivative | derivative, details |
| diffraction | fn, sinc, tangent |
| eigenvectors | details, linearMap, math |
| euler | graph, layer, layout, node, selected |
| fourier | axes, note, plot, segment, sin |
| frenet | cos, frenet, sin |
| gradient | cos, field, mark, path, sin, sqrt, sweep3 |
| helicoid | cut, helicoid |
| helix | chord, cos, curve3, point, show, sin |
| histogram | bins, data, density, histogram, normal, values, x |
| hyperboloid | cos, cosh, curve3, show, sin, sinh, surface |
| inequality-region | band, cos, mark, path, sin, sqrt, sweep3 |
| integral | details, math, region |
| klein | cos, sin, surface |
| lissajous | curve3, sin, tube, view |
| matrix | details, linearMap, math |
| mobius | cos, curve3, show, sin, surface |
| monkey-saddle | surface |
| newton | axes, f, note, param, plot, segment, sqrt, symbol |
| normal | details, gaussian, math, ticks |
| normal-area | details, gaussian |
| orthogonal-projection | foot, names, plane, segment, space |
| paraboloid | chord, point, show, surface |
| parity | E, O, final, graph, initial, layer, node, selected |
| parse-tree | graph, layer, layout, node |
| pascal | C, math, segment, symbol |
| phase-portrait | axes, circle, field, note |
| probability | P, circle, math, note, polygon |
| probability-tree | A, B, C, D, E, F, P, graph, layer, math, node |
| projection-line | distance, drag, foot, line, move, names, right, segment |
| recursion | graph, layer, layout, math, node, s |
| regression | data, equation, fit, row, scatter, x, y |
| roots-unity | axes, circle, polygon, symbol, vertex |
| rose | cos, polar, symbols |
| saddle | surface |
| shortest-path | B, C, D, d, graph, layer, math, node, w |
| sierpinski | copies, math |
| slope-field | axes, exp, plot, slopes |
| sphere-geodesic | cos, curve3, point, show, sin, sphere, sqrt |
| sphere-grid | sphere, u, v |
| sphere-section | cut, sphere |
| sphere-slice | cut, marker, sphere |
| spherical-spiral | cos, curve3, sin |
| studio-lens | region |
| tangent | fn, symbols, tangent |
| tangent-plane | tangentPlane |
| taylor | axes, note, param, plot, sin |
| torus-cycles | torus, u, v |
| torus-knot | cos, curve3, show, sin, torus |
| torus-slice | cut, torus |
| trefoil | cos, curve3, show, sin, tube, view |
| triangle | angle, area, distance, drag, foot, lock, mid, move, names, path, right, segment, shift, sum, triangle, vector |
| triangulated-sphere | mesh, show, sphere |
| viviani | cos, curve3, sin |

## Editable alternatives in the public atlas

The three fixed entry points stay available for old sources. The public
alternatives use ordinary instructions in [the recovered studies](../sdk/examples/verification/recovered).
See [rigid motion](../sdk/examples/verification/recovered/rigid-dissection.dd),
[half turn](../sdk/examples/verification/recovered/half-turn-area.dd) and
[rolling trace](../sdk/examples/verification/recovered/rolling-trace.dd).
Run `node checks/recovered-02.cjs` to check the phase schedule, rolling
coordinates and recovery of all three portable formats.
