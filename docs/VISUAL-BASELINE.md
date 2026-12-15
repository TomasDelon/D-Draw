# Blind visual review

All 36 PNGs were inspected individually. Preferences are visual judgments. A tie means no meaningful difference was apparent. No unwanted legends are visible in any pair.

| Pair | 365 | 640 | 1024 | Observations |
|---|---|---|---|---|
| 01 | Tie | Tie | Tie | State circles, loops and arrows are clear and balanced. Transition labels are separated from the curves, though small at 365. |
| 02 | Tie | Tie | Tie | Diamond geometry and highlighted path are clear. edge weights sit away from lines. Weights are small at 365. |
| 03 | Tie | Tie | Tie | Vectors and dashed parallelogram are aligned and distinguishable. Arrowheads are tiny at 365. no labels are shown. |
| 04 | Tie | Tie | Tie | Symmetric truss, load and supports are clear. Member values are placed outside the members and remain legible, though small at 365. |
| 05 | Left | Left | Left | Both circuits have clean geometry and well-separated voltage and resistance labels. The left's upright numeric labels are easier to read than the right's italic values, especially at 365. |
| 06 | Tie | Tie | Tie | Ring geometry and double bonds are clear. the N is separated from the bond ends. The letter is small at 365. |
| 07 | Tie | Tie | Tie | Symmetric bonds and atom labels are cleanly separated. the double bond is visible. Labels are small at 365. |
| 08 | Tie | Tie | Tie | Truss members, supports and loads are distinct, with good geometry. Support details and arrowheads are small at 365. no labels are shown. |
| 09 | Tie | Tie | Tie | Sphere, cutting plane and circular view are clearly arranged. The pale wireframe and dashed outer circle have low contrast, particularly at 365. |
| 10 | Tie | Tie | Tie | Curves and colored arrows remain distinguishable, but the focal point and arrows are cramped and very small at 365. No labels are shown. |
| 11 | Tie | Tie | Tie | The curved mesh is symmetric and unclipped. Closely spaced lower grid lines and pale strokes are harder to distinguish at 365. |
| 12 | Tie | Tie | Tie | Curve, tangent and axes are distinct. P is close to and partially crossed by the vertical axis on both sides at all sizes, especially difficult to read at 365. |

## Acceptability

No side is visually unacceptable on the evidence shown. The small labels and fine details at 365, the low-contrast lines in pair 09, and the P/axis collision in pair 12 are the main limitations. No PNG was unverified.


## Decision after revealing the key

Adopt the current build as the regression baseline for these twelve examples.
A blind Terra review preferred the upright divider labels at every width.
All other pairs tied. Ten sources gave byte-identical SVGs across versions,
so these ties establish continuity and provide little evidence for improvement.
The review identified a tangent label crossing the vertical axis. The current placement interpolates the offset near the axis. checks/tangent-clearance.cjs covers 605 poses across five slopes, including the live view and historical rebuilds. The small-scale concerns
above remain useful checks when changing weights, strokes or placement.

Run checks/visual-baseline.cjs with an extracted c200d1c SDK directory and
a fresh output directory to repeat the offline captures. The matching
[original key](../checks/author-results/visual-key.json) applies only to
the original randomized order. The review used one light or dark palette
per figure. It records an independent model judgment, without claiming
personal approval by the user.
