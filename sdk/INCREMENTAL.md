# Selective updates in construction diagrams

The renderer for `kind: "construction"` shares one evaluator between drawing and observation. A drag, preset, parameter change or undo updates only the points, readout values and projected shape geometry that depend on changed free coordinates. The validator already computes transitive dependencies for points and shapes. Readouts derive their dependencies from the points they measure, even when a label links to a different object.

Each instance retains its latest valid frame. The evaluator compares the coordinate values themselves, so changes to a reused parameter object are visible. A hidden shape with a changed input loses its cached geometry and gets projected on its next reveal. A clipped line or an absent right-angle mark can be a valid computed result. A failed evaluation leaves the last frame available.

The cache assumes the validated graph and its coordinate frame stay fixed for the lifetime of the instance. Recompiling a changed specification creates a new evaluator. Palette selection, zoom-dependent arrowheads, labels, hit targets and DOM reconciliation still run through the normal drawing code. Public snapshots remain independent copies.

## Reproduce the checks

Run `node test-incremental.cjs` from the SDK directory. It compares the rendered scene and observations with a full evaluation across 351 frames, including changes to independent inputs, reveal groups, zoom and color palettes. It also checks failed updates and separate instances.

| Fixture and edit | Points recomputed | Readouts recomputed | Shapes projected |
| --- | ---: | ---: | ---: |
| Change one of two free points | 5/8 | 5/7 | 5/8 |
| Repeat that state | 0/8 | 0/7 | 0/8 |
| Change one of 47 free points | 2/48 | 1/8 | 1/64 |

These counts measure evaluator work. Rendering time also depends on layout, DOM updates and the browser.
