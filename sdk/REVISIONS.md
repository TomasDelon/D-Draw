# Reproducible compiled revisions

A revision preserves the mathematical input and generation options together with a digest of the actual output. The SVG stays independently usable. Keep the JSON manifest beside it for subsequent authoring, review and reproduction.

## CLI workflow

```sh
math-diagrams revision-create examples/cubic-tangent.json first.svg first.json
math-diagrams revision-edit first.json patch.json second.svg second.json
math-diagrams revision-verify second.json second.svg
math-diagrams revision-rebuild second.json reproduced.svg
```

For example, `patch.json` can be:

```json
[
  {"op":"replace","path":"/input/points/0/x/initial","value":1.2},
  {"op":"add","path":"/options/theme","value":"dark"}
]
```

Use the existing generation settings file as the optional fourth argument to `revision-create`. The output extension must match the requested format. Revision commands require new output files: earlier revisions cannot be overwritten by accident. The `add`, `remove` and `replace` operations follow JSON Pointer paths rooted at `/input` or `/options`; arrays support indices and `-` for appending. The compiler validates the complete updated specification and options before creating a new output.

## Programmatic interface

```js
const {createRevision, reviseRevision, verifyRevision, rebuildRevision} = require('math-diagrams-single/revision');
const first = createRevision('vector', {format:'interactive-svg'});
const second = reviseRevision(first.manifest, [
  {op:'add', path:'/options/theme', value:'dark'}
]);
verifyRevision(second.manifest, second.artifact);
const same = rebuildRevision(second.manifest);
```

`artifact` is the actual UTF-8 output string: interactive SVG, static SVG, inline ES module or HTML. The manifest contains the schema and SDK versions, parent revision ID, original source, canonical source SHA-256, output metadata and SHA-256, and revision ID. Identical normalized source, generation result and parent produce the same revision ID. An unchanged patch is rejected. Revisions never mutate their input objects.

The manifest is an integrity record, not a signature, mathematical proof or guarantee of author identity. Rebuilding requires the recorded SDK version and must reproduce the recorded output bytes. A different build or environment may fail that check even with the same version. Review the rendered result as before.

This first API performs a full deterministic recompilation after each edit. It does not yet extract reusable subdiagrams, patch a mounted diagram's live state, or incrementally compile only changed geometry. Direct SVG authoring remains independent and uses the existing direct submission and validation route. The revision format is versioned to allow those capabilities to be introduced explicitly.
