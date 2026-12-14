# Accessible local geometry

Append `.accessible()` as the final suffix on a Frenet frame or tangent-plane source. It can follow `.details()` or `.symbols()`.

```text
frenet(2*cos(t),2*sin(t),t,0,2*pi,0).details().accessible()
tangentPlane((x^2-y^2)/2,-2,2,-2,2,1,1,45,2).accessible()
```

Generate an interactive SVG and open it as a document. Tab first reaches the figure and then **Reset**. Enter or Space activates the focused Reset button. Home or Reset restores the authored geometry, guide stage, playback position and view.

| Control on the figure | Action |
| --- | --- |
| Frenet arrows | Move along the curve parameter within its domain |
| Tangent-plane Left and Right | Change `u` within its domain |
| Tangent-plane Up and Down | Change `v` within its domain |
| Tangent-plane brackets | Rotate the section direction by 10 degrees |
| Shift with a movement key | Use one-tenth of the regular step. The regular linear step is 5% of the axis domain. |
| G | Cycle Frenet guides or tangent-plane stages |
| Space | Play or pause the authored timeline, subject to the system reduced-motion preference |

Starting playback returns the independent parameters to the authored timeline. A system preference change to reduced motion pauses playback in place and leaves manual editing available.

On touch, drag a visible geometry handle or drag the background to orbit. Geometry handles accept touches up to 22 CSS pixels from their centers, including on scaled figures. Tap Reset to return to the authored state. Tangent-plane stage 3 exposes the direction handle when a gradient is available.

The figure describes the current parameters, point, curvature or directional slope, and any geometry diagnostic through a live status outside the artwork. Use `static-svg` for a still poster. Static and animated exports use the same bytes with or without the suffix, and the script-free animated export follows its own authored timeline.

## Offline check

From the repository root with the imported dependencies available, run:

```sh
source ../.ddraw-import/env.sh
source ../.ddraw-import/browser-libs/env.sh
PLAYWRIGHT_BROWSERS_PATH="$PWD/../.ddraw-import/pw" node checks/local-access.cjs
```

The check compares existing interactive revision hashes, rebuilds opted-in revisions, and checks export parity. Its offline Chromium cases exercise focus order, bounded keyboard steps, live status, one-finger drags, reset and changes to reduced motion. The Reset button lives in the SVG view box, so panning or zooming can move it off screen. Home remains available from the focused figure. Physical touch devices and screen-reader announcements require manual verification.
