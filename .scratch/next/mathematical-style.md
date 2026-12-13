# Mathematical illustration direction

Tomás flagged distorted lettering, detached edge labels, the secant crossing its labels and a gallery dominated by charts. The first handoff's rotation and parity drawings are the visual references. Start with a mathematical relationship, fine strokes, a restrained palette, an equal geometric scale and only the annotations the explanation needs. Check actual ink and the changing geometry together. A valid export alone cannot establish readability.

Studio opens with fifteen constructions. The full catalog stays searchable. Keep graphs and statistical studies available on request. Gallery framing uses initial artwork bounds. Playback and exports preserve the motion window.

The graph renderer reserves space for natural text advances. It measures candidate offsets along the local normal of the edge, including the width and height projected onto that normal. Word labels no longer have rounded boxes. Mathematical states keep their circles. Position estimates still depend on the viewer's fonts and crowded labels need inspection.

Automatic planar labels consider the circumference as well as straight segments. For a line crossing a circle, each branch places its label past its own end of the chord. The normal component varies smoothly with signed distance from the center. Explicit directions take precedence. Existing authored fixed labels are supported. Fourteen geometry studies now use automatic placement.

## Regression checks

- Run `node checks/figure-style.cjs` to check natural graph labels and 122 secant states, including tangencies.
- Build Studio with `node sdk/scripts/studio-build.cjs` and run `node checks/figure-style-browser.cjs`. Check the math selection, full search, mobile width and both themes in Chromium, WebKit and Firefox. Inspect actual text rectangles. One WebKit environment reported a positive text advance for invisible glyphs with the generic serif fallback.
- The previous scientific, 2.0 and RC2 archives all reopened through the SDK and Studio. A historical drawing is checked against its original bytes. A new compilation uses the current layout.
- The inline review uses the same SVG geometry with a tighter viewing window. The release collection includes the full editable versions. The statistical renderer retains its specialized scales. General label optimization for arbitrary dense diagrams remains open.
