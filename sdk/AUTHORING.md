# Author a single illustration

Save editable D Draw source in a `.dd` file. Run `ddraw find "gravity"` to locate a related construction. Use `ddraw start lab-pendulum-forces gravity.dd` to obtain the complete file or write one directly. Compile with `ddraw draw gravity.dd gravity.svg interactive`. Start two related files with the same initial conditions before assembling a [handout](SHEETS.md).

For a custom drawing see [scene composition](skills/math-diagrams/references/scenes.md) and [calculations](skills/math-diagrams/references/programs.md). Use `ddraw assets rig` for names and attachment points. Keep the visual relationship and its computation together.

## Earlier recipes and JSON inputs

Use the remainder of this guide when maintaining data-only recipe integrations. `listDiagrams()` gives IDs, titles and available presets. The restrictions below describe that interface.

If the desired construction is a supported new curve study, provide a data-only JSON specification. This is the entire mathematical authoring surface for a tangent example:

```json
{
  "id": "parabola-tangent",
  "title": "Tangent to a parabola",
  "curve": {"type":"polynomial","coefficients":[0,0,0.5],"label":"f(x) = x²/2"},
  "viewport": {"x":[-2.5,2.5],"y":[-0.8,3.4]},
  "points": [{"id":"P","x":{"min":-2,"max":2,"initial":0.8},"snap":[-1,0,1]}],
  "constructions": [{"type":"tangent","at":"P"}],
  "readouts": [{"kind":"slope","point":"P","label":"m","decimals":2}]
}
```

## Contract

- IDs: short unique ASCII identifiers, beginning with a letter. Labels: plain text, never raw markup. Curve types: `polynomial` with ascending coefficients (degree at most 6), `sin`, `cos` with optional amplitude, frequency, phase and offset. A curve label is required.
- Viewport: increasing numeric `x` and `y` intervals. Points declare their actual continuous `x.min`, `x.max` and `x.initial` domain and optional in-range `snap` anchors. The compiler conservatively verifies that the full point domain remains in the plot.
- Constructions: `tangent` and `normal` specify `at` a point ID. `secant` specifies distinct `from` and `to` point IDs. The secant implementation computes a stable divided difference, with its continuous derivative extension at coincident coordinates. In a teaching brief, identify this value as a limit when the coordinates coincide.
- Readouts: `x`, `y`, `slope` specify `point`; `gap`, `secantSlope` specify the zero-based secant construction index. `label` is required. Precision is fixed (0–4 decimals; otherwise inherited from the profile). The compiler derives conservative numerical ranges and reserves width accordingly. Underlying geometry is not rounded.
- Optional semantic colors: `ink`, `primary`, `secondary`, `tertiary`, `quaternary`, `warning`. Legacy aliases remain supported.
- No UI markup, event listeners, arbitrary expressions, network calls or CSS in a specification. Equal coordinate scaling preserves Euclidean angles. The engine clips the paths and lines, positions fixed labels, handles direct dragging, hover, undo, focus and export.

Use `examples/cubic-tangent.json` and `examples/sine-secant.json` as executable references. For graph constructions and sphere sections, see [CONSTRUCTIONS.md](CONSTRUCTIONS.md). For other mathematical families, use an exact registered recipe or direct SVG authoring. Do not silently substitute a visually similar but mathematically different construction.

## Version 1 specification and profiles

For new data specifications, include `schemaVersion: 1` and `kind: 'curve'`. The old curve shape remains compatible. New projection specifications use `kind: 'projection'`; see `examples/projection.json`. Use semantic names `primary`, `secondary`, `tertiary`, `quaternary`, `warning` or `ink`; older color names still resolve to their semantic slots. Keep actual colors in the profile. A readout may omit `decimals` to inherit the quantity's precision, or specify an integer from 0 to 4. The compiler keeps raw mathematical values independent of display rounding.

For a construction outside the supported families, see `DUAL-MODE.md`. Do not add compiler primitives solely to force a one-off direct illustration through the data model.
