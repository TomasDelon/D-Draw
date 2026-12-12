# Interactive SVG research alpha.7: selective compilation

Based on alpha.6 commit `0f46de7`.

## Results

The new Node-only `compileRegistered(id)` API compiles selected registered recipes with their original geometry and poster but without the full catalog or general-purpose MathJax typesetter in the browser payload. Two pilots are supported.

| Illustration | Full SVG (bytes) | Selective SVG (bytes) | Reduction |
| --- | ---: | ---: | ---: |
| Vector projection | 999733 | 87717 | 91.2% |
| Sphere section | 1740915 | 812883 | 53.3% |

The full player script occupies 985293 bytes in each reference export; the selected scripts occupy 73277 and 57261 bytes respectively. The sphere's unchanged poster accounts for 755622 bytes. These measurements compare exports using the same final player source, not a change in geometry resolution.

A new directly draggable secant illustrates the limit toward a tangent. Continuous geometry uses the same fixed projection for the curve, secant, point Q, and drag mapping. Numeric formula templates preserve exact MathJax glyphs.

The gallery includes four actual exported SVGs in one self-contained HTML file (412075 bytes). Embedded compressed payloads match the original SVG bytes by checksum. The page adds a layout-only resize bridge to each loaded document, because local-file blob origins may prevent direct parent DOM access. The bridge sends only viewBox dimensions and a bounded error string, and the parent validates the originating iframe. It does not alter the mathematical state, artwork or interactions.

The focused-handle cleanup bug discovered during the previous HTML test is fixed. The compact RC fixture still satisfies the existing 110000-byte cap (109947 bytes).

## Evidence

- [Interactive HTML gallery](alpha7-evidence/interactive-examples.html)
- [Selective renderer comparison report](alpha7-evidence/selective-browser.json)
- [Embedded HTML acceptance report](alpha7-evidence/example-page-browser.json)
- [Selective compiler API and reproduction](SELECTIVE-RECIPES.md)

## Verification

- 181/181 automated tests and nine original mathematical examples.
- 34 paired comparisons in each of Chromium 149 and Firefox 151: identical state, live SVG artwork, static export and control visibility in both themes. No browser errors or external HTTP requests.
- 6 HTML gallery checks in each engine, including real mouse gestures, responsive layout and focused sphere handle cleanup. Both ran with networking disabled. Four embedded SVG checksums verified.
- Native ChatGPT execution and WebKit remain unverified.

## Next priorities

Extend selective compilation beyond the two registered pilots; reduce the 3D vector poster payload without losing detail; expand mathematical object interactions and run controlled independent AI-authoring comparisons.
