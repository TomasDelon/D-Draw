# Mathematical gallery

Open gallery.html offline to browse. Select a figure to explore it or save an editable SVG. Open Studio.html in the collection zip to edit its source. Use the original SVG file for recovery. An optimizer may discard its metadata.

From the SDK directory with Node 20 or newer, try

```sh
node generate-cli.cjs studies --find torus
node generate-cli.cjs studies gallery-torus-cycles
node generate-cli.cjs draw 'gallery(torus-cycles).view(30,-25).wireframe' torus.svg interactive
node generate-cli.cjs edit torus.svg above.svg replace -25 45
node generate-cli.cjs source above.svg
node generate-cli.cjs draw 'gallery(torus-slice).h(.2)' slice.svg animated
node generate-cli.cjs draw 'gallery(taylor)' taylor.svg static
```

- Use dark in Studio for the original gallery palette. The CLI uses its default theme.
- For spatial scenes use `.view(azimuth,elevation)` in degrees. Surface materials include `.wireframe`, `.translucent` and `.shaded`. Drag to orbit, scroll to zoom, press M to cycle materials and Home to reset. For a movable section use `cut(sphere(1),.38).gallery`. Drag the plane or Shift-drag to rotate.
- Linked views share a bounded parameter. Drag horizontally or use the arrow keys to vary it. The standalone animation sweeps through sampled values. Ordinary planar illustrations support pan and zoom.
- Open interactive SVGs directly to enable scripts. Static and animated SVGs need no scripts. Most animated curves and surfaces trace a point on a fixed projection. The marker is an overlay and can remain visible over an occluding surface. Animation is available only when the gallery offers Animate.
- These presets retain the mathematical content of each study. A camera edit changes the view. To construct different geometry use the drawing or space language.
