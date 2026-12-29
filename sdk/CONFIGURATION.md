# Design profiles, version 1

A diagram specification describes mathematics. A design profile describes presentation and interaction preferences. Keep the two separate. Both generation modes consume the same resolved profile. The defaults live in `profiles.cjs`; do not maintain a second set of defaults in agent instructions.

## Inheritance

`resolveProfile(...layers)` validates and deep-merges JSON objects without mutating its inputs. `generateDiagram` applies the engine defaults, optional `profile`, `profiles.application`, `profiles.project`, `profiles.illustration`, then explicit `theme` and `posterQuality` options. Missing fields inherit. Unknown keys, invalid types, unsupported versions and out-of-range values are errors. Ink and paper must meet a contrast ratio of 4.5 in both themes. Context opacity must be at least unrelated-object opacity.

```js
const {generateDiagram} = require('./generation.cjs');
const spec = require('./examples/projection.json');
const result = generateDiagram(spec, {
  mode: 'compiled',
  profiles: {
    application: require('./examples/profile-technical.json'),
    project: {theme: 'dark', precision: {lengths: 2}},
    illustration: {grid: 'never'}
  }
});
```

The result has a `profileHash`, a SHA-256 digest of the canonical resolved profile. Recompiling the same unchanged specification with a new profile changes presentation without an AI call. Retain the original specification and profile separately. Do not recover specifications by guessing from rendered SVG.

## Settings

| Path | Accepted values and behavior |
| --- | --- |
| `version` | `1`. |
| `theme` | `light`, `dark`, or `auto`. For a deterministic SVG, resolve `auto` with the host's `hostTheme` option. Without that option the compiler reports a light fallback. The exported SVG has a fixed resolved theme. |
| `palette.light`, `palette.dark` | `primary`, `secondary`, `tertiary`, `quaternary`, `warning`, `ink`, `paper`, `muted`, `grid`. Each value is a six-digit hex color. |
| `typography.text`, `typography.math` | `serif`, `sans`, `mono`; math also accepts `default`. These select the browser text font for the retained renderer. Original MathJax outlines remain fixed. Readout fonts can change. |
| `typography.scale` | 0.85–1.15. |
| `grid`, `axes`, `ticks` | `auto`, `always`, `never`. Applies to the coordinate-aware declarative families. Curves and Cartesian constructions start with arrowed axes. Grid and numbering require `always`. Projections omit axes by default. |
| `geometry.strokeScale` | 0.65–1.6. Scales strokes, not coordinates. |
| `geometry.pointScale` | 0.7–1.5. Scales point markers, not mathematical circle radii. |
| `geometry.dashScale` | 0.6–1.8. |
| `vectors.arrowhead`, `vectors.arrowSize` | `open`, `filled`, `none`; size 6–15. Applies to the declarative projection's vectors. |
| `precision.coordinates`, `.lengths`, `.slopes`, `.areas`, `.angles` | Integers 0–4. A quantity uses its relevant precision only. Explicit curve readout precision overrides the default. Formatting never rounds the underlying geometry. |
| `precision.integers` | `0`. Discrete counts remain integers. |
| `interaction.snapping` | `auto`/`always` enable declared anchors; `never` disables them. The compiler does not invent mathematical anchors. Alt bypasses snapping. |
| `interaction.zoom` | Boolean. |
| `interaction.minZoom` | Optional number from 0.5 to 1. The default 1 keeps the opening framing as the minimum. The maximum remains 4. Set an explicit value to override the gallery preference. |
| `interaction.hover` | Boolean. Disables passive pointer feedback when false; keyboard and active manipulation remain available. |
| `interaction.focus` | `progressive`, `local`, `off`. Controls semantic emphasis and dimming. |
| `interaction.dimWhileDragging` | Must be `false`. Dragging preserves normal artwork opacity. |
| `animation.appearMs`, `.disappearMs` | Integer 0–350 ms. |
| `animation.captionOutMs`, `.captionInMs` | Integer 0–250 ms. Captions share a slot; the old caption finishes fading before the replacement. |
| `animation.labelMs` | Integer 0–350 ms, default 160. Placement eases independently of the mathematical point. Zero or reduced motion disables the transition. |
| `animation.focusDelayMs`, `.linkedFocusDelayMs` | Integer 0–1000 ms. |
| `animation.focusMs` | Integer 0–400 ms. |
| `animation.unrelatedOpacity`, `.contextOpacity` | 0.3–1 and 0.5–1, respectively. |
| `animation.reducedMotion` | `system` or `always`. |
| `rendering.posterQuality` | `full` or `preview` for native exports. The full-resolution native static export remains available. |
| `rendering.curveSamples` | Integer 128–1024 for data-only curve studies. |

Values not relevant to a mathematical family have no visual effect. For example, an area precision setting has no effect on a diagram without an area quantity. Do not force a coordinate grid on a non-coordinate construction.

## Validate settings

Use [the JSON Schema](profile.schema.json) for editor completion. Run `node generate-cli.cjs check-profile examples/profile-technical.json` for full validation, including contrast, opacity ordering and inherited defaults. This command reads one or more bare profile objects, in order. The `generate` and `context` commands expect an options wrapper such as `examples/settings-technical.json`. To print the current schema, run `node generate-cli.cjs schema`.

## Coverage and limitations

- Curves, projections, construction graphs and sphere sections use the applicable profile settings. Their mathematical transforms stay equal-scale.
- The 24 retained legacy recipes use shared colors, text styles, stroke/point/dash scales, interaction settings and animations. Their existing coordinate topology, arrow constructions and readout precision stay locked. Use an appropriate declarative specification or direct authoring for exceptions.
- The original triangle, vector, secant and sphere recipes share the portable host. They accept role colors, geometry scales, interaction settings, readout styles and timing where applicable. Precision and the MathJax outlines stay fixed. See [Engine](ENGINE.md) for details.
- A direct author reads the resolved profile and implements its applicable settings in the authored SVG. The validator checks profile identity, XML and JavaScript syntax, not visual conformance, mathematical correctness or arbitrary script safety. Browser and invariant tests remain necessary.

Changing a profile must not change constraints, mathematical parameters, equal-axis geometry or the meaning of annotations. The profile does not select arbitrary vector fonts or enforce an arbitrary canvas aspect ratio. A font that needs vector glyphs requires a compatible typesetting backend; do not promise a CSS substitution.

## Configurable alternatives and coverage

Select `variant: "configured"` for the registered IDs `triangle`, `vector`, `secant`, and `sphere` to compile the corresponding data specification. The default retains the historical renderer and composition. The configurable alternatives use the shared renderer and support the complete applicable profile. They are not pixel-identical replacements.

`profileCoverage` lists changed settings in `applied`, `notApplicable` and `unsupported`. A vector arrowhead setting is irrelevant to a construction without vectors. Poster resolution settings for an old mesh are irrelevant to the new wire section. Unsupported settings cause a structured error or a direct-authoring request in auto mode.
