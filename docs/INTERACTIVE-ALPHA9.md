# Alpha.9: stable mathematical presentation

This checkpoint implements the approved presentation policy across the 28-diagram exploration gallery. The four registered/custom compiled SVG documents keep their original mathematical engine, geometry, and export behavior; a reusable presentation layer is applied when mounted in the gallery. The other 24 gallery studies share the same formatting, pointer filtering, and focus policies.

## Rules

- Decimal formatting retains trailing zeros, normalizes negative rounded zero, and fixes precision by quantity instead of zoom. Two decimals are the continuous default; explicitly configured precision, integer counts and scientific notation for exceptional numerical cases are retained.
- Persistent formula DOM, tabular lining digits, reserved sign and integer columns. Width reservations have a finite capacity (normally two integer columns, three for angles and percentages); values exceeding the reserved capacity can still widen.
- Pointer-coordinate smoothing uses an exponential time constant of 19 ms, with original final pointer coordinates committed on release. Existing mathematical constraints and snapping still run after filtering. Multi-touch and reduced-motion input bypass the filter.
- Mathematical labels retain stable identity in the shared study renderer and interpolate translation over 150 ms. In embedded documents label positions are matched by normalized TeX identity and animated after redraw.
- Small construction changes fade in over 160 ms and out over 140 ms. The high-density sphere mesh is not cross-faded as individual triangles during redraw; its semantic focus and affordances still fade. Reduced-motion mode disables these presentation animations.
- Hover does not recolor the geometry: local emphasis uses the original stroke or fill. After 250 ms, meaningful linked focus keeps the relevant geometry at full original opacity, contextual structure at 65%, and unrelated geometry at 30%. Drag and keyboard interaction can activate focus immediately.
- Formula terms do not get a background capsule or underline. Terms with no available geometric target remain ordinary text. Mathematical explanations move to the optional Guide. The gallery's navigation and testing controls remain available.
- Static SVG exports omit transient affordances, focus styling and disappearing presentation-only elements. The base engine is intentionally unchanged in this checkpoint.

## Build and verification

```sh
npm ci --ignore-scripts
npm run verify
node checks/build-exploration.mjs
PLAYWRIGHT_MODULE=/path/to/playwright-core node checks/exploration-browser.mjs chromium firefox
```

All 181 regression tests and nine original mathematical example checks passed. Both browsers passed the 28 diagrams, 112 presets, and the existing interaction acceptance suite with no page errors or external HTTP requests. Chromium also passed the two-finger pinch check. Additional local Chromium checks in the evidence directory verify equal measured numeric width across 1.90, 1.87, 1.80, 2.00, -9.99, 10.00 and -10.00; persistent equation nodes during a Bézier drag; delayed semantic dimming; native construction fade; and all 28 layouts at a 390 px viewport. Touch is emulated, not verified on physical hardware.

The final HTML contains 534641 bytes and has SHA-256:
9e470194202451fe83f3e1c38009ead6c75f59fe9994f4ab54848e3d804c6662

The downloadable file matches this build. The implementation is a gallery-level presentation upgrade, not yet a default policy for every standalone SVG or an assertion of native ChatGPT interactivity. WebKit remains unverified.
