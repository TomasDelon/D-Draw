# Selective registered recipe compilation (alpha.7)

The Node API `compileRegistered(id)` selects a supported registered illustration and compiles only its scene dependencies, player, and exact required MathJax label data. The original registered poster and parameter metadata are preserved. The full-catalog `interactiveSVG` API remains available.

```js
import {writeFileSync} from 'node:fs';
import {compileRegistered, selectedRecipes} from './interactive/registered.mjs';

console.log(selectedRecipes());
const recipe = await compileRegistered('vector-projection-study');
writeFileSync('projection.svg', recipe.svg({}, {theme:'light'}));
```

Supported pilots: vector projection and sphere section. Unsupported IDs reject explicitly rather than silently changing the requested export. Vector labels use a finite discrete catalog with extra sample states for zero and aligned vectors. The sphere uses exact precompiled decimal templates. `labelSamples` allows explicit representative states when finite labels depend on continuous geometry. Authors remain responsible for covering the possible label branches.

The original and specialized players share the same live geometry options. Static posters use the original catalog figure builder, including its initial framing. Registered rendering, parameter validation, drag objects, camera fallback, keyboard, history, and static export are retained. The focus cleanup removes a disappearing handle's bookkeeping before detaching its DOM elements, so synchronous blur events cannot recursively remove it.

The new custom secant recipe (`examples/custom-secant-limit.mjs`) uses a fixed contact point and the exact parabola projection. Its orange secant and point Q are draggable; its green tangent and slope readouts update consistently.

## Offline example page

```sh
node checks/build-example-page.mjs
PLAYWRIGHT_MODULE=/path/to/playwright-core node checks/example-page-browser.mjs chromium firefox
```

Open `docs/alpha7-evidence/interactive-examples.html` in a browser. The page embeds the actual SVG documents, each in its own iframe, with no external assets. The standalone gallery requires a browser supporting the SVG runtime and DecompressionStream. The interaction engine remains unchanged within the document; the parent page packages the original bytes and adds a layout-only resize bridge for file-origin isolation. The bridge sends dimensions, not mathematical state.

## Verification

```sh
npm run verify
PLAYWRIGHT_MODULE=/path/to/playwright-core node checks/selective-registered-browser.mjs chromium firefox
```

The paired browser test compares original and specialized players in both themes, including exact live SVG artwork, exported static SVG, state, and fallback-control visibility. The sphere's original mesh is still large; selective compilation reduces runtime overhead, not geometric detail. Browser results do not establish native ChatGPT script execution or WebKit support.
