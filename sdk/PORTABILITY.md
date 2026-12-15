# Portable integration contract

A single interactive SVG includes the initial artwork and its own interaction code. Exported figures need no network connection, account, application-specific bridge or external renderer.

| Output | Typical use | Requirements |
| --- | --- | --- |
| `interactive-svg` | Open a standalone file or load an SVG document | JavaScript in SVG, DOM, pointer and animation APIs |
| `inline-svg` | Import a generated ES module into an app | Reviewed JS, Shadow DOM and inline SVG |
| `static-svg` | Images, slide decks, restrictive hosts | SVG image support |
| `html` | Open one compiled example in a browser | JavaScript for interaction, literal poster otherwise |

## Generate the files

```js
const {generateDiagram} = require('./index.cjs')
const {writeFileSync} = require('node:fs')
for (const [format, name] of [['interactive-svg','projection.svg'],
                              ['static-svg','poster.svg'], ['html','projection.html']]) {
  const out = generateDiagram('vector', {format, theme:'dark', preset:'Perpendicular'})
  writeFileSync(name, out.html ?? out.svg)
}
```

Choose the initial theme at build time. A mounted compiled illustration can change its theme in place. With theme `auto` the SDK uses `hostTheme` if supplied and light otherwise. For smaller sphere posters, `posterQuality: 'preview'` reduces fallback mesh detail and retains the full live scene. Compressed standalone SVGs use `DecompressionStream` and dynamic script insertion. If the viewer supports plain SVG scripting only, try `compress: false`. For applications that allow trusted JavaScript and block nested documents, see the inline integration guide.

## Document embedding

```html
<object type="image/svg+xml" data="projection.svg" aria-label="Orthogonal projection"
        style="display:block;width:100%">
  <img src="poster.svg" alt="Orthogonal projection">
</object>
```

A same-origin host can read `object.contentDocument.documentElement.mathDiagram` once the SVG reports `data-md-portable`. An image element displays the initial drawing. Use a separate static export for an image-only application.

For a sandboxed document, the optional `host.mjs` adapter uses a Blob URL and a frame with `sandbox="allow-scripts"`. The application must permit both. Use trusted compiled files.

```js
import {mountDiagram} from './host.mjs'
const view = mountDiagram(document.getElementById('figure'), svgText)
try {
  await view.ready
  console.log(await view.snapshot())
} catch (error) {
  view.destroy()
  console.error(error.message)
}
// On unmount call view.destroy().
```

Use `mountCompatible` for automatic restoration of a static poster on failure. The host must explicitly permit each interactive route. Pre-render a static file when the host disables page scripts entirely.

## Control surface

The compiled document API is synchronous. The frame adapter returns promises for commands. Direct authors can implement their own API.

- `snapshot()` gives a copy of the parameters, theme, dimensions and viewport. Data specifications can also expose observations.
- `setParameters(patch)` edits validated fields on the four original recipes and data specifications. Check for support before calling it. The other 24 registered studies have preset controls.
- `applyPreset(name)`, `reset()`, `undo()`, `redo()` and `historyState()` manage the state of one diagram.
- `fit()`, `zoomIn()` and `zoomOut()` change its view.
- `setTheme('light')` or `setTheme('dark')` repaints the mounted compiled illustration. It preserves parameters, viewport and both history stacks, and does not create an undo entry. The command rejects an active gesture; retry after release. A static poster built before mounting keeps its initial theme, while `exportSVG()` returns the current theme. The frame adapter exposes the same command asynchronously.
- `exportSVG()` returns a script-free SVG of the current state, including readouts.
- `destroy()` releases listeners. The frame adapter also removes its frame and revokes the Blob URL.

Test the actual target application before claiming support. A successful browser test establishes behavior in that browser and embedding mode only.

## Motion and local adapters

- `animated-svg` uses script-free SVG animation on supported constructions. Playback requires a viewer that implements the SVG animation elements in the output.
- For a model animation, `createRevision(source,{format:'animated-svg',compress:true})` requests shorter path coordinates. The compiler picks absolute or relative coordinates at the same vertex across all keyframes. This applies to compatible move/line paths with up to two decimals. Other paths pass through. It preserves frame count and can increase compile time. It does not compress an interactive model's script.
- The CLI commands `gif` and `mp4` require FFmpeg with librsvg. GIF uses palettegen and paletteuse. MP4 uses libx264 and yuv420p. Supply an even pixel width. For example, run `node generate-cli.cjs gif figure.dd figure.gif 320 12`.
- The separate `renderStatic('vector',{format:'png'})` adapter uses Python with Playwright and local Chromium. Set PYTHON and CHROMIUM_PATH for nonstandard installations. The adapter can also capture SVG from its HTML renderer. The native static SVG compiler requires none of those external programs.
- PDF placement uses a host's print or publishing tools. There is no native PDF format in this SDK.
