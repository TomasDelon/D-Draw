# Authoring illustrations with D Draw

Write an editable `.dd` program. Start with `node sdk/ddraw.cjs find "pendulum"`. Inspect just the source closest to the mathematical relationship. Use the [authoring skill](../sdk/skills/math-diagrams/SKILL.md) and [two worked lessons](ATELIER.md). The gallery presents the compiler's output. A gallery ID can find a starting file, but it never substitutes for the program.

## A small brief for a new figure

- State one thing a reader can predict after changing the input. Specify the independent variable, the derived quantity and one independently checkable case.
- Choose one source of truth. Derive positions, labels, traces and reported results from it. Identify one change that should preserve a relationship and one that should break it.
- Reuse the narrowest applicable operation. Use editable `asset` definitions for visual assemblies, functions for laws, `scan` for repeated calculation and a machine block for a discrete execution.
- Return the source, a compiled artifact and evidence from at least one changed input. If the language cannot yet express the relationship, isolate the missing operation. Check a second use before extending the compiler.

## Historical JavaScript recipe API

The following archive is for maintainers of existing engine recipes and the early authoring benchmark. New atlas studies use the language above.

For direct object dragging, click-to-reveal and hover inspection, use the [object interaction contract](OBJECT-INTERACTIONS.md) rather than adding a toolbar or browser callbacks.

## 1. Minimal authoring contract

Create `examples/my-recipe.mjs`. Import the source modules below; no generated bundle is required for custom recipes. Use the existing 520 × 300 stage, palette and MathJax renderer.

```js
import {Plot2D, palette2D as ink} from '../components/planar.mjs';
import {parameter} from '../interactive/definition.mjs';

export default {
  id:'my-point', title:'Movable point',
  description:'Drag the point on the parabola.',
  labelMode:'fixed',
  props:{a:parameter('Abscissa',.5,-1.5,1.5,.05)},
  build({a}) {
    let handle;
    const scene=Plot2D({x:[-2,2],y:[-1,3],formula:'y=x^2'},g=>{
      handle={parameter:'a',at:g.p([a,a*a]),
        fromPoint:p=>g.unproject(p)[0]};
      return [g.curve(x=>x*x),g.point([a,a*a])];
    });
    return {...scene,handles:[handle]};
  }
};
```

Keep mathematical formulas in a pure function. Use the same values for geometry, text and tests. Keep framing stable while parameters change. A handle can map back to one number, or two coordinates by declaring `parameters:['x','y']` and returning a pair.

### Direct manipulation by default

Prefer an illustration that can be manipulated directly, without permanent control chrome. Declare handles for movable points and geometric parameters, and let orbit gestures control the camera. For a finite sequence, declare `clickStep` on an integer or choice parameter so clicking advances the sequence. Use wheel or pinch for zoom. Keep compact controls only for parameters that cannot be reached through direct interaction or a timeline. Request `interaction:'toolbar'` only when explicitly needed. See [alpha.5 interaction policy](INTERACTIVE-ALPHA5.md).

## 2. Choose the lightest valid label mode

| Labels | Mode |
| --- | --- |
| Same TeX strings for all states | `fixed` |
| Small finite combination of integer or enum values (up to 128) | `discrete` |
| Formatted changing decimal values with declared slots | `numeric` |
| Arbitrary changing formulas, or unsupported templates | `dynamic` |

For numerical labels, use `numberTemplate(parts,formats)` from `interactive/definition.mjs`. Declare `numericLabels:[template.spec]` and pass already formatted decimal strings to the template. Do not round the geometry just to fit a readout. See `examples/benchmark-snell.mjs` for exact numeric slots, `examples/custom-bisection.mjs` for discrete states and `examples/custom-rc.mjs` for a continuous timeline.

**TeX escaping:** `String.raw` protects the literal text of a template, not the JavaScript values inserted into it. These are not equivalent:

```js
// Incorrect: the interpolation loses the backslash.
const bad = String.raw`m\in ${keepLeft ? '[\ell,m]' : '[m,h]'}`;
// Correct: escape the backslash inside the ordinary string.
const good = String.raw`m\in ${keepLeft ? '[\\ell,m]' : '[m,h]'}`;
// Also correct: use a raw literal for the substituted string.
const other = String.raw`m\in ${keepLeft ? String.raw`[\ell,m]` : '[m,h]'}`;
```

## 3. Preflight, export and inspect

```sh
node checks/custom-recipe-check.mjs examples/my-recipe.mjs --max-bytes=120000
```

The JSON report includes the actual label mode, compile time, sampled render count, source size, largest sampled SVG, TeX escape warnings, label-box issues and failed samples. It checks defaults, boundaries, small discrete domains, selected off-grid values and a few coupled boundary combinations in both themes. A nonzero exit means at least one check failed. The escape check is a heuristic, not a general TeX parser; it may flag deliberate cooked string escapes. The preflight does not certify the full parameter domain, animation, mathematics or browser interaction.

To export one self-contained document:

```js
import {writeFileSync} from 'node:fs';
import {compileRecipe} from './interactive/custom.mjs';
const r=await compileRecipe('./examples/my-recipe.mjs');
writeFileSync('figure.svg',r.svg({}, {theme:'light'}));
```

Add independent numerical invariants and test meaningful edge cases. Open the actual SVG in a browser and inspect drag or keyboard interaction, reset, undo, dark mode and a narrow viewport. Verify that every formula is mathematically meaningful, not just well typeset. Do not treat successful compilation as full visual acceptance.

Only compile trusted local code. Do not assume native ChatGPT script execution. See [custom recipes](CUSTOM-RECIPES.md), [handles](HANDLES.md), [timelines](TIMELINES.md), [component quickstart](../QUICKSTART.md) and [round 01 evidence](authoring-bench-01/results.md) for additional details.
