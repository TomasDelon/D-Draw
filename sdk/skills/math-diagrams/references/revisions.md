# Edit and reuse a figure

Run these commands from the SDK root. Use a new name for each output. Keep the manifest for the next edit. Send the SVG to the reader.

```sh
node generate-cli.cjs revision-create examples/construction-affine.json a.svg a.json
node generate-cli.cjs revision-edit a.json patch.json b.svg b.json
node generate-cli.cjs revision-verify b.json b.svg
node generate-cli.cjs revision-rebuild b.json copy.svg
```

A patch is a JSON array. Paths start at `/input` or `/options`. Use `add` for a new field, `replace` for an existing one and `remove` to delete it. Inspect the source in the manifest before choosing a path. This example moves the free point.

```json
[{"op":"replace","path":"/input/points/1/initial","value":[1,0.5]}]
```

## Reuse geometry

When a point should drive several constructions, join them in one coordinate system. Extract from a construction manifest, optionally selecting specific point IDs, shape IDs, readout indices or preset names. The SDK includes the required dependencies.

```sh
node generate-cli.cjs component-extract a.json selection.json part.json
node generate-cli.cjs component-compose base.json instances.json joined.json
node generate-cli.cjs revision-create joined.json joined.svg joined-manifest.json
```

For the affine example, select `{"shapes":["v"],"readouts":[2]}`. Use a base such as `{"schemaVersion":1,"kind":"construction","id":"joined","title":"Successive images","viewport":{"x":[-5,5],"y":[-4,4]},"points":[{"id":"Origin","type":"fixed","at":[0,0]}]}`.

The instances file is an ordered list. A binding replaces a local fixed or free point with a point that already exists. Paths are relative to the instances file.

```json
[
  {"component":"part.json","prefix":"a","bindings":{"O":"Origin"}},
  {"component":"part.json","prefix":"b","bindings":{"O":"Origin","U":"a_V"}}
]
```

The second image now depends on the first. Review duplicate labels, colors, alignment and the viewport in the joined JSON. Rename labels there before publishing. Do not edit a component's digest by hand. Check the geometry after moving each free input.

## Combine a live figure and static insets

Use `kind: "composition"` to attach an independent illustration to a compiled SVG. The base can be a catalog ID or a data specification. Give each layer an input, x, y, width and height in the base viewBox. Keep it away from important geometry and readouts. A layer stays fixed through drags and theme changes. Compile again for another theme.

```json
{
  "schemaVersion":1, "kind":"composition", "base":"vector",
  "layers":[{"input":"triangle","x":8,"y":8,"width":90,"height":54}]
}
```

Use `revision-create` or `generate` on that JSON. For original artwork, replace the layer input with a complete `direct-svg` object containing `id`, `kind`, `svg`, `profileHash`, `theme` and `format: "static-svg"`. Get the theme and hash from `context` with matching settings. Use a title and script-free local vector shapes only. Run `static-subset` on the inset first. Hybrid validation requires Python 3. For a custom live layer, use the direct route for the whole figure.

Use `revision-series old.json patches.json final.svg final.json` for several edits in one process. Give it an array of patch arrays. It saves the last result and reports cache reuse. Use separate edits to retain every intermediate file. Check the final SVG with and without scripts.
