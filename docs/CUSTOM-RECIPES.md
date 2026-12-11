# Trusted custom interactive SVG recipes

Use a registered recipe when one already fits the teaching goal. For a novel construction, write an ordinary JavaScript module and compile it locally. No catalog edit, player code, cloud server or HTML wrapper is needed.

## Compile once, vary parameters

From the repository root, after `npm ci --ignore-scripts`:

```js
import {writeFileSync} from 'node:fs';
import {compileRecipe} from './interactive/custom.mjs';

const r = await compileRecipe('./examples/custom-triangle-area.mjs');
console.log(r.describe().parameters);
writeFileSync('triangle.svg', r.svg({x:1, h:2.5}));
writeFileSync('triangle-dark.svg', r.svg({x:-1, h:1.8}, {theme:'dark'}));
```

Open the file directly in a supported browser to drag the apex. As an ordinary SVG image the same file displays its initial static vector poster, without running scripts. This does not establish support for live SVG execution inside a chat client.

## Write a recipe

```js
import {Plot2D} from '../components/planar.mjs';
import {parameter} from '../interactive/definition.mjs';

export default {
  id:'my-point', title:'A movable point', labelMode:'fixed',
  props:{x:parameter('x',1,-2,2,.05), y:parameter('y',1,-1.5,1.5,.05)},
  build({x,y}) {
    let handle;
    const scene=Plot2D({x:[-3,3], y:[-2,2]},g=>{
      handle={parameter:'x',parameters:['x','y'],
        at:g.p([x,y]),fromPoint:g.unproject};
      return [g.vector([0,0],[x,y]),g.point([x,y])];
    });
    return {...scene,handles:[handle]};
  }
};
```

`parameter(label,default,minimum,maximum,step,type)` describes a numeric or integer control. `choice(label,default,values)` describes a string selection. `build(params,{theme,preview})` returns the same scene used for the poster and live updates. Set `adaptivePreview:true` only if a lighter representation preserves the same projection. Keep the builder deterministic and enforce linked mathematical constraints in it. See [handles](HANDLES.md) for coordinate transforms and [timelines](TIMELINES.md) for motion.

| Example | What changes | Mathematical check |
| --- | --- | --- |
| [Triangle area](../examples/custom-triangle-area.mjs) | Both apex coordinates | Area is twice the height, independent of horizontal motion |
| [Affine projection](../examples/custom-affine-projection.mjs) | Point and line angle | Residual perpendicular to the line |
| [Signed integral](../examples/custom-signed-integral.mjs) | Both integration bounds | Symmetric bounds give zero net area |
| [Sine](../examples/custom-sine.mjs) | Signed amplitude | Zero amplitude and reflection |
| [Incline](../examples/custom-incline.mjs), [DFA](../examples/custom-dfa.mjs), [RC](../examples/custom-rc.mjs) | Angle, event step, time | Force decomposition, exact word acceptance, charging law |

## Size and portability

The default `runtime:'compact'` writes a self-contained SVG with a GZIP/base64 classic SVG script. `runtime:'inline'` writes an uncompressed classic script for diagnosis/compatibility. For multiple figures of the same compiled recipe, `r.sharedRuntime()` returns the JS to save once and `r.svg(params,{runtime:'./runtime.js'})` references the relative asset; this requires a compatible document host and is not self-contained.

Use `labelMode:'fixed'` only when every TeX string is invariant. For a small discrete parameter product, use `'discrete'` (up to 128 combinations). For changing decimal readouts, use `'numeric'` with explicit templates as described below. Otherwise use `'dynamic'` (the default). Fixed mode checks selected boundary samples, not a proof over all continuous inputs. Missing glyphs fail explicitly. The exact existing MathJax metrics and vector paths are preserved, not replaced with approximation fonts.

### Changing numeric labels

```js
import {numberTemplate} from '../interactive/definition.mjs';

const readout = numberTemplate(['V=','\\,\\mathrm{V}'], [
  {integerDigits:2, decimals:2, signed:true}
]);
// Correct JavaScript escaping for TeX literals:
const voltage = numberTemplate(['V=', '\\\\,\\\\mathrm{V}'], [
  {integerDigits:2, decimals:2, signed:true}
]);
// In your recipe definition:
// labelMode:'numeric', numericLabels:[voltage.spec]
// In build(): MathLabel(voltage(value.toFixed(2)), x, y)
```

Use the second, escaped TeX literal in JavaScript source. Each slot accepts formatted decimal strings, with one to six integer digits and zero to six decimal places; `decimals` may also be an array, such as `[0,1]`. Up to three separated slots are supported per template, subject to a bounded compile-time layout budget. Signs are optional only if `signed:true`. Geometry and parameter validation remain independent of rounding. Define all changing numeric label variants, including alternate relation symbols, as shown in the [signed integral recipe](../examples/custom-signed-integral.mjs). Static labels must be covered by sampled scenes. `compileRecipe(file,{labels:'dynamic'})` retains arbitrary TeX support; `labels:'auto'` tries declared templates and reports any compile-time fallback through `describe().labelFallback`. A new undeclared label at runtime is rejected rather than approximated. See [alpha.4 results](INTERACTIVE-ALPHA4.md).

## Trust boundary

`compileRecipe` executes trusted local JavaScript with author privileges. It is not a security sandbox. Only compile code you trust. Static relative imports are supported; arbitrary Node package dependencies are rejected by the browser bundler. Never pass a path or code supplied by a remote request or saved card to this API. Use registered IDs and validated parameters at the public MCP boundary. The SVG itself is active content when opened as a document. Do not treat unknown SVGs as trusted scripts.

The custom runtime is scoped to the compiled recipe; separate recipes may use the same local ID, so choose a unique ID for your application. Snapshot `version` currently describes the serialization format, not a distinct author-supplied recipe revision. Persist an exact recipe source/asset revision alongside snapshots until that contract is extended.

## Verify

```sh
npm run verify
node checks/interactive-browser.mjs
PLAYWRIGHT_MODULE=/path/to/playwright node checks/interactive-matrix.mjs chromium firefox webkit
node checks/custom-recipe-profile.mjs
```

The matrix tests actual browser gestures, geometry and independent documents. The profile measures local compile/export time and file bytes, not end-to-end chat latency or independent AI authoring performance.
