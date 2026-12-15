# Editable area proof and secant limit

The direct sources in `sdk/examples/verification/lessons150/` use general drawing primitives. Run `node checks/lessons150.cjs` from the repository root to verify their geometry and editable revision recovery.

`triangle-area.dd` translates a congruent copy of the triangle with vertices (0,0), (4,0), (1,2). At the final phase the two pieces form a parallelogram with base 4 and height 2. Each triangle has area 4, half the parallelogram's area 8. The copy is already rotated in the initial arrangement; only its translation is animated. The diagram does not display the altitude or formula, and its dimensions are coordinated explicitly, so edit the corresponding point offsets together.

`secant-limit.dd` moves Q along y = x² from x = 2 to P at x = 1 and back. Away from coincidence the slope is (Qx² − 1)/(Qx − 1) = Qx + 1; at coincidence the displayed secant slope is defined by the tangent value 2. The endpoint occurs at phase 0.5 of the looping motion, not at phase 1. This is a specific polynomial example, not a general symbolic limit proof.

Both sources can be edited directly and compiled with `node sdk/generate-cli.cjs draw <source.dd> <output.svg> interactive`. Keep the `.dd` source. Interactive motion requires opening the SVG as a document.

For historical `proof(...)` revisions, keep the old source and use the [compatibility guide](proof.md). For new lessons, assemble the geometry directly so the reader or another author can change the dimensions.

## Unit circle

`examples/verification/lessons150/rotation.dd` rotates a unit radius through a quarter turn in six seconds. At 2.4 seconds the radius reaches 45 degrees. The projected height, angle inset and equation appear together and hold for 1.2 seconds. They then advance to 90 degrees and h = 1. Use `node checks/sweep-browser.cjs` from the repository root to verify the pause and final state in script-free SVG.
