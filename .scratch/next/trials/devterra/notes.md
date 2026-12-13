# D31–D60 author trial

Scope: compact .dd sources for the initial briefs. Sources are best-effort sketches; a successful trial means the CLI rendered the source, not that every requested detail or visual quality was verified. No browser review was performed.

First trial: 11 of 14 nonempty sources rendered; D36 and D38 referenced points before definition, and D47 used numeric point labels, which the grammar rejected. The fix map corrects these; second trial: 14 of 14 nonempty sources rendered. The 16 empty entries were passed through the trial and produced `Unknown registered diagram:` (14) or `Unknown generation mode or format` (D33, D55). Those diagnostics describe empty inputs, not evidence that every underlying request is impossible by another SDK route.

Approximations and gaps in rendered drawings:
- D31 uses an arc drag instead of a direction slider; it has generic point labels.
- D32 omits equal-angle marks and labels.
- D34 has no physical units or force label.
- D36 lacks a labeled projection axis and physical labels; animation interpolation was not independently inspected.
- D37 uses rounded coordinates and omits angle/index annotations.
- D38 uses an on-beam drag instead of a slider and omits mass labels and a numeric center-of-mass readout.
- D39 is a schematic line rather than a block and spring, with no numerical force label.
- D40 uses fixed geometric arrow scales and omits physical magnitude annotations.
- D43, D46 and D49 show topology with point labels rather than styled graph nodes.
- D47 spells divisor labels as words because numeric label identifiers were rejected.
- D56 shows the exact fitted line and observations; residuals are zero and axis titles are omitted.
- D58 shows stems for the PMF, without probability annotations or explicit toss labels.

Empty: D33, D35, D41, D42, D44, D45, D48, D50–D55, D57, D59 and D60. The inspected compact grammar did not establish the requested combination of physical annotations, graph features, statistical charts, multiple panels, brush/count reporting, or timed holds. These entries are left empty rather than presenting incomplete behavior as full support.

Discovery and validation calls (working directory d-draw unless indicated):
- Read D31–D60 from `output/cycle/dev.json`; listed and read the packaged math-diagrams skill, guide and drawings reference.
- From `output/v2/extracted/sdk`: `node generate-cli.cjs capabilities --brief`.
- `source ../.ddraw-import/env.sh; node checks/author-trial.cjs output/v2/extracted/sdk output/cycle/dev.json output/cycle/devterra/first.json output/cycle/devterra/first`
- `source ../.ddraw-import/env.sh; node checks/author-trial.cjs output/v2/extracted/sdk output/cycle/dev.json output/cycle/devterra/fix.json output/cycle/devterra/fix`
