# Interactive SVG research alpha.5: direct manipulation

Based on the AI authoring benchmark commit `19548fc`. This revision makes the illustration itself the default interaction surface.

## Default policy

- Drag a point or other declared handle to change its mathematical parameters. Handles suppress redundant parameter sliders, including two-coordinate handles.
- Drag an orbit-enabled 3D illustration to rotate it. Camera parameters do not need sliders.
- Scroll upward over the illustration to zoom in, downward to zoom out; the cursor is the zoom anchor. At the zoom limit, an unconsumed wheel event can propagate. Pinch works on touch devices.
- Drag the zoomed viewport to pan; use Shift-drag for a 3D viewport.
- An optional `clickStep` names a discrete integer or enum parameter. Click the artwork to advance; Shift-click moves backward. The sequence wraps at its endpoints.
- When a timeline is directly manipulable, its redundant scrubber and playback buttons are hidden. Clicking the background toggles playback unless click-through sequencing is enabled.
- Keep a compact control only for a parameter that is not otherwise reachable. A single full-domain timeline track can supply the parameter through its scrubber; partial and multitrack timelines keep the independent controls.
- No permanent zoom, undo, redo or reset buttons in minimal mode. Escape resets the state; Ctrl/Cmd-Z and Ctrl/Cmd-Shift-Z undo and redo. Double-click fits the view for ordinary figures without click/timeline actions. Keyboard 0 fits the view. Arrow keys operate focused handles and discrete sequences; Space toggles a timeline.

Pointer interactions do not leave a heavy focus border. Keyboard focus remains visible. Draggable points have subtle affordances and invisible touch hit targets at least 44 CSS pixels across after layout.

## Authoring

```js
r.svg({}, {theme:'light'})  // minimal by default
r.svg({}, {interaction:'toolbar'})  // explicit legacy presentation
r.svg({}, {controls:[]})  // suppress remaining parameter controls
r.svg({}, {clickStep:'step', timeline})  // click-through sequence
```

A recipe may declare `clickStep` itself. Its value must be an integer or choice parameter. Pass `clickStep:null` to disable the recipe's click-step default for an export. No new diagram-specific browser code is needed.

This is an interaction policy, not a second mathematical renderer. Keep handle definitions, parameter validation, exact label generation, timeline sampling, snapshots and static posters in their existing layers.

## Verification

- 170/170 automated tests and nine original mathematical examples passed.
- Standalone direct-manipulation acceptance: Chromium 149, 9/9; Firefox 151, 8/8. Chromium includes touch pinch/tap. No browser errors or external HTTP requests in the acceptance cases.
- Previous full-toolbar compatibility matrix: 16/16 in each browser (32 checks). Final cosmetic focus/tap adjustments were minimal-mode-only; the direct suite also checks explicit toolbar export.
- A resize measurement initially raced Chromium's resize callback. The final acceptance test waits for layout and still asserts the original touch-target size threshold.
- The RC fixture with a timeline is 104097 bytes and the bisection fixture is 92214 bytes. The RC regression cap is now 110000 bytes instead of 103000; the other compact-fixture caps are unchanged. The shared runtime carries both presentation profiles.
- WebKit, physical touch hardware and native ChatGPT interaction remain unverified.

## Evidence

Open the SVG examples as standalone browser documents (not in an image element or GitHub image preview) to interact offline:

- [Bisection click-through example](alpha5-evidence/bisection.svg)
- [RC circuit drag and playback example](alpha5-evidence/rc.svg)
- [Tangent screenshot, minimal](alpha5-evidence/tangent-minimal.png)
- [Tangent screenshot, full toolbar](alpha5-evidence/tangent-toolbar.png)
- [Bisection on a narrow touch viewport](alpha5-evidence/bisection-touch.png)
- [Triangle retaining only a necessary control](alpha5-evidence/triangle-fallback.png)
- [Direct-manipulation acceptance report](alpha5-evidence/direct-browser.json)
- [Full-toolbar compatibility report](alpha5-evidence/toolbar-browser.json)

Reproduce after building:

```sh
npm run verify
PLAYWRIGHT_MODULE=/path/to/playwright node checks/interaction-minimal.mjs chromium firefox
PLAYWRIGHT_MODULE=/path/to/playwright node checks/interactive-matrix.mjs chromium firefox
```
