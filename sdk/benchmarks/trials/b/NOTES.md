# Tangent and conjugation

- Pass `tangent.json` to `generateDiagram(spec, {mode: 'compiled'})`. Drag P over [−3π/2, 3π/2] radians. The tangent slope is cos x. Anchors occur every π/2.
- Open `conjugate.svg` as a script-enabled SVG document. Drag the blue point or focus it and use the arrow keys. The step is 0.1 or 1 with Shift. Scroll to zoom, press 0 to fit, or press Escape to reset. The green ring indicates coincident points on the real axis.
- `root.mathDiagram.setPoint(x,y)` clamps finite coordinates to [−6, 6] × [−4, 4]. `snapshot()` returns unrounded values. `exportSVG()` preserves the current coordinates in a script-free, full-view drawing.
- Direct submission uses the SDK default light profile with ID `complex-conjugate` and hash `e11e0a364df55c1690782d693ebc3b2832de41d80090642b2852549f7f081069`.

Both tangent formats compiled. Direct validation preserved the original bytes. Local DOM simulations checked sample points, pointer release, keyboard steps and static exports. Browser rendering, real gestures and host support remain untested in this authoring trial.
