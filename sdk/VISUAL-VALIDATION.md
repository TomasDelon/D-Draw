# Optional reviewed-SVG layout audit

`auditSVG` can sample label layout alongside its existing mathematical and host
checks. It is a QA heuristic, not a proof of visual quality, mathematical
correctness or script safety. Review the SVG and its script first. The explicit
`reviewed: true` gate remains required; no caller-supplied JavaScript is evaluated
as an audit expression. Python Playwright and the selected browser must be installed.

```js
const { auditSVG } = require('./audit.cjs');
const report = auditSVG(reviewedSVG, {
  reviewed: true,
  checks: [{ name: 'area', left: { path: ['area'] }, right: 12 }],
  presets: ['wide'],
  visual: {
    selectors: ['[data-label-id]'],
    excludeSelectors: ['.decorative-label'],
    allowOverlaps: [['#numerator', '#fraction']],
    maxElements: 128,
    maxStates: 32,
    minOverlapRatio: 0.2,
    minOverlapArea: 4,
    viewportTolerance: 1
  },
  failOnVisualWarnings: false
});
```

Omit `visual` to preserve the existing audit behavior and output shape. `{}`
enables the defaults above (with empty exclusions and allowlist). Only explicitly
marked `[data-label-id]` elements qualify by default; arbitrary text intersections
are not automatically defects. Use selectors to choose independent semantic
labels in other artwork. A label can be a text tree or a group of text/path/use
artwork, including MathJax paths. Ancestor/descendant candidates are never compared
with each other. Choose whole labels rather than individual glyphs.

Selectors accept a bounded CSS subset: tag, ID, class and attribute presence or
exact equality, compounds, descendants and `>` children. Names use ASCII letters,
digits, underscore and hyphen (initial letters/underscore); quoted attribute values
also accept spaces. No wildcards, comma lists, pseudo selectors or escapes. Pass
multiple selectors as separate array entries. Each selector is at most 140
characters; selection and exclusion lists have at most 16 entries, the nonempty
selection list defaults to `[data-label-id]`, and the allowlist has at most 64
unordered selector pairs. Exclusions apply to matching elements and descendants;
allowlist selectors match the two candidate elements themselves.

Numeric options must be finite. `maxElements` is an integer from 1–256 (default
128), `maxStates` an integer from 1–128 (default 32), `minOverlapRatio` is 0–1,
`minOverlapArea` is 0–10000 square CSS pixels, and `viewportTolerance` is 0–100 CSS
pixels. Unknown options, invalid types and unsupported selectors are rejected.
There is a fixed 20000-descendant DOM budget and a 1500 ms cooperative budget per
visual sample. Each sample records at most 512 overlaps; reaching a further
qualifying overlap reports `not-run` with an evidence-budget reason.
The existing `timeoutMs` (3000–120000, default 30000) bounds the
browser process, including layout work. As before, browser launch or process
timeout failures throw; they cannot produce a passed visual result.

Evidence is separate from `assertions` in `report.visual`:

- `samples` identify the existing `sampleIndex`, action and snapshot state. Sampling
  follows initial load, presets, reset and gesture steps; it does not explore new
  states or wait for animations to settle.
- Each sample includes the SVG viewport and qualifying `labels`: index, semantic
  ID, generated selector when available, matched input selectors, and
  `{x, y, width, height}` boxes. Indices uniquely reference candidates even when
  semantic IDs are repeated or a generated selector is unavailable.
- `offCanvas` references a label index and distances outside each viewport edge.
- `overlaps` references two indices and records intersection `area`, `ratio`
  (intersection divided by the smaller label box area), and `allowed`. Both
  configured thresholds must be met and area must be positive.
- `warnings` reference samples and findings; allowlisted overlaps remain evidence
  but do not warn. `failOnVisualWarnings: true` makes any visual warning fail the
  overall audit; the default leaves the existing pass decision unchanged.

Status is `passed` only when at least one label was checked and no warnings or
coverage limits occurred. It is `warnings` for completed samples with findings,
`not-applicable` when no visible labels qualify, and `not-run` when a DOM,
candidate, time or state budget prevents completion. Individual skipped samples
include a reason; `skippedStates` counts states beyond the cap. A `not-run`
aggregate may still contain evidence and warnings from completed work. The
fail-on-warnings option does not fail skipped or inapplicable checks: CI requiring
coverage must also inspect status. An unavailable browser throws, so callers
recording a skip should explicitly label it `not-run`, never `passed`.

Boxes use transformed browser geometry in the SVG document's screen CSS pixels,
including group transforms, nested SVGs and viewBox scaling. Group boxes union
rendered text/path/use leaves, ignoring zero-sized, nonfinite, hidden,
transparent and definition-only artwork. `aria-hidden` does not mean visually
hidden and is deliberately retained. Viewport tests use the root SVG viewport,
including letterboxing, rather than treating viewBox coordinates as pixels.

Axis-aligned rectangles can overestimate rotated glyphs or sparse path groups.
Filters, masks, clipping, strokes, occlusion, complex paint servers and nested
viewport clipping are not pixel coverage tests. Fully clipped but geometrically
present artwork can still qualify. Rectangular overlap can be intentional (for
example fractions or annotations); inspect evidence and use explicit exclusions
or allowlists. Missing labels, typography, contrast, collisions with edges or
geometry, and unsampled states need separate review. No remote resources are
loaded: the existing offline browser and request blocking remain in effect.

Run the focused suite with `PYTHON=/path/to/playwright/python node
sdk/test-audit-visual.cjs`. `MD_BROWSER` selects chromium (default), firefox or
webkit. Missing browser dependencies are explicitly printed as `SKIP`; tests do
not claim that skipped browser checks passed.
