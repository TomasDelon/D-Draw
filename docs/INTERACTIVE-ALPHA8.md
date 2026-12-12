# Exploring mathematical relationships

The alpha.8 gallery includes 28 diagrams with 112 named presets. It runs from one HTML file without a server or an internet connection. Download the file and open it in a current browser with JavaScript enabled. The four compiled diagrams require DecompressionStream. An image preview cannot run the interactions.

## Build and test

Use Node 20 or later.

```sh
npm ci --ignore-scripts
npm run verify
node checks/build-exploration.mjs
node checks/exploration-browser.mjs chromium firefox
```

For the last command, install Playwright with its browsers or set PLAYWRIGHT_MODULE to the absolute path of a compatible installation. The build writes the gallery at `output/exploration/Math-Diagrams.html`, with four standalone interactive SVG documents alongside it. Each browser run saves a JSON report in the same folder.

## How to explore

| Interaction | What to try |
| --- | --- |
| Discover a control | Move into the triangle. A ring appears around C. Leave the drawing to hide the ring. Click AB to keep the altitude visible. Touch and keyboard users can reveal controls by tapping or focusing. |
| Connect an equation to a drawing | Point to h under the sphere. Its cutting plane lights up. Move over the edge to highlight h. Try the linked circle and wave, the derivative graph or the saddle and its contour map. |
| Constrain a gesture | Drag close to a right angle, an integer or a tangent configuration. Hold Alt or disable Snap to skip magnetic stops. Intrinsic restrictions such as the unit disk and the number of trials remain in force. Select either coincident vector by keyboard. |
| Explore a detail | Zoom above 150% and then 250%. Look for extra construction lines, subdivisions, labels or derived quantities. Pinch or use the wheel for a specific location. Drag empty space to pan. In space, hold Shift to pan instead of rotating. |

Use Tab and the arrow keys for handles. Enter or Space toggles a focused construction. Press Escape to restore the initial figure or double-click the background to fit. Undo and redo operate on the current example. Switching examples remembers its state in memory, and opening the file again starts a fresh session. The SVG button saves a clean, static drawing of the current view. The gallery interface and contextual explanations stay outside that file.

## Implementation boundary

- `interactive/discovery.mjs` and `interactive/player.mjs` provide discovery, touch and keyboard behavior, tooltips, directional cursors, object selection and optional magnetic anchors for the minimal player. Static posters, toolbar mode and the original geometry stay separate.
- The minimal player exposes `setHints(boolean)`, `setSnapPoints({parameter: [values]})`, `highlight({handle, object})` and `highlight({})` to release a linked highlight. `md-target` identifies the active handle or object. `md-change` reports the updated snapshot. `historyState()` returns the undo and redo counts.
- `examples/exploration/originals.js` connects the four compiled examples to the gallery. Its bridge renders the trusted embedded documents in individual frames. The examples provide their own parameter anchors, expressions and extra quantities at higher zoom. Do not pass user-supplied SVGs to this loader.
- The other 24 examples use the shared inline SVG helpers in `examples/exploration/runtime.js`. Each study declares its parameters, presets, formulas, geometric constraints, hit regions and detail levels. These examples are gallery compositions, separate from the registered standalone recipe catalog.
- `scripts/modules.cjs` removes generated comments and trims indentation for the browser build. Literal contents, line breaks and the existing export size limits are preserved.

## Boundaries of verification

The gallery checks run offline with browser automation. They cover the two desktop engines, phone widths, synthetic touch input, the original embedded SVG checksums, named presets, formula links, zoom, keyboard control, drag and undo. They exercise representative gesture sequences. They do not certify every continuous position, physical device, browser or embedding host.
