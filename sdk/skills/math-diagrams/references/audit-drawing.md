# Drawing audit

`auditDrawing(input, options)` from `sdk/audit-drawing.cjs` samples a drawing and returns `{ok, warnings, metrics, validity}`. Warnings have a `code`, a suggested action, and, where applicable, a phase, object IDs, or observation path. `ok` means no warnings were reported; it is not proof of visual correctness.

By default the audit samples phases 0, .25, .5, .75, and 1. Supply `phases` (1–32 numbers in [0, 1]) to change this, and `sampleOptions` to pass options to `sampleDrawing`. Set `loop: true` to compare observed point positions at phases 0 and 1; `seamTolerance` defaults to 0.001 in observation units. Seam checks require comparable points, and do not compare all rendered geometry.

The audit combines SVG label, clipping, nonfinite and costly geometry checks with observation nonfinite values, reported holes, sample failures, external resources and output size. `maxMotion` is the largest displacement of matching observed points between consecutive successful samples, in observation units. Diagnostics are bounded and sampling cannot establish that curves or motion are correct between phases. Review projected curves, intentional gaps, labels and animation visually as well.

Each validity entry contains a phase, state and, for named model objects, an id. A line through a sphere can return multiple, tangent or empty. Coincident surfaces retain their own state. Sampled implicit contours report single trace, multiple, no traces or uncertain. An uncertain result also raises an uncertain-topology warning. No traces means that the scan found none. A scan alone cannot prove emptiness. Objects without a classification contribute no entry.
