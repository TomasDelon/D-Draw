# D Draw · Moving coordinates

Drag the blue corner in Rectangle.html or interactive.svg. Scroll to zoom, double-click blank space to fit and use Escape to reset the construction. Open animated.svg for script-free playback. The HTML embeds the standalone interactive SVG in its own document. Pasting its contents into the HTML body bypasses that document boundary.

## Geometry

The radius is 5. The second corner has local coordinates (−0.6, 0.8) relative to the first radius. Its distance from the center is therefore also 5. Each diagonal is a diameter. Equal bisecting diagonals give a rectangle. Its signed area is 40. At phase 0.2 the first corner has turned 72° from its initial 18° and reaches (0,5). The other three corners must be at (−4,−3), (0,−5) and (4,3).

The new local(A,B,x,y) operation expands into the existing affine and midpoint graph. When A moves, the center term follows it. A variable distance AB scales the local coordinates. The transformation stays rigid only for fixed |AB|. A circle control uses exact projected row bounds for a local point with fixed origin. Legacy sources retain their previous bounds.

## Verify the example

Extract SDK.tgz beside the example files and work from the extracted ZIP directory with Node 20 or newer. No runtime npm package is required.

```sh
node package/generate-cli.cjs help verify
node package/generate-cli.cjs check animated.svg rectangle.json 145
node package/generate-cli.cjs edit animated.svg reverse.svg replace 'spin(A)' 'spin(A,-1)'
node package/generate-cli.cjs check reverse.svg rectangle.json
```

The last command should exit with a failure at phase 0.2. Reversing the spin preserves all five length and area constraints. The position check catches the reversal. The 145 regular samples plus the explicit phase give 146 distinct world states. These checks assess the source. They do not prove continuous behavior or pixel accuracy.

## Independent observations

The packaged CLI and Studio matched in all three modes without viewport warnings. The interactive file and embedded HTML passed a pointer drag beyond the circle and a reset at 365 and 720 CSS pixels in offline Chromium. A browser check compared all four animated corners against an independent rotation at 145 phases. The largest error was below 0.057 SVG units. The GIF contains 192 frames over eight seconds. Seven decoded samples differed from the rasterized stills by at most 1.015 mean absolute channel units on a 255 scale over light and dark backgrounds.

Run node sdk/test-moving-frame.cjs and node checks/rigid-frame.cjs from the repository with the local browser environment. The direct rectangle is a development exercise. It adds no evidence to the retired qualification set. Keep D Draw 2.0 as the reference until independent requalification.
