# Direct SVG authoring

Use direct mode for a construction the data compiler cannot express or when a requested setting is unavailable in compiled mode. Direct mode has no mathematical IR requirement. The author still follows the resolved design profile.

## Procedure

Obtain the complete profile before writing the illustration:

```sh
node generate-cli.cjs context settings.json
```

The result contains `profile`, `profileHash`, `theme` and `format`. Use those settings to choose semantic colors, fonts, precision, meaningful coordinate context and interaction rules. The hash identifies the author's resolved configuration. It does not prove that the SVG follows the profile.

Write one complete SVG with a finite positive `viewBox`, accessible title, literal initial artwork, stable IDs and local inline scripts. Keep the initial artwork visible when scripting is unavailable. Use ordinary JavaScript event listeners. Avoid external assets, global document selectors, duplicate IDs and HTML wrappers inside SVG. Use an instance-local root for code intended to work in both SVG documents and HTML.

Submit the SVG and its manifest:

```json
{
  "kind": "direct-svg",
  "id": "my-diagram",
  "profileHash": "<hash returned by context>",
  "theme": "light",
  "format": "interactive-svg"
}
```

```sh
node generate-cli.cjs accept authored.svg manifest.json verified.svg settings.json
```

The accepted SVG is unchanged. For a static image, use `static-svg` and omit scripts. Direct mode supports ordinary SVG drawing primitives, local fragment references and embedded raster images; the validator rejects foreign active elements and external resource attributes. The XML and syntax checks do not execute or sanitize scripts. Inspect all code and run it only in an authorized test environment. Test real mathematical behavior separately. Do not report a direct authoring request as a completed illustration.

## Reference example

`examples/direct-inversion.cjs` constructs circle inversion independently of the compiler. For radius 2, the inverse of nonzero vector P is `4P/||P||²`. Both points can be dragged. The invariant is `OP · OP′ = 4`; their vectors are collinear. The example uses the same profile contract as a compiled projection. See its source and browser tests rather than reproducing event handlers from scratch for unrelated mathematics.
