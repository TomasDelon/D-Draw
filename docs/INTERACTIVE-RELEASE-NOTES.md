# 0.5.0-alpha.1

Research preview of standalone interactive SVG documents.

- Generate an interactive SVG from an existing registered recipe with one JavaScript function.
- Preserve the original poster for image-only viewers.
- Constrained tangent and lens handles, parameter controls, real 3D rotation, zoom, pinch, undo/redo and state snapshots.
- Original renderer and mathematical labels.
- 113 automated tests, nine example checks and 14 browser acceptance checks passed on Atlas.

The sample ZIP includes six recipe families in light and dark themes. Extract it and open an SVG in an ordinary browser. It is offline; no web service is needed. A chat or image viewer may display only the static poster.

Known limitations: dense 3D surfaces are slow during interactive updates, the current standalone bundle is large, and browser support beyond the tested Chromium environment is not established. The main branch and v0.4.0 remain unchanged. See docs/INTERACTIVE-SVG.md.
