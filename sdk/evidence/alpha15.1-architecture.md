# Alpha.15 architecture: portable mathematical documents

## Decision

The unit of generation is an independently compiled SVG document. The compiler runs in Node, while the result uses ordinary SVG, JavaScript and browser DOM APIs. Neither authoring nor rendering depends on a particular application or AI service. Keep the existing HTML export as a convenience host, not the mathematical artifact. Sequential generation remains the default; bounded parallel batches reuse the same independent compiler.

## Implementation

```
registered recipe or validated data-only curve spec
                 |
          mathematical validation
                 |
      dependency selection and scene capture
                 |
       independent SVG document compiler
            /                   \
   initial static poster    selected live runtime
            \                   /
          portable SVG with state API
                 |
      object document / sandboxed frame / other
           script-enabled SVG viewer
```

The retained-study geometry functions now use one `study-core.js` primitive contract for both the Node-side poster and live DOM renderer. The original 24 retained studies and the two declarative curve examples use this core. Native triangle, vector, secant and sphere keep the exact original vector MathJax renderer and native interaction implementation recovered from alpha.13. Their provider generates matching initial-state posters in Node. The original default light native posters are retained where appropriate. This avoids forcing a separate browser or app runtime into compilation.

`svg-host.js` is the common document adapter: linked formula readouts, stable numeric slot widths, scoped keyboard interactions, lifecycle, current-state static export and the small versioned state/command surface. It does not import HTML navigation, a framework or a remote service. `host.mjs` is an optional browser mounting adapter; a standard `<object>` needs no adapter. The iframe bridge validates the source window and exposes a bounded set of commands rather than evaluating host-provided code.

## Measurements

All sizes are actual decimal bytes of independent SVG documents, including static fallback artwork and the selected compressed runtime.

| Artifact | Bytes |
| --- | ---: |
| Smallest selected retained study | 25560 |
| Declarative cubic tangent and normal | 42608 |
| Declarative sine secant | 43065 |
| Native orthogonal projection | 104071 |
| Sphere section with preview fallback | 318032 |
| Sphere section with full fallback | 833933 |

22 of the 26 retained/declarative studies are below 50000 bytes. Large spatial posters still dominate the upper end of file sizes. The explicit preview poster option reduces sphere bytes by 61.9%, with no reduction to the native full-detail current-state export. The compressed SVG runtime needs DecompressionStream; uncompressed output is available. The retained HTML collection is 196216 bytes, essentially the same size as alpha.14.

## Verified behavior

- 10 existing compiler contract groups, plus new portable compilation contracts. All 30 illustrations compile independently in both themes with script-free initial static alternatives. Sequential and bounded parallel SVG builds are byte-identical.
- 60 actual `image/svg+xml` document mounts through `<object>` in Chromium 144, with 224 named preset transitions; zoom, fit, reset, and current-state static SVG export. The dark matrix uses a mobile-width host.
- 20 distinct positions from 20 pointer samples in the declarative tangent/normal document, unchanged static curve node and normalized perpendicularity dot product about 1.54e-16. Undo restores the original coordinate.
- Dark native sphere preset and top-down fallback, static `<img>` poster, uncompressed script mode, escaped user label text.
- Two isolated sandboxed SVG documents mounted concurrently; verified independent mathematical state, request/response handshake, zoom, static export and disposal.
- Existing HTML regression: 56 exact initial artwork comparisons with alpha.13 and 224 preset renders. Gesture suite verifies the existing native sphere retained mesh, continuous height, exact secant limit, static geometry retention and caption replacement.
- No page errors or external HTTP requests in those tests. The HTML sphere gesture run recorded 16.7 ms median frame gap and 50.1 ms maximum; this is one local run, not a universal performance guarantee.

## Remaining work

This version unifies the hosting, document contract and authoring workflow; it does not yet replace both underlying geometry engines with one mathematical scene graph. The declarative DSL still covers curve studies only, not arbitrary mathematical families. The next steps are typed geometric and linear-algebra primitives, a general 3D scene contract and smaller vector mesh serialization. Native factories remain a recovered, editable source snapshot; this package has not been merged into the historical ESM repository. No native ChatGPT behavior is assumed or required. Browser validation in this checkpoint used Chromium; direct top-level navigation, Safari, Firefox and physical touch devices remain unverified. A host that disallows active SVG can use the static artifact instead.
