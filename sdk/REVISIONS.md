# Reproducible revisions

A revision preserves the mathematical input and generation options together with a digest of the actual output. The SVG stays independently usable. Keep the JSON manifest beside it for subsequent authoring, review and reproduction.

## CLI workflow

```sh
math-diagrams revision-create examples/cubic-tangent.json first.svg first.json
math-diagrams revision-edit first.json patch.json second.svg second.json
math-diagrams revision-verify second.json second.svg
math-diagrams revision-rebuild second.json reproduced.svg
```

Save this edit as `patch.json`.

```json
[
  {"op":"replace","path":"/input/points/0/x/initial","value":1.2},
  {"op":"add","path":"/options/theme","value":"dark"}
]
```

Use the existing generation settings file as the optional fourth argument to `revision-create`. The output extension must match the requested format. Revision commands require new output paths to protect earlier files. The `add`, `remove` and `replace` operations follow JSON Pointer paths rooted at `/input` or `/options`; arrays support indices and `-` for appending. The compiler validates the complete updated specification and options before creating a new output.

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

`artifact` contains the UTF-8 output. Compiled figures support interactive SVG, static SVG, inline ES modules and HTML. Hybrid figures support interactive and static SVG. The manifest contains the schema and SDK versions, parent revision ID, original source, canonical source SHA-256, output metadata and SHA-256, and revision ID. Identical normalized source, generation result and parent produce the same revision ID. An unchanged patch is rejected. Revisions never mutate their input objects.

The manifest checks integrity. Verifying authorship and mathematical accuracy requires separate review. Rebuilding must reproduce the recorded output bytes. SDK 1.3.1 accepts 1.3.0 and 1.3.0-dev.0 manifests and preserves the original digest on rebuild. New edits record version 1.3.1. Other versions require explicit migration. A different build or environment may fail that check even with the same version. Review the rendered result as before.

## Selective compilation

For linked geometric figures, [extract a component](COMPONENTS.md) and bind its inputs in a new construction. Within a live figure the [evaluator](INCREMENTAL.md) reuses unchanged geometry. Editing the construction specification compiles that graph again.

For [hybrid SVGs](HYBRID.md), pass the same session to successive builds. The base and each static layer have separate cache entries. A placement change only reassembles the result. A change to one source rebuilds that source. Profile and theme changes invalidate affected entries. A hand-authored inset must still match the requested profile and theme.

```js
const sdk = require('math-diagrams-single');
const session = sdk.createBuildSession();
const input = {schemaVersion:1, kind:'composition', base:'vector',
  layers:[{input:'triangle', x:8, y:8, width:90, height:54}]};
const a = sdk.createRevision(input, {}, session);
const b = sdk.reviseRevision(a.manifest, [
  {op:'replace', path:'/input/layers/0/x', value:16}
], session);
console.log(session.stats()); // Two misses followed by two hits
sdk.verifyRevision(b.manifest, b.artifact);
```

Each session retains at most 64 entries and 16 MiB of serialized results by default. Set `maxEntries` and `maxBytes` in `createBuildSession` or call `clear()` to discard cached values. Only successful generations enter the cache. A fresh process starts empty. Rebuild always runs without the session cache and checks the exact output.

The command `revision-series first.json patches.json final.svg final.json` accepts an array of patch arrays. Each new revision uses its predecessor as the parent. The command writes the last revision and lists the revision IDs and cache statistics. Use separate edits for a file at every step. See [the authoring guide](skills/math-diagrams/references/revisions.md) for component extraction and composition commands.

Each manifest records the SDK version and the selected route. A supplied `auto` setting resolves to `compiled` or `hybrid`. For an unknown family, first use normal automatic generation to obtain a direct authoring request. Keep standalone direct SVG source with its own submission manifest.

## Portable drawings

Use [section authoring](skills/math-diagrams/references/sections.md) for examples. The revision API accepts section strings and [compact studies](skills/math-diagrams/references/drawings.md) in three SVG modes. The optional shareRevision(manifest, artifact) returns an SVG containing encoded source, settings, SDK version, revision ID and parent ID. recoverRevision(svg) validates regeneration and returns the original artifact and manifest. Verify the original pair before sharing. Portable copies support compact source strings. Keep the sidecar for JSON, catalog IDs and compositions. The general revision-source command also reads existing revision manifests.

Studio can reopen its editable exports and standard light or dark CLI shares, including compressed interactive scripts and child revisions. It checks the stored revision identity and compares the content to a fresh rendering. It never mounts a supplied script. The next editable export names the imported revision as its parent. Studio uses its own uncompressed script for export. For custom profiles recover the source with the original SDK.

The compact response contains only the input. Preserve the manifest for rendering options and lineage. Manual edits are never merged. For deterministic revisions keep the exact SDK build and runtime alongside long-lived projects.
