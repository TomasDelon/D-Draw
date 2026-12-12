# Alpha.10 presentation rules

Approved visual-refinement checkpoint, based on alpha.9. The 28-diagram gallery continues to use the four original compiled SVG documents and 24 shared studies; the mathematical engine, scene construction and original vector glyphs remain unchanged.

## Numeric layout
- Continuous measurements: two fixed decimals by default; angles: one decimal where appropriate; integer counts: zero. Numerical error/probability readouts may have a deliberately fixed higher precision; exceptionally unbounded Newton/intersection plot labels may use scientific notation.
- `quantities.js` declares display ranges by recipe and mathematical quantity (including detail rows). Fixed literals are not assigned generic signed fields. Reserve only the digits and sign admitted by the range, using an invisible sizer with the actual same font. CSS tabular numerals keep the visible digits aligned. A magnitude exceeding its declared display range is not clipped.
- Keep existing formula nodes and update their numeric content; do not animate the size or add decorative backgrounds/underlines.

## Interaction and focus
- Filter pointer motion with a 9 ms exponential time constant; dispatch the first filtered sample immediately, commit the true final pointer on release, retain mathematical constraints. Reduced motion and multi-touch bypass the filter.
- Labels follow the already-filtered mathematical anchor in the same update. Only a genuine relocation relative to that anchor uses a 65 ms ease-out; small offset changes update directly. Known compiled labels and shared handle-linked text have stable identities. Release settles at exact layout coordinates. The placement dead band avoids repeatedly animating small changes; not a new global collision solver.
- Mouse hover is based on actual screen-space target geometry (12 px for handles, 7 px for lines), independent of the larger touch hit areas. Only a nearby movable point gets a faint discovery cue. Local emphasis retains the mathematical color, without path blur or a universal glow. Deep focus follows a 240 ms dwell (180 ms for linked formula terms), or an intentional drag/keyboard/touch action. Context opacity is 80%, unrelated geometry 52%, using a 190 ms transition. The secant clip group is classified by its individual paths, not as one hovered object.
- Snap feedback uses the original color. Shared-study snap holds within a 1.35x release radius; Alt bypasses. Native SVG snapping retains the established constraints. Contextual hints are optional in Guide, off initially. Reading mode reduces reactive dimming and hints; direct manipulation remains available.

## Gallery
- Header Auto/Light/Dark control follows the OS in Auto and persists the selection when local storage is available. The shared studies use contrast-adjusted semantic colors; native frames initialize the actual existing renderer with the selected theme. Native theme changes preserve the mathematical parameters and view, but remount the renderer, so its native undo history is not migrated. Shared-study theme changes preserve their history.
- Visible toolbar: undo, zoom/fit, more-actions menu. Redo is only present when available. Reset, snapping and export remain accessible in the menu or keyboard shortcuts as appropriate. Guide contains optional presentation controls. Generic text below the illustration remains hidden.

## Verification
The browser suite tests the actual generated gallery offline. No external dependencies are required to open the HTML. The existing engine regression tests remain independent. This is a gallery-level implementation, not a change to every standalone interactive SVG player. Physical touch devices, WebKit and native ChatGPT interaction require separate validation.

### Verified results

- 181/181 regression tests and all nine original mathematical example checks.
- Chromium 149 and Firefox 151 each passed all 28 diagrams and 112 presets in both themes, actual gesture and keyboard checks, compact numeric widths, native theme switching, optional reading mode, and mobile emulation. Chromium additionally passed pinch zoom.
- The separate local matrix exercised 672 preset/zoom/theme combinations, with no numerical range violations, page errors, network requests or narrow-screen overflow.
- Final HTML: 555920 bytes; SHA-256 `b1ac390471ef4a4818e2c4818e65ca864a6adbbdb259464dafd3df8a08eabf6e`. Local artifact and Atlas build match byte for byte.
