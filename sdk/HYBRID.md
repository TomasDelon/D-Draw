# Hybrid SVG composition

Use a composition when one diagram needs an independent illustration, such as a fixed inset showing a reference configuration. For geometry that must move with the base points, use [construction components](COMPONENTS.md).

## Build from source

The following example places a hand-authored triangle in the upper left of a compiled projection. All measurements are in the base SVG's original viewBox units.

```js
const {generateDiagram, prepareDirect} = require('math-diagrams-single');
const {writeFileSync} = require('node:fs');
const options = {theme:'light'};
const {profileHash, theme, format} = prepareDirect({...options, format:'static-svg'});
const triangle = {
  kind:'direct-svg', id:'reference', profileHash, theme, format,
  svg:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 30">' +
      '<title>Right triangle</title>' +
      '<path d="M2 2V28H38Z M2 23H7V28" stroke="#346ea5" fill="none"/></svg>'
};
const source = {
  schemaVersion:1, kind:'composition', base:'vector',
  layers:[{input:triangle, x:12, y:12, width:56, height:42}]
};
const live = generateDiagram(source, options);
const poster = generateDiagram(source, {...options, format:'static-svg'});
writeFileSync('projection.svg', live.svg);
writeFileSync('projection-static.svg', poster.svg);
```

Save `source` as JSON for the usual `generate` CLI command. Choose `auto` or `hybrid`. A layer's `input` may also be a registered ID or a compiled mathematical specification. All layers share the base profile and initial theme. An authored layer must attest the static format and the corresponding profile hash. The base may use a preset or configured variant.

## Reuse an existing result

For previously generated results, pass the compiled base and placements to `composeHybrid`. Supply trusted, current SDK results. Generate a fresh base if an older SDK lacks the layer mount and export hooks.

```js
const {composeHybrid} = require('math-diagrams-single/hybrid');
const base = generateDiagram('vector', options);
const artifact = generateDiagram(triangle, {...options, format:'static-svg'});
const result = composeHybrid(base, [
  {artifact, x:12, y:12, width:56, height:42, opacity:0.9}
]);
```

The result has `mode: 'hybrid'`, the base format, the independent SVG string, and metrics for total bytes, SHA-256, base SHA-256 and layer count. It accepts 1 to 64 placements with positive dimensions, optional opacity in (0, 1], and fully contained bounds. The final SVG may contain at most 5 MiB. Inset images preserve their aspect ratio, center within their rectangles and paint in array order. Choose clear space and inspect both renderings. Opaque artwork can hide underlying elements even though pointer events pass through it.

## Runtime and validation

The compiler embeds each static document as a local SVG image. This keeps repeated IDs and styles isolated. The host shows the same images in the opening poster, mounted view, current-state export and restored poster after teardown. Only the base receives gestures, zoom, history and theme changes. Insets keep their supplied colors and viewBox position. To change inset colors, regenerate the composition with matching artwork for the new theme.

Hybrid validation uses Python 3. Each layer must pass XML and offline resource checks. Authored SVGs additionally pass the stricter static subset, which excludes scripts, style elements and nested external images. Use the original inputs for subsequent edits. The direct audit and static-subset commands reject the embedded SVG image URLs in a completed composition. Audit the individual sources, then check the assembled result with the hybrid browser tests. A host that blocks data images may hide the insets.

Content hashes check integrity. Only use compiler output from a trusted source, especially for interactive bases that carry JavaScript. Review mathematical accuracy and presentation separately.

Run `node test-hybrid.cjs` for structural checks and `node test-hybrid-browser.mjs` for offline browser verification in Chromium, Firefox and WebKit.
