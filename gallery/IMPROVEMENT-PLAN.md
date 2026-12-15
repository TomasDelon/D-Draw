# D Draw · Compiler and illustration improvement plan

Baseline commit `74768a7`. See [per-drawing evidence](EVIDENCE.md) and [results and outstanding checks](IMPROVEMENT-RESULTS.md) for progress against this baseline. [Coverage](COVERAGE.md) maps topics to sources. Keep approval and review evidence separate from that mapping.

## What to measure first

The 249 sources include 37 using `waypoint`, 68 using `steps`, 199 using `tag` and five using `screenTag`. These counts overlap. A discrete trace is appropriate when the author wants a specific sequence. Audit it when the question asks the reader to vary the input. Source counts alone cannot grade a drawing.

Reproduce the inventory from the repository root with Node.

```js
const {read} = require('./gallery/language.cjs')
const sources = require('./gallery/sources.json').map(({id,folder}) => read(id,folder))
for (const name of ['waypoint','steps','tag','screenTag']) {
  console.log(name, sources.filter(s => new RegExp('\\b'+name+'\\(').test(s)).length)
}
```

## 1. Establish what each picture must communicate

- [x] For all 249 entries record a question, editable quantity, dependent observation, invariant, exceptional states, necessary symbols and source link. Keep this in review metadata outside the drawing. Reuse the brief in IDEAS.md where it fits.
- [x] Record separate results for source reproduction, mathematics, interaction, visual reading and user approval. Allow unknown, partial and inapplicable results. Only explicit user decisions establish approval for a particular version.
- [x] Preserve the spring, rolling disk, Gaussian product and interval studies as regression references. Capture at rest, near a degeneracy and after a gesture. Use the same input and camera to compare revisions.
- [x] Measure cold compile time, generated SVG bytes, pointer-to-paint latency and frame intervals on the same recorded machine. Include the double pendulum, a dense mesh, a small planar diagram and a linked view. Repeat three times at unchanged resolution.

The [source review index](REVIEW.md) joins each brief to a prediction, invariant and boundary. [Evidence](EVIDENCE.md) distinguishes automated observations from [version-specific decisions](reading-decisions.json). The [capture baseline](reference-captures.json) pins twelve PNGs to the inputs and gestures used. The [paint timings](IMPROVEMENT-RESULTS.md#measuring-paint-independently-of-frame-callbacks) measure through the end of browser paint on a separate gesture. Actual screen presentation latency remains unmeasured.


## 2. First four replacements

Start each row with a failing test against the public SDK or the rendered figure. Try the current language first. Add a general operation only after demonstrating a second use. Leave the actual construction and choice of marks in the editable source.

| Source | Current gap | Change to the drawing | Independent acceptance check |
| --- | --- | --- | --- |
| [Kepler F06-A](studies/atlas/F06-A.dd) | Four radii and an orbit leave the area comparison implicit. The far angle uses a repeated polynomial fit. | Fill both swept sectors up to the elliptical arc. Derive their endpoints from the same elapsed time. Mark the focus and equal time spans. | Check swept polygon areas against the analytic ellipse sector integral at both bounds and interior values. Halve the sampling step and check convergence. Change eccentricity and test again. |
| [Cauchy M02-B](studies/atlas/M02-B.dd) | Twelve samples show a tail enclosure. The second point is always the next term but reads as an arbitrary index. | Distinguish the threshold N from two independently chosen tail indices. Show the tolerance and a valid dependent threshold. Keep the two extrema identifiable. | For the displayed alternating sequence, use the exact diameter 4/N + 4/(N+1). Check strict inequality, equality, both parities and indices beyond the visible window. Never infer an infinite claim from twelve dots. |
| [Binary search C01-A](studies/atlas/C01-A.dd) | The three steps always end at index 4. | Let the reader move the search key. Derive comparisons and the surviving interval from the sorted values. Show the compared element and the final empty interval on a miss. | Exhaust all keys present, one absent key in each gap and both outside cases. Compare with linear search. Change the data length and verify termination and strict shrinkage on each unsuccessful comparison. |
| [Heap C02-C](studies/atlas/C02-C.dd) | The array view is absent. The old maximum stays visible during the exchange. | Link tree and array by stable item identity. Move the removed maximum outside the active range and show the replacement descending. | Check identity, multiplicities and parent indices at each step. After removal check the maximum and final heap order. Include equal keys, one child and a singleton. |

The [title-hidden review](IMPROVEMENT-RESULTS.md#title-hidden-pilot-review) records predictions, boundary cases and misunderstandings before and after revision. Two independent AI readers participated. Human review remains open.

## 3. Compiler work in dependency order

| Order | Work and existing entry point | Second use and exit test |
| --- | --- | --- |
| 1 | In [figure.cjs](../sdk/figure.cjs), centralize model operation metadata and dispatch using parsed calls. Preserve old source recovery. Report argument type, statement span and a validated correction. | Compare direct and named expressions in Node and Studio. A name inside a label must never select a parser. Rebuild previous revisions. |
| 2 | Expose dependency information for free, constrained and derived quantities. Track what can be dragged and which panels depend on it. Reuse existing constraint and intent machinery. | A tolerance changes its witness and a joint changes both support reactions. A derived mark cannot accidentally become an independent control. |
| 3 | Support bounded scalar solves, sampled subpaths and closed fills with shared endpoints. Reuse existing solvers and area operations. Report missing brackets, ambiguous roots and residuals. | Kepler sectors and a moving integral. Check that the fill reaches the actual curve with no seam, including a zero-width interval. |
| 4 | Expose bounded lists, indexing, reduction and state transitions with stable identities. Separate discrete step selection from interpolation of displayed positions. | Binary search, partition and heap updates derive their states from changed inputs. Reject invalid indices and limit work on nonterminating transitions. |
| 5 | Consolidate local symbol anchoring in [model-stage.cjs](../sdk/model-stage.cjs). Keep MathJax placement consistent in standalone SVG and the gallery. Use viewport offsets or continuous transitions. | A moving angle and a 3D normal retain their anchors. Check for hidden symbols and jumps through a full orbit. Allow brief moving-label overlap. |
| 6 | Use one visibility rule for curves, points and faces per camera. Bound splitting and cache unchanged projection inputs. | Check a line through a sphere, a tangent, a tube crossing and two translucent surfaces against independent depth samples from both sides. Match still and released frames. |
| 7 | Recompute affected dependencies only. Coalesce pointer events without losing the last position. | Compare full and incremental renders on identical inputs. Target median frame time at most 16.7 ms and p95 at most 33.3 ms on the recorded reference device. Report misses. Keep mesh and curve resolution fixed. |

[The glass projection pass](IMPROVEMENT-RESULTS.md#sharing-projected-glass-geometry) covers items 6 and 7 for interactive polygonal glass. It shares visibility work within each camera pose and caches fixed meshes during point edits. The [mixed-material pass](IMPROVEMENT-RESULTS.md#mixed-material-visibility) adds automatic bounded ordering for glass with shading. Analytic spheres outside these views and explicit partitions retain separate paths. First-use orbit delays remain visible in the paired measurements.

Avoid new compiler commands named after the four lessons. A general operation belongs in the language when it also supports an unrelated drawing through the same interface. Keep earlier APIs available for revision recovery.

## 4. Remaining passes through the collection

1. **Mathematics.** Check endpoints, strict inequalities, one-sided limits, holes, signed areas and branch selection. Start with M01, M02, M03 and both convolutions. Then review transformations, probability normalization, topology and geometric degeneracies.
2. **Physics.** Check free-body diagrams by application point, velocity by finite differences and invariants by independent calculations. Revisit F07-C for energy drift, F11-C for entry and exit signs, and optical transitions at critical incidence.
3. **Engineering.** Check gear pitch speed and direction in I03-A, rack distance in I03-B, units and conventions in signal diagrams, and equilibrium under changed loads. Distinguish pitch illustrations from tooth contact simulations in authoring notes.
4. **Computing.** Inspect every authored trace against its brief. Prioritize C01-B, C02-B and traversal from a selectable start. Verify duplicate values, ties, empty ranges and unreachable nodes. Keep default automata neutral and compact.
5. **Across domains.** Group the other 57 entries by their actual learning objective. Compare repeated treatments, preserve approved references and keep unreviewed variants distinguishable in the review record.

## 5. Release and authoring checks

- [x] Rebuild and recover every published source with [the existing publisher](publish.cjs). Run the [documented checks](README.md#source-atlas-and-review-batches) at each batch boundary. Add a standalone SVG comparison before relying on gallery typesetting.
- [x] Exercise narrow, tablet and desktop views, both themes, keyboard and touch, zoom limits, background reset and drag after zoom. Test full motion and loop seams. Check fixed labels at rest separately from moving labels during gestures.
- [x] Review four at a time. Preserve image-only cards with the HTML code toggle. Require a reason for each slider, grid, annotation and extra panel. Use a double arrow for distance and place forces at their physical origins.
- [x] Update the project authoring skill with accepted and rejected examples and the rule behind each correction. Run Terra Low and Luna Low independently on the same unseen tasks and one local edit per task. Record first-pass success, correction count, mathematical results, gestures, visual review and source length separately.
- [x] Publish a local review build and a discrepancy list with source IDs, failing poses and measured timings. Keep any unverified capability visible in the report. Repeat the affected checks after edits.

See [the opening review](GROUP-REVIEW.md) and [motion checks](IMPROVEMENT-RESULTS.md#label-framing-across-the-collection) for the scope of the completed release checks. Device tests use emulation. Human comprehension, per-version approval and generalization beyond the tested compiler paths remain separate.
