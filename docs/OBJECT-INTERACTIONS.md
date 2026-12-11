# Object-based interaction (alpha.6)

Prefer an interactive mathematical object to a separate control. The illustration remains the artwork, and invisible interaction regions sit on a separate layer. They are never included in static exports.

## Authoring

Build ordinary scene geometry first, with the same coordinate transforms used for painting. Use `interactionObject` from `interactive/definition.mjs` to attach an interaction to a polyline in scene coordinates.

```js
import {interactionObject} from '../interactive/definition.mjs';

// Existing handle uses the same inverse projection as the artwork.
scene.handles = [{
  parameter: 'vx', parameters: ['vx','vy'], at: V,
  fromPoint: unproject
}];

// The shaft moves the vector just like its existing tip.
scene.objects = [
  interactionObject('vector', [O,V], {
    drag: 'vx',
    label: 'Drag the vector to change its coordinates'
  })
];
```

By default dragging an object translates the associated handle by the pointer displacement. Set `grab:'nearest'` when the handle's inverse projection accepts the actual nearest point on the shape, such as a direction line that rotates around a fixed origin. The initial grab offset is preserved. Keep a conventional point handle for keyboard navigation and precise selection when objects overlap.

### Click to reveal

Use validated parameter patches rather than browser callbacks.

```js
scene.objects.push(interactionObject('base', [A,B], {
  label: 'Reveal the altitude from C',
  patch: {side:'AB'},
  toggle: {side:'none'}
}));
```

Clicking or tapping applies the patch through the existing state update and undo path. The optional toggle applies when the patch is already active. Enter or Space activates a focused action. Parameter values must be valid under the recipe's existing metadata.

If independent actions cover the complete finite domain of an integer or choice parameter, its fallback selector is automatically omitted in minimal mode. Partial coverage retains the selector. Do not rely on mutually constrained parameters being independently reachable.

### Inspect without changing state

```js
scene.objects.push(interactionObject('residual', [P,V], {
  label: 'Perpendicular residual: orthogonal to the projection line'
}));
```

With no drag or action, the region highlights on hover or keyboard focus and provides a native SVG title and accessible label. No permanent tooltip or panel is added. Native tooltip presentation depends on the browser and input device.

### Geometry and constraints

- An object has a unique ID, a short label, and 2–256 finite scene points. Use `closed:true` for closed outlines; add `fill:true` for a filled interaction region. Otherwise only the stroke is interactive.
- One object can drag an existing handle, apply a patch, or provide inspection. Do not combine drag and patch on one object.
- Object targets follow the same scene-to-viewport transformation as the artwork and handles, including zoom and resizing.
- Point handles have priority; overlapping object regions are chosen by nearest geometry. Click actions do not fire on a drag.
- `Row` and `Stack` map object regions when `interactive:true`. IDs must be unique in the composed scene. A region crossing a cropped panel is rejected rather than leaving an invisible target in another panel; use an in-panel shape.
- For a 3D plane, project its edges and its world-space motion axis through the same camera. Disable the direct handle when projection is too foreshortened to invert reliably. The mathematical parameter then retains its fallback slider.

## Compact formula variants

Use `labelMode:'discrete', labelParameters:['side']` when formula changes depend only on a finite parameter subset while geometry remains continuous. The compiler enumerates the declared discrete combinations, checks sampled omitted-parameter boundaries, and preserves exact MathJax vectors and metrics. It is the author's responsibility to ensure the omitted parameters cannot introduce unseen TeX labels. This check is not a proof over all continuous values.

## Examples

- Registered vector projection: drag the vector shaft or the direction line; inspect the residual.
- `examples/custom-triangle-reveal.mjs`: drag the apex; click each side to reveal or hide its associated altitude.
- Registered sphere section: drag the plane edge to change height, drag the background to rotate; only show a height slider near a camera pole.

The existing toolbar profile remains available with `interaction:'toolbar'`. Registered cosmetic `material` and `layout` controls are excluded from the default minimal profile; opt into them with explicit `controls` or the toolbar. All mathematical parameters and API updates remain available.

## Verify

```sh
npm run verify
PLAYWRIGHT_MODULE=/path/to/playwright node checks/object-interactions.mjs chromium firefox
```

The acceptance suite runs actual standalone SVGs, including mouse dragging, hover highlighting, click, touch, keyboard, undo/redo, save/restore, static export and camera-pole fallback. It does not certify native ChatGPT interaction or physical mobile devices.
