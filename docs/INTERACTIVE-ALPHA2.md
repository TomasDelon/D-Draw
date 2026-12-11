# Interactive SVG 0.5.0-alpha.2

This revision continues the standalone SVG research. It preserves the static renderer and existing component API. No chat host, HTML wrapper or cloud service is required.

## Authoring

Build with `npm ci` and `npm run build`.

```js
import { interactiveSVG, describeInteractive } from './Math-Diagrams-interactive.mjs';
import { writeFileSync } from 'node:fs';

console.log(describeInteractive('sphere-section'));
writeFileSync('sphere.svg', interactiveSVG('sphere-section', {height: .4}, {
  theme: 'dark', controls: ['height']
}));
```

The description returns the actual parameter ranges, available controls, direct handles, orbit support and adaptive preview support. It is generated from the existing recipe and its catalog metadata. An agent need not read the renderer or write event handlers. A new arbitrary JavaScript recipe still needs to be registered and bundled.

## What changed

- Parameter validation is separated from rendering. A live recipe no longer needs to construct the normal catalog scene first.
- The helix, sphere section and torus use a camera-independent frame. The 3D projection keeps the center and scale fixed during orbit. The bounding sphere is conservative; the sphere section has extra blank space to accommodate the full plane.
- Sphere and torus gestures use a smaller mesh sampled from the original parametric equations. On release the same parameter and camera state is rendered with full detail. Static rendering is unchanged.
- The document API now has `exportSVG({view:true})`. It exports the current view, including zoom and pan, as ordinary SVG without script, toolbar or drag handles. Pass `view:false` for the unzoomed construction.
- The new `revealSVG(scene,{target,show,hide,theme})` helper creates a script-free show/hide interaction for a named node in the standard 520 by 300 scene. It uses native SVG links and CSS fragment targeting. Mouse and Enter-key activation are tested. This is for simple binary reveals, not general drag or 3D rotation.

## Reuse

```js
import { Plot2D, palette2D } from './Math-Diagrams.mjs';
import { revealSVG } from './Math-Diagrams-interactive.mjs';

const scene = Plot2D({}, g => [
  g.between(x => x, x => x*x, [0,1], {...palette2D.shade, id:'area'}),
  g.curve(x => x), g.curve(x => x*x)
]);
const xml = revealSVG(scene, {target:'area', show:'Show area', hide:'Hide area'});
```

Run `node examples/declarative-reveal.mjs` to generate the worked area example. Run `node checks/interactive-browser.mjs` to generate and exercise the full set of SVG documents. Outputs are local in `output/interactive-check/`.

## Verification

The native browser test checks actual pointer events, keyboard activation, preview-to-full transitions, export validity, undo/redo, responsive controls and independent documents. Synchronous set timings and input-to-DOM gesture timings are different measures. They are reported separately; neither includes presentation or GPU paint time. Do not equate them with measured FPS.

The baseline and the revised checks ran on Atlas using Node 22.22.1 and Google Chrome. The recorded alpha.1 baseline sphere update median was 109.7 ms and p95 was 170.2 ms. A subsequent alpha.2 run measured 95.6 ms and 106.5 ms for full updates, respectively. Sphere gesture updates had a median of 14.2 ms and p95 of 17.7 ms (8 samples). Torus gesture updates had a median of 22.6 ms and p95 of 25.2 ms (8 samples). The final verification passed 118 automated tests, nine mathematical example checks and 18 browser checks. Its full sphere update median was 92.5 ms (p95 104.1 ms). The sphere gesture median was 13.9 ms (p95 15.1 ms), while the torus gesture median was 25.6 ms (p95 36.7 ms). The torus still misses the proposed 33 ms p95 target in this run. These are small local samples, not a cross-device performance claim.

## Remaining work

Separate the shared host runtime from the portable file; the current SVG documents still embed the large MathJax and catalog bundle. Add trusted custom-recipe compilation, multidimensional handles and timeline support. Check more browsers and physical touch devices. Static image mode still cannot execute document interactions. Native ChatGPT integration is a separate branch of research.
