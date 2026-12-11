# Interactive SVG research alpha

For the current revision, see [0.5.0-alpha.2](INTERACTIVE-ALPHA2.md). The measurements and limitations below describe alpha.1.

Version 0.5.0-alpha.1. The source branch is isolated from main and from the ChatGPT host integration. The goal is a single portable SVG document that retains the original renderer and allows interaction in a normal browser.

## Authoring

Build once with Node 20 or later:

```sh
npm ci
npm run build
node examples/interactive-svg.mjs
```

A registered recipe needs one function call. Save the returned XML as a .svg file.

```js
import { interactiveSVG } from './Math-Diagrams-interactive.mjs'
import { writeFileSync } from 'node:fs'

writeFileSync('tangent.svg', interactiveSVG('tangent', { a: 0.8 }))
writeFileSync('sphere.svg', interactiveSVG('sphere-section', { height: 0.4 }, { theme: 'dark', controls: ['height'] }))
```

Choose the recipe from the existing catalog. Its existing parameter descriptors give the accepted ranges and steps. For example, tangent accepts a between -1.75 and 1.75, and sphere-section accepts height between -0.95 and 0.95. All values are checked by the existing construction. Omit optional values to use the recipe defaults. The controls option selects the visible parameter controls; camera gestures can still change registered camera parameters.

Use the original svg() function if only a static image is required. Do not generate the player, math code or SVG markup anew for each illustration.

## What the learner can do

- Drag the contact point of a tangent or the right center of a lens. The construction provides the handle and its mathematical constraint.
- Use the parameter selector and slider. Arrow keys change the selected parameter; Home and End select its endpoints.
- Drag a 3D figure when its catalog recipe exposes azimuth and elevation. The player recomputes the original projection; it does not select pre-rendered views.
- Zoom with the wheel, two fingers or the zoom buttons. Pan a zoomed 2D figure. Undo and redo record one state per completed gesture. Reset restores the initial configuration.
- Open the same file offline. The toolbar adapts to narrow screens. The image still displays the original poster if scripting is disabled.

## Host contract

Use an SVG document in a trusted context. A normal image element does not execute its script. Embedded document access is subject to origin and sandbox rules. See https://developer.mozilla.org/en-US/docs/Web/SVG/Guides/SVG_as_an_image and https://www.w3.org/TR/SVG/latest/conform.html.

For a trusted same-origin object element, the document root exposes mathDiagrams with set(props), snapshot(), restore(snapshot), reset(), undo(), redo() and destroy(). set and restore return false if validation fails. A snapshot contains the recipe ID, snapshot version, theme, parameters, zoom and pan. The caller owns persistence. There is no global service or arbitrary-script execution tool.

This alpha is for separate SVG documents. Inline use of several generated roots in the same HTML document is not a supported embedding path yet. The initial static poster retains the approved default style. Live tangent rendering uses stable clipping and automatic labels, and the sphere uses its existing stable framing option.

## Extending a component

Keep ordinary JavaScript builders. The optional handles array on the scene is the smallest current interaction interface:

```js
// fromPoint receives coordinates in the actual SVG scene.
{ parameter: 'a', at: [px, py], fromPoint: p => axes.unproject(p)[0] }
```

This is internal component metadata, not a second diagram language. Axes.unproject uses the same origin and units as Axes.p. In the tangent, the parameter always defines P=(a,a²); moving the handle cannot leave the parabola. A builder can add the same pattern to a triangle or vector projection. Only two custom handles are implemented in this alpha. Other registered recipes with parameters use the generic slider controls.

## Verification

On Atlas, Node 22.22.1 and installed Google Chrome, npm run verify passed all 113 tests (108 previous tests, five new ones), the original reference hashes and nine mathematical examples. checks/interactive-browser.mjs passed 14 acceptance checks, including actual mouse and touch input, responsive controls at 390 px, two independent object documents and an ordinary image fallback. The latter was tested over a temporary local HTTP server; standalone SVGs were opened directly from disk. No external HTTP requests originated from the test pages.

Warm synchronous update timings include scene generation, MathJax, SVG parsing and DOM replacement, but exclude the next paint. Small samples on Atlas:

| Figure | Samples | Median | p95 |
|---|---:|---:|---:|
| Tangent | 20 | 11.4 ms | 16.5 ms |
| Helix | 20 | 5.1 ms | 5.7 ms |
| Sphere section | 12 | 114 ms | 249.1 ms |

Run again with node checks/interactive-browser.mjs after building. Screenshots, the report and generated examples go into output/interactive-check/.

## Remaining research

The browser renderer is embedded so each file is genuinely offline and self-contained. This currently costs about 2.5 MB for simple scenes and 3.25 MB for a dense sphere. The next optimization should separate shared host runtime from the portable export, then reduce the self-contained bundle without losing mathematical typesetting. Do not duplicate the geometry to obtain a smaller file.

Dense surfaces do not meet the 33 ms p95 target. Measure reduced preview meshes while interacting and restore the original high-resolution scene when the gesture ends. The camera fit may vary with orientation; a fixed framing option is planned. Add more mathematical handles, explicit animation playback, safe export of the current view, and a cross-browser/device matrix. The present alpha does not verify Firefox, Safari, physical tablets, custom recipe bundling or direct ChatGPT interaction. It is not a replacement for the existing stable release.
