# Reusing a measured position in another drawing

Run this example from the repository root. The helper emits editable scene
source and checks the first frame with the SDK before returning it.

```js
const {anchors,compose}=require('./scripts/compose-dd.cjs')
const beam=anchors(
  'truss();A(0,0);B(6,0);C(3,4);pin(A);roller(B);bar(A,C);bar(B,C);bar(A,B);load(C,0,-8)',
  {origin:[80,160],scale:20,up:true}
)
const {source}=compose({ink:'#86c9ff',items:[
  {at:beam.get('A'),vector:beam.data.reactions.A,scale:12},
  {at:[109,105],tex:'R_A'}
]})
console.log(source)
```

The position scale is 20 scene units per length unit. The arrow scale is
12 scene units per force unit. The signed vertical reaction is +4, so
the arrow extends 48 units upward from the support.

## Coordinates

`anchors(source, options)` samples once at `phase` (default 0). Use `get(name)`
for a scene asset anchor or observed point, a graph node, a flat model point
or a schematic site. Missing points and unsupported projections fail. The
default transform is identity. Set `origin` in scene units, positive `scale`
and `up:true` for Cartesian input. Graph layouts already use screen coordinates.
`local([x,y])` applies the inverse transform. `data` contains the original
observations with the solver's units. The author supplies the physical
interpretation, including conversions between units.

Re-run the helper after changing a source. The generated scene contains
sampled coordinates. For a live dependency within one program, use the
connected model operations illustrated in `sdk/test-connected.cjs`.

## Appearance

`compose` accepts 1–128 items on a 320 × 220 canvas by default. Override
`width`, `height`, `ink` (six-digit hex, default white), and `em` (default
16, maximum 120). A shared optional `clip:[x,y,width,height]` crops all
items. An item inherits ink and size unless it overrides them. Give an
`at:[x,y]` position and exactly one of the following.

- `vector:[u,v]` starts at the anchor, with positive vertical pointing up.
  Scale defaults to one. The rig library contracts short arrowheads.
- `text:'Force'` and `tex:'F_y'` share the MathJax outline path. The anchor
  is the horizontal center on the first baseline. Use newline for up to
  six lines and TeX for special symbols. Labels are limited to 512 characters
  in total and each line must fit the SDK's 256-character TeX limit.
  Quotes are unsupported. Unsupported glyphs and invalid formulas fail
  unless the author explicitly requests `fallback:'?'`. Inspect `warnings`
  for every replacement.
- `reading:{from:0,to:4,whole:1,places:2}` shows a linear one-second ramp.
  Omit `to` for a constant. The last two parameters default to 1 and 2.
  Allow at most nine digits. Overflow produces an ellipsis.

## Editing and verification

`edit(source,patch)` returns the edited source on success. A rejected
numeric edit returns the compiler message, remedy and half-open ranges
in UTF-16 offsets for the requested fields. Ambiguous repeated calls
return all matches. Choose the zero-based occurrence after inspection.
A stale hash has no trustworthy range. Inspect the current revision again.

Run `node checks/source-composition.cjs`. Set `DDRAW_SDK` to an absolute
unpacked package directory to test a different SDK. The check transfers two
loads to vector fields and two curve ordinates into circuit calculations,
compares glyph paths and baselines across three formats, rebuilds revisions
and recompiles corrected edits. The helper lives in the repository. The
resulting .dd file runs with the existing offline compiler.

## Before extracting a shared asset

Keep a new shape local to its source until two programs with different
teaching goals need the same geometry or computation. Try the existing
[asset catalog](../sdk/examples/assets/catalog.json) first. Preserve the
two programs and identify what changes between them. A parameter change
in a single experiment is insufficient for review.

For instance, a falling crystal in a flame and a column of grains share
this minimal source.

```text
scene(320,240,1)
load(grain)
grain(55,40,30,2,1)
```

All five arguments are required. The center is in scene units, rotation
in degrees, scale positive, and opacity between zero and one. The asset
draws a single crystal. Authors supply its trajectory and contact events.
Likewise, a spoon used for deposition exposes the bowl and tip independently
for measuring a lever arm. Its transform has the same five arguments.
Neither asset needs an extra instruction in the compiler.

Run `node checks/asset-transfer.cjs` to check catalog guidance and distinct
consumers. Review the teaching goals separately. The source inspection
counts library imports, which cannot establish the purpose of an example.
