# Linked maps

Use one editable expression for the static, interactive and animated versions. Both panels use the same point state. Append `.details()` for numerical readouts and explanatory captions, as the bundled studies do. In an interactive SVG, Space controls playback, the arrow keys seek, and Home restores the authored frame.

## Linear transformations

```text
linearMap(1,0,0,cos(2*pi*t),.55,-.65).details()
```

`linearMap(a,b,c,d[,x,y])` reads the four entries in row order. Each matrix entry may use the normalized phase `t` from zero to one. The final two arguments set the selected input point. Both panels use 71 viewBox units per mathematical unit. Blue and purple arrows identify the basis columns, teal marks the unit circle, and gold shows the oriented unit square. Dashed lines in the domain mark real eigendirections. The caption identifies a scalar matrix, a repeated eigenvalue with one eigenline, or a matrix with no real eigenlines.

Drag the red domain point to carry it through the map. Drag either image basis tip to change its column. Within three viewBox units of the other column’s line, the tip snaps onto the line so a pointer can reach exact collapse. If tips overlap, Shift selects the second column. Shift also selects a nearby basis tip when it overlaps the red image point. Drag the red image point to apply the inverse wherever the matrix has rank two. At rank loss, the inverse drag leaves the point correspondence as it was. The rank-one image of the unit circle is rendered as a segment, and rank zero produces a point.

Unit-square signed area equals `det A`. For `linearMap(1,0,0,t)`, sampling phase .25 gives signed area .25. The authored cosine study reaches the segment at phase .25, reverses orientation at .5, and returns to the authored matrix at phase 1. Compare these fixed studies.

```text
linearMap(1,.8,0,1,.55,-.65)
linearMap(1.45,0,0,.65,.55,-.65)
```

The shear has determinant 1 and one real eigenline for its repeated eigenvalue 1. The stretch has determinant .9425 and real eigenlines along the two coordinate axes.

## Complex transformations

```text
complexMap(square,1,.45,1,pi,principal).details()
complexMap(sqrt,1,.45,1,pi,principal).details()
complexMap(log,1,.45,-1,pi,continuation,roundtrip).details()
```

`complexMap(map[,radius,angle,turns,cut,branch,motion])` uses radians for the initial angle and the cut ray. Positive integer winding counts travel counterclockwise, negative counts clockwise. Zero holds the authored point still. The default motion is `winding`. Use `roundtrip` to complete the winding in the first half and retrace it in the second.

For `square`, either preimage can be dragged on the left. The filled dot identifies the selected preimage, and the ring identifies its opposite. At the origin they coincide. Drag the image to trace the `principal` or `opposite` inverse root, as declared by the source. In this case the dashed cut is in the image plane where the inverse is evaluated. The teal domain line is `Re z = 1`. Its three points with imaginary parts −1, 0, and 1 map to −2i, 1, and 2i. Domain and image have respectively 71 and 28 viewBox units per mathematical unit.

For `sqrt` and `log` the cut is in the domain. The `principal` argument lies in `(cut − 2π, cut]`. With `cut = pi`, the negative real ray uses the upper-side argument π. The mapped grid has independent subpaths on either side of the slit. Square root includes zero, while logarithm excludes zero from both the drag and the grid. Drag the domain point to compare the two sides. Continued angles retain the accumulated winding along the drag.

Use `continuation` to lift the argument along the authored or dragged path. On the unit circle one full positive winding changes the sign of the square root and adds 2πi to the logarithm. Reversing the path subtracts 2πi. The displayed grid uses the slit sheet containing the current image. Its other points switch sheets as the tracer crosses the cut. For a seamless repeat with an odd number of square-root windings or any nonzero logarithm winding, use `roundtrip`.

## Reproduce the studies

From the repository root, export the linked proof of collapse and compare its numerical frame to the still and animation.

```sh
node sdk/generate-cli.cjs sample sdk/examples/studies/cycle-maplab-collapse.dd .25
node sdk/generate-cli.cjs frame sdk/examples/studies/cycle-maplab-collapse.dd .25 collapse.svg
node sdk/generate-cli.cjs draw sdk/examples/studies/cycle-maplab-collapse.dd collapse-interactive.svg interactive
node sdk/generate-cli.cjs draw sdk/examples/studies/cycle-maplab-collapse.dd collapse-animated.svg animated
node sdk/generate-cli.cjs sample sdk/examples/studies/cycle-maplab-log.dd .5
node --test sdk/test-lab-map.cjs
```

Linear rank uses a tolerance of 10⁻¹⁰ on the determinant after dividing both columns by their largest absolute entry. The viewport clips geometry that moves outside the panels. The logarithm draws the grid up to a finite distance from zero, where its real component tends to −∞. Pointer continuation assumes that successive events travel less than half a turn around zero. A nonperiodic authored matrix or a one-way continuation with a changed endpoint resets at the playback boundary.

## Verification

The supplied sources were exported in static, interactive and script-free animated SVG in both themes. Offline Chromium checks at widths 400 and 900 exercised exact basis collapse, Home reset and square inverse drag. The largest error in the square image readout after the pointer drag was 0.001185 mathematical units. Sampling 145 phases from zero through one against the determinant formula, double-angle identities and the analytic argument of the winding gave a largest absolute or Euclidean error of 4.97 × 10⁻¹⁶.

The following exports each decode to 72 frames. At 12 frames per second, frame indices 18, 36 and 54 sample phases .25, .5 and .75. The collapse loop has 38 distinct decoded frames, and the square loop has 72.

```sh
node sdk/generate-cli.cjs gif sdk/examples/studies/cycle-maplab-collapse.dd collapse.gif 400 12
node sdk/generate-cli.cjs gif sdk/examples/studies/cycle-maplab-square.dd square.gif 400 12
ffmpeg -v error -i collapse.gif -f framemd5 collapse.framemd5
ffmpeg -v error -i square.gif -f framemd5 square.framemd5
```
