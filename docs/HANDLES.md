# Dragging mathematical objects

A handle links a point in the drawing to one or two parameters. Drag it, or focus it with Tab and press the arrow keys. Left and right adjust the first coordinate. Up and down adjust the second coordinate, or the same value on a scalar handle. Undo reverses the entire gesture.

After `npm run build`, this example writes a draggable triangle.

```js
import {writeFileSync} from 'node:fs';
import {interactiveSVG, describeInteractive} from './Math-Diagrams-interactive.mjs';

const id = 'triangle-study';
const info = describeInteractive(id);
console.log(info.handleParameters);  // {apexX: ['apexX', 'apexY']}
console.log(info.parameters.apexY);  // range, step, label and default
writeFileSync('triangle.svg', interactiveSVG(id, {construction: 'altitudes'}));
```

| Recipe | Drag | Effect |
| --- | --- | --- |
| `triangle-study` | Apex C | `apexX` and `apexY` move together. The base stays fixed and the height stays positive. |
| `vector-projection-study` | Tip of v | `vectorX` and `vectorY` update the projection and the perpendicular residual. |
| `vector-projection-study` | End of the line | `angle` changes in radians. Dragging onto the origin preserves the previous angle. |
| `linear-map-study` | Image of either basis vector | The first column changes `a` and `c`. The second changes `b` and `d`. The source lattice stays fixed. |
| `normal-area` | Lower or upper endpoint | `lo` and `hi` stop at the closest slider position strictly before or after the other bound. |
| `tangent` | Contact point | `a` moves the point along the parabola. |
| `lens` | Right center | `d` moves the two centers symmetrically. |

Coincident matrix columns share a position. Select a parameter from the column you want to drag, or focus a handle with Tab and move it with the arrow keys. Choosing an initial `layout` of `'stack'` makes both panels easier to see on a narrow screen.

## Add a handle to a custom recipe

Keep the forward and inverse projections together. In the recipe's `build` method, use the existing plot axes for both. Here `x` and `y` are declared numeric parameters.

```js
build({x, y}) {
  let handle;
  const scene = Plot2D({x: [-3, 3], y: [-2, 2]}, g => {
    handle = {
      parameter: 'x',
      parameters: ['x', 'y'],
      at: g.p([x, y]),
      fromPoint: g.unproject
    };
    return [g.vector([0, 0], [x, y]), g.point([x, y])];
  });
  return {...scene, handles: [handle]};
}
```

A scalar handle omits `parameters` and returns a number from `fromPoint`. A two-coordinate handle returns its values in the same order as `parameters`. Each handle has a unique primary key. The player converts screen coordinates back to the scene, accounts for zoom and the initial grab offset, then snaps each value to its declared step. A stable projection keeps the point under the pointer.

For a scalar limit that depends on another value, add `constrain(value, prop, patch)` to the handle. Return the final numeric value for the primary key. The player applies this after snapping pointer, slider and keyboard input. Keep validation in the builder as well, since programmatic updates and saved states must satisfy the original mathematics.

To carry handles through cropped panels, pass `interactive: true` in the options to `Row` or `Stack`. The layout translates the handle position and inverts that translation for the callback. Each panel must use distinct primary keys.
