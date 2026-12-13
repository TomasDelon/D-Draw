# Four-trial binomial distribution

## Exact brief

> Create one interactive illustration of the binomial mass function for n=4. Vary p in [0,1] by dragging the expected value marker horizontally on the chart, or with arrow keys. Show the five probabilities and the mean as fixed precision values.

## Choice of route

I read the distributed authoring skill and its direct SVG and integration references. I used the public CLI to inspect capabilities and resolve the default light profile. The registered `binomial` poster has outcomes 0 through 12 and a separate probability axis. The integration guide describes preset controls for this family. None of the four configurable compiler families describes a discrete probability chart with an editable mean. I chose direct SVG and used the public inversion example for the local interaction pattern.

The starting distribution is symmetric at p = 0.50. A fixed scale keeps a mass of 1.0000 in view at both endpoints. The green marker sits on the outcome axis at 4p. It also serves as the slider, so there is no separate control. No custom zoom is needed to compare the five outcomes on a common scale.

## Model and interaction

- Store p as an integer count of hundredths. The 101 states include 0 and 1. Dragging snaps to the nearest hundredth so the entire chart is reproducible from the displayed p.
- Use coefficients 1, 4, 6, 4, 1 and the unrounded probabilities to set bar heights. Display four decimals per mass and two for p and the mean. Independent rounding can make the displayed masses sum to a little more or less than one.
- Tab focuses the point. Arrows move p by 0.01. Shift + arrow or Page Up/Down moves by 0.10. Home and End reach the endpoints. Escape restores p = 0.50. Each completed drag counts as one undo step.
- The viewBox is 584 by 446. Bar centers are at x = 100 + 100k. The baseline is y = 340 and a unit of probability is 224 units high. The marker center is (100 + 400p, 340).
- Selectors are `#bin-bar-0` through `#bin-bar-4`, `#bin-prob-0` through `#bin-prob-4`, `#bin-mean`, `#bin-p` and `#bin-marker`. The root `#bin-four` exposes `mathDiagram.snapshot()`, `reset()`, `undo()`, `redo()` and `exportSVG()`.

## Attempts and issues

1. Generated the registered poster as a suitability check. Its trial count and controls did not match the brief.
2. The first direct drawing passed CLI acceptance, all 101 keyboard states, mouse interaction and browser export. Visual inspection at 320 pixels showed the vertical-axis heading crowded the 1.0000 label at p = 0.
3. Raised the heading and shortened the caption. Additional Chromium touch emulation revealed a browser pan canceling horizontal movement. The optional `static-subset` validator rejected `aria-labelledby` and then `paint-order` in the script-free copy, although Chromium displayed it.
4. Prevented native panning only when touch starts on the marker. Kept the title and description in static exports and removed interactive or unsupported presentation attributes from the copy. Reran the full checks below.

## Final checks

From the SDK root, the commands below used Node 22.22.1, the available Python runtime and the existing Playwright Chromium. Files under `output` are scratch evidence for this run.

```sh
B=benchmarks/qualification/binomial
O=output/qualification/binomial
node generate-cli.cjs capabilities
node generate-cli.cjs context
node generate-cli.cjs generate binomial "$O/registered.svg"
node generate-cli.cjs accept "$B/authored.svg" "$B/manifest.json" "$O/verified.svg"
cmp "$B/authored.svg" "$O/verified.svg"
node "$O/qa.cjs"
node "$O/touch.cjs"
node generate-cli.cjs static-subset "$O/export.svg"
```

- The final direct SVG passed structural and syntax validation with zero review warnings. The accepted file was byte-identical. The static export passed the static subset with zero scripts. Profile conformance remains an author declaration.
- Checked probabilities against four successive independent Bernoulli convolutions for all 101 states. Verified per-bar height and position, formatted labels, weighted mean, marker position and slider state. The keyboard sweep reached both endpoints.
- Verified mouse movement, vertical displacement during drag, clamping, undo and redo, Tab focus, keyboard shortcuts, no-script artwork and static export. No page, console or request errors appeared in the desktop run.
- Inspected final Chromium screenshots at 876 by 669 (p = 0.50 and 1), 320 by 320 (p = 0 and 0.25) and 584 by 446 (static export at p = 0.25). The five labels and mean were legible and separated. Emulated touch at 390 by 450 confirmed dragging and rollback on cancellation.
- Testing covered standalone Chromium and emulated touch. Physical devices, other browsers and specific embedding hosts were outside this run.
