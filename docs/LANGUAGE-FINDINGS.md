# Where D Draw authoring loses information

Baseline `0960584`. This is a source and SDK audit of the 120 RS1 topics, the asset index and four saved groups of authoring attempts. It excludes the separate twelve-card identity appendix. Counts refer to resolved programs under the first notation convention. They measure source reuse and interaction provenance. They cannot establish aesthetic quality or model token savings.

## 1. Keep the experiment in the editable source

[The atlas](../gallery/rs1/atlas.cjs#L191) computes the finite queue in JavaScript, emits the trace as coordinates and writes the final loss count as a literal. The next study simulates arrival and service events in JavaScript. An author editing the arrival label in the exported .dd cannot recompute either experiment. [The TCP study](../gallery/rs1/atlas.cjs#L298) chooses the acknowledgment and the received list separately. An edit to one can leave the other stale.

Of 324 resolved cases, 20 use a native drag across six topics. Another 110 topics have multiple cases but no native drag. Four have a single case. [The UI](../gallery/rs1/atlas-ui.js#L62) switches cases and uses topic-specific screen coordinates for selection. This is appropriate for browsing preset illustrations. It limits reuse as independent experiments. A file can reproduce the selected picture exactly while losing the relationship the reader wanted to explore.

Start with the finite queue. Use a bounded recurrence to derive loss, occupancy and trace from one input. Export a file and change arrivals per slot from two to one to three. With service first, capacity six and seven arrival slots, expected cumulative losses are 2, 0 and 9. Verify both observations and the marked overflow events. Apply the same mechanism to an unrelated state sequence. Keep expensive statistical sampling outside pointer events and declare which datasets are frozen. Do not introduce a queue drawing opcode.

## 2. Remove repeated drawing instructions at the library boundary

[The atlas header](../gallery/rs1/atlas.cjs#L75) and [identity series](../gallery/rs1/series.cjs#L40) emit two almost identical definitions of a directed link. They differ in head geometry. Across 94 topics, 248 sources carry 38,704 bytes of link definitions in 386,125 source bytes. This is a gross upper bound before adding any library calls. Compression, compiled SVG size and model token cost are separate measurements.

Reuse one directed connector with explicit endpoints, head size and a short-segment rule. Test horizontal, diagonal, reversed, short and coincident endpoints across protocols and mechanical sketches. Preserve the existing head shapes when replacing approved drawings. [Rig](../sdk/examples/assets/rig.dd#L15) already supplies a dimension, a two-ended span and an applied vector with a shrinking head. [Notation](../sdk/examples/assets/notation.dd#L70) trims a path between sites. They encode different visual meanings. A force starts at its application point. A dimension measures between projections. A change to a scale must preserve both meanings.

Keep lesson names out of compiler dispatch. [The legacy proof adapter](../sdk/lab-proof.cjs#L2) accepts exactly two named lessons. [Spectrum compatibility](../sdk/prior-spectrum.cjs) already separates historical input from new composition. Preserve revision fixtures for both paths. Domain mathematics such as integration can earn a reusable module. New experiments should supply their own geometry, initial conditions, labels and annotations as editable sources. Require a second example with different geometry before adding a new named operation.

## 3. Make discovery return callable examples

At the baseline, `node sdk/ddraw.cjs assets hardware water` returned `hardware)` and `water)`. [The generator](../sdk/scripts/scene-library.mjs#L8) obtains the opening parenthesis by replacing the first comma. Zero-argument declarations have no comma. The public SDK accepted both actual calls. Include a zero-argument check in catalog generation and compile representative snippets from the advertised signatures.

```text
scene(300,200,1)
load(hardware,water)
H=hardware()
W=water()
rect(0,0,100,100,H.metal)
rect(100,0,100,100,W.body)
```

## 4. Teach dependencies before abbreviations

I replayed each first and edited input under [gallery/trials](../gallery/trials) through `sdk.generateDiagram(source,{format:'interactive-svg'})`. Terra compiled six of six. Luna compiled two. Its saved repair compiled four. The guided examples compiled six. These are matched originals and edits across three exercises. They are correlated examples, not independent samples of model reliability.

- A hidden target triggered `Show the target T`. Show the controlled point and make its position depend on the independent variable. A visible but constant point still fails the teaching goal.
- An inline list triggered `Expected a declared list`. Declare data once, then iterate with a separate cursor. In the prefix sum attempt the accumulated value was also used as the list index. For inputs 3, 1, 2 the sum must follow 0, 3, 4, 6.
- A repair triggered `Unknown style .tint`. Declare the swatch or choose a built-in role. Include an example of a valid replacement in diagnostics.

Run [the transfer check](../gallery/test-guide-transfer.cjs) for full sampling, recovery and browser gestures. Its expected rejection assertions require revision if syntax deliberately expands. This audit replayed compilation only. For new evidence freeze unfamiliar briefs, separate edits from originals and measure total assistance, rendering, correction cost and independent physical accuracy. [Earlier command-cost results](AUTHOR-COST.md) cover predefined searches and substitutions.

## Reproduce the baseline counts

Run at the repository root on the baseline revision. The first field of each row identifies the atlas topic. Source counts include repeated cases, with no trailing newline added by the exporter.

```js
const { conventions, series } = require('./gallery/rs1/series.cjs')
const atlas = require('./gallery/rs1/atlas.cjs')
const measure = require('./sdk/typeset.cjs')
const notation = conventions[0], identities = series(notation, measure)
const cases = []
for (let id = 1; id <= 120; id++) {
  let count = 1
  for (let j = 0; j < count; j++) {
    const row = atlas(id, j, notation, measure, identities)
    count = row.count
    const source = row.source
    const link = source.match(/asset\(link,[\s\S]*?\nend\(\)\n/)?.[0] || ''
    cases.push({ id, count, source, link, drag: source.includes('drag(') })
  }
}
for (const subset of [cases, cases.filter(x => x.link), cases.filter(x => x.drag),
                      cases.filter(x => x.count > 1 && !x.drag), cases.filter(x => x.count === 1)]) {
  const bytes = key => subset.reduce((sum, x) => sum + Buffer.byteLength(x[key]), 0)
  console.log(subset.length, new Set(subset.map(x => x.id)).size, bytes('source'), bytes('link'))
}
```

## Follow-up measurement

During this audit the checkout adopted [shared link definitions](../sdk/examples/assets/links.dd). Repeating the source census immediately after that isolated gallery change yielded 350,647 bytes and zero inline link definitions. The net reduction was 35,478 bytes (9.2%) across the 324 topic sources. This measures the authoring text only. The new library is shared and the measurement excludes it. The CLI then advertised both zero-argument signatures correctly. The case-selection and simulation recommendations above remain independent of those changes.

## Implementation and remaining limits

After moving the finite queue into [queue.dd](../gallery/rs1/queue.dd), the exported source derives both queue occupancy and losses from the same recurrence. Service precedes arrivals. Dragging selects a time and the loss count covers the entire trace. The atlas supplies initial rates. Across the 120 topics, seven now have native drag and 109 depend on the host for case selection without a native handle. The other four have a single case. The separate M/M/1 integration still runs at authoring time.

The first notation now totals 347,517 bytes over 324 cases. Compare to 386,125 at baseline. This counts UTF-8 bytes before compression, excluding library bodies. To compare, run `node gallery/experiments/compare.cjs /tmp/ddraw-baseline.json --save` with the baseline atlas and then run the same command without --save on the new atlas. Copy the comparison script into the baseline checkout if absent. Eight topics had short connector heads reduced to fit their shafts. Four more changed their actual drawing instructions. Other static SVG hashes matched across three notation conventions.

The opt-in glyph check compares identical source with and without sharing. The current IPv4 study shrinks from 376,114 bytes to 72,324 in static SVG. The live export shrinks from 492,821 to 189,031 bytes. This is a size measurement, not a frame-rate benchmark. Run `node gallery/experiments/glyph-check.cjs` to check pixel equality of six static poster pairs in Chromium at 1200 by 680. Dynamic poses and other engines are outside that pixel test.
