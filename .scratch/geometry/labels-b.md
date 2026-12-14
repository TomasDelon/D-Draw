# Geometry B · Issue 08 labels

`symbol(object,expression[,side])` adds a fixed mathematical annotation to a
point, a straight stroke or a rim in an existing drawing. A planar point on
an arc follows its current parameter. A circular spatial section uses the
first point of its projected rim. Subscripts use smaller lowered type.
Fractions use two rows and a vector rule. Numerical readouts retain their
own update path.

The layout chooses a single offset from the requested side or four automatic
sides. It evaluates conservative glyph rectangles against points, strokes,
other symbols and SVG edges over samples of the planar drag domains or
spatial orbit and slide. The fixed offset follows the object's projection
each frame, with continuous edge clamping. The compiler includes the
additional label program only in opt-in drawings.

## Reproduce

From the repository root:

```sh
source ../.ddraw-import/env.sh
source ../.ddraw-import/browser-libs/env.sh
PLAYWRIGHT_BROWSERS_PATH="$PWD/../.ddraw-import/pw" node sdk/test-smart-labels-browser.cjs
node sdk/test-drawing.cjs
node sdk/test-space.cjs
node sdk/test-spatial-motion.cjs
node sdk/test-revision.cjs
```

The Chromium test opens standalone revision SVGs at a 320 px viewport. It
measures glyph rectangles and offsets, drags through three strokes, checks
the numerical readout separately, checks two branches at planar tangency,
and moves a circular section to zero radius. It also seeks script-free
playback to confirm that the spatial SVG moves the symbol.

| Motion | Frames | Largest measured offset change |
| --- | ---: | ---: |
| Planar pointer slide | 25 | 0.000008 CSS px |
| Spatial full 360° keyboard orbit, point | 25 | 0.000022 SVG units |
| Spatial full 360° keyboard orbit, segment | 25 | 0.000040 SVG units |
| Spatial plane slide | 41 | 0.000024 SVG units |

The largest changes are below one ten-thousandth of a unit in the tested
scenes. The full orbit returned to its starting layout. Explicit above,
below and left were exercised. The planar slide checked the glyph bounds
against all three crossing strokes. Six pre-edit static and interactive
artifact hashes matched exactly for planar, spatial and sliding spatial
legacy sources. Six new revisions rebuilt byte-for-byte across static,
interactive and animated SVG.

Compared Chromium renders with the handoff `references/viewers/Rotation.svg`.
Both use restrained italic annotations and thin strokes. The handoff puts
its coordinate expressions in a left-hand legend. The tested symbols are
on the drawing near their anchors, with changing values in the readout row.
The fraction stayed readable as two separate rows with a short rule.

## Limits

Collision avoidance is best effort. Font metrics are conservative estimates.
Sampling varies one planar handle at a time and samples the spatial orbit at
the authored elevation and zoom. At extreme zoom or when an anchor reaches
the SVG edge, edge clamping can reduce the available space on the chosen
side. Dense strokes, legacy labels, and different system fonts can leave
overlaps. Planar axes and ticks are outside the symbol collision model.
Browser verification covers Chromium. The portable SDK is covered. Studio now renders the same planar symbols. Run `node checks/experiment-symbols.cjs` after building Studio to compare static and interactive bytes and reopen both in Chromium.
