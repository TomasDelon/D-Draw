# Inline integration

If a host allows trusted scripts but blocks nested SVG documents, use the compiler's inline ES module. The application controls when and where it runs. A separate shadow tree isolates each instance's IDs and styles. Shadow DOM does not isolate script privileges.

## At build time

```js
const {generateDiagram} = require('./index.cjs')
const {writeFileSync} = require('node:fs')
const result = generateDiagram('vector', {format: 'inline-svg', theme: 'light'})
writeFileSync('projection.mjs', result.module)
writeFileSync('projection-static.svg', result.svg)
```

For an offline HTML file with no module loader, use `format: 'html'` and save `result.html`. To put multiple independent illustrations on a page, use `renderInlinePage([spec, 'vector'], {theme: 'light'})` from the SDK.

## In the application

Place an initial fallback in a dedicated, empty-of-other-content container. For example, include the following markup before loading a script.

```html
<div id="diagram"><img src="projection-static.svg" alt="Orthogonal projection"></div>
```

Import the generated module once the container exists.

```js
import {mount} from './projection.mjs'
const instance = mount(document.getElementById('diagram'))
if (instance.mode === 'interactive') {
  console.log(instance.api.snapshot())
} else {
  console.warn(instance.error)
}
// Call instance.destroy() when the view closes.
```

Use a fresh container without an existing ShadowRoot for each mount. `destroy()` releases event ownership and restores the poster.

## Explicit host permissions

The generated module also exports `inline` and `poster`. With a package-aware build tool, the following code lets the application select its permitted route.

```js
import {mountCompatible} from 'math-diagrams-single/compatible-host'
import {poster, inline} from './projection.mjs'
const view = mountCompatible(document.getElementById('diagram'),
  {staticSVG: poster, inline}, {trusted: true, allowInline: true})
const api = await view.ready
if (api) console.log(api.snapshot())
// Call view.destroy() when the view closes.
```

Set `trusted` only for reviewed code. With both execution options off the adapter displays a static poster. For a failed initialization, inspect `view.mode` and `view.error`. Where the host strips scripts, deliver the static file directly. No application can rely on scripts running just because an SVG is visible.
