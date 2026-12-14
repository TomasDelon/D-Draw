# Similar triangles on a moving segment

Open Similar.html in a browser. Drag B to change the outer triangle, then drag P along OB. The smaller triangle stays similar. Scroll to zoom, double-click the background to fit and press Escape to reset the construction. Open animated.svg for eight-second script-free playback.

## What stays true

P divides OB at a fraction t between 0.20 and 0.86. Q divides OC at the same fraction because the two local coordinate transformations use the same coefficients. Thus PQ is parallel to BC, and the area ratio is t². Initially t is 0.58. Halfway through playback t is 0.82. The area ratio changes from 0.3364 to 0.6724.

The moving slider stores a single fraction. Dragging projects onto the current segment and clamps to the declared bounds. A collapsed segment has no unique inverse. Its slider handle is temporarily removed and its fraction survives separation or reversal. The host parameter for P is PT. Fixed segments keep their existing coordinate controls and also accept a fractional motion target. Append lock() to bind the draggable points to their joint timeline. The supplied interactive drawing keeps the controls independent.

## Reproduce and edit

Extract SDK.tgz inside the unzipped directory. With Node 20 or newer, run these commands from that directory.

```sh
node package/generate-cli.cjs check animated.svg similar.json 145
node package/generate-cli.cjs inspect interactive.svg P
node package/generate-cli.cjs patch interactive.svg revised.svg '{"op":"set-fraction","target":"P","value":0.4}'
node package/generate-cli.cjs check revised.svg '[{"at":["P",0,[3.2,-0.16]]},{"onSegment":["P","O","B",0.2,0.86]}]'
```

Source checks sample planned motion. They do not prove every possible interactive state. The onSegment check uses world distance to the allowed part of the segment. At coincidence it verifies membership at the single endpoint. The original starting-position rule intentionally needs updating after a revision.

## Verification

Run node sdk/test-moving-slide.cjs, node sdk/test-moving-slide-browser.cjs and node checks/moving-slide.cjs from the checkout with the imported runtime. Pass the extracted SDK directory to the last two scripts to test a package. The final script accepts an optional second package for historical rebuild checks.

- Geometry tests checked parallel sides and the area ratio at 145 phases, including nested controls and reversed endpoints in additional cases.
- Offline Chromium checked zoomed pointer drags, keyboard input, bounds, collapse, reversal, path locking and script-free playback at widths 365 and 720. Maximum measured proportional-position error across 97 playback phases was below 0.001 SVG units.
- Studio matched the extracted SDK in twelve combinations of theme, motion lock and export mode. Twelve earlier revisions rebuilt byte for byte.
- The 640 × 360 GIF decoded to 192 frames. Across five sampled frames the largest mean channel error relative to rasterized stills was below 0.424 on a scale of 255.

This is a local development build. Physical touch devices, arbitrary combinations of constraints and independent qualification on fresh briefs remain unverified. D Draw 2.0 remains the reference.
