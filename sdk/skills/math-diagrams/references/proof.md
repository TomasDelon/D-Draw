# Geometric proofs

- `proof(pythagorean).details()` starts with four congruent 3–4–5 triangles in a square of side 7. Their hypotenuses enclose a square of area 25. Translate the same triangles into a second square of side 7. The remaining squares have areas 9 and 16. The equal outer areas and congruent triangles account for the equality of the remaining areas.
- `proof(triangleArea).details()` shows an oblique triangle with base 5 and perpendicular height 3. Rotate a copy by a half-turn and translate it to the shared edge. The two triangles fill a parallelogram of area 15, so each has area 7.5.

Append `.details()` to show the labels and conclusion. Static export defaults to the final arrangement. Animated SVG plays forward over six seconds and returns over six seconds by default. Append `.once()` to hold the conclusion. In an interactive SVG, Space plays or pauses, the arrow keys step, and Home returns to the setup.

| Phase | Stage | Geometry |
| --- | --- | --- |
| 0 | Setup | Show the authored pieces |
| .125 | Reveal | Show the initial square or the altitude, and the destination boundary |
| .25 | Rigid | Begin eased translations or rotation with translation |
| .75 | Pause | Hold the resulting arrangement |
| .875 | Conclusion | Show the remaining squares or the area formula |
| 1 | Final still | Export the concluded diagram |

Each frame is computed from its phase. An unrevealed mark is omitted from the SVG. Proof artwork has pointer input disabled and exposes no geometry handles.

## Reproduce

From `sdk/`, use an unused filename for each output.

```sh
node --test test-lab-proof.cjs
printf '%s\n' 'proof(pythagorean).details()' > proof-demo.dd
node generate-cli.cjs draw proof-demo.dd proof-final.svg static
node generate-cli.cjs draw proof-demo.dd proof-motion.svg animated
node generate-cli.cjs frame proof-demo.dd .75 proof-pause.svg
node generate-cli.cjs sample proof-demo.dd .5
```

Substitute `proof(triangleArea).details()` to reproduce the second construction. The public `sampleDrawing(source, phase)` API reports `stage`, `progress`, the geometry of each piece in drawing units, and its maximum edge-length error and area error. The `rigid` flag uses an absolute tolerance of `1e-9` on those errors. Endpoint checks use convex containment, separating axes and measured areas to verify the tiled layouts. The Pythagorean check also measures the sides and right angles of the three remaining squares. The triangle check verifies the parallelogram, the perpendicular altitude and the area relation.

The largest measured edge-length error was `1.78e-15` drawing units and the largest area error was `4.45e-15` square units across both constructions. The tests compare direct seeks at stage boundaries against frames embedded in sequential SVG playback. They also check length and area across all 145 samples per construction and compare the default poster to the frozen final frame. This covers the two fixed examples. The transitions may pass pieces through one another, and partition checks apply to the assembled layouts. The source accepts one construction name and has no dimension or stage editor.
