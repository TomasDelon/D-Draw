# Auditing compiled model SVGs

`auditModel(svg)` in `sdk/model-audit.cjs` inspects a compiled SVG string and returns an array of warnings. It does not modify the SVG. A non-string input throws `TypeError`.

```js
const { auditModel } = require('./model-audit.cjs')
const warnings = auditModel(svg)
// Example: { code: 'text-collision', ids: ['label-a', 'label-b'],
//            suggestion: 'Move or shorten the overlapping labels.' }
```

Each warning has a stable `code`, an `ids` array of available SVG element IDs (possibly empty), and an actionable `suggestion`. Codes are `text-collision`, `clipping`, `low-contrast`, `costly-geometry`, `nonfinite-value`, and `audit-truncated`.

This is a quick heuristic, not a rendering or accessibility check. Label boxes assume a width of 0.6 times font size per character and a simple baseline. Collision and clipping checks cover plain text elements; clipping uses the root `viewBox`. Contrast compares text's explicit `fill` (or root fill, otherwise black) against root `background-color` (otherwise white), using a 4.5:1 threshold. Only hexadecimal colors and a small set of basic color names are recognized. Geometry is flagged when a path's `d` or polygon/polyline's `points` exceeds 50,000 characters. Nonfinite checks inspect common geometry attributes for `NaN`, `Infinity`, or overflowing numeric literals.

The audit does not calculate actual font metrics, transforms, nested text, inherited group styles, CSS, opacity, gradients, backgrounds beyond a simple full-view rectangle, clip paths, or path bounds. It can therefore miss problems or report false positives. Check the rendered figure, particularly when these features are present. It neither evaluates scripts nor fetches resources.

Work is bounded: at most the first 1,000,000 characters, 10,000 elements, and 500 plain text labels are inspected; at most 1,000 warnings are returned. `audit-truncated` reports input, element, and label limits when space permits. When the warning cap is reached, additional warnings, including truncation notices, may be omitted. For complete results on large figures, inspect smaller portions separately.

## Browser measurements

Run `await page.evaluate(sdk.auditGlyphs)` on an isolated SVG after rendering and pausing motion. In a browser the function also accepts a mounted SVG element. It returns root-relative ink boxes in CSS pixels, overlapping box pairs and a truncation flag. Use the same theme, fonts, zoom and physical width as the reader. The audit runs only on request.

The probe measures visible text and positioned spans one at a time in a transparent canvas at twice the viewport resolution. It uses a 32/255 alpha threshold. Its limits are 256 text elements, 16 million raster pixels and 8192 pixels on either axis. Web fonts unavailable to isolated SVG images, clipping paths, stroked text, animation, masks and text on paths can make these bounds inaccurate. Intersecting rectangles can include empty space between glyphs. The probe requires a browser that permits SVG data images.
