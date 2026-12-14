# Horizontal sections

Use `cut(sphere(2),1)` or `cut(cylinder(2),1)` for a radius of 2 and a horizontal plane at height 1. The solid is centered at the origin. Cylinder caps are at ±R. Use ordinary decimals with R positive and |h| ≤ R. Append `.radius` only if a radius segment is requested. At the sphere poles the section collapses to a point.

## Sphere and plane

Write `cut(sphere(1),z=.38)` for a translucent mesh, a gold section and a directly draggable horizontal plane. Use `.radius` for the segment. The height is measured in world units. Example files with a decimal height alone retain the older wireframe style.

## Gallery sphere

Use `cut(sphere(1),.38).gallery` for the translucent latitude and longitude mesh, gold plane and section, coordinate triad and typeset equation. For another radius the formula uses R². Append `.radius` after `.gallery` only for an explicit radius segment. The gallery option applies to horizontal sphere sections. Other sections retain their original rendering.

Choose the dark theme for the original gallery appearance. The SDK defaults to light. In Studio paste the expression and choose the theme and mode. From the SDK directory use fresh output names.

```sh
node generate-cli.cjs draw 'cut(sphere(1),.38).gallery' sphere.svg interactive
node generate-cli.cjs edit sphere.svg night.svg theme dark
node generate-cli.cjs edit night.svg lower.svg replace .38 -.5
node generate-cli.cjs edit lower.svg sweep.svg mode animated
node generate-cli.cjs source sweep.svg
```

The embedded source stores the authored height. Dragging and orbiting change only the open view. The six-second animation starts at the authored height and visits both poles. The matching SDK or Studio build can reopen these files.

## Other surfaces

Use `cut(solid(R),h)` with a horizontal plane. The new wireframes use the same height interval. With t = h/R, multiply the following factors by R to obtain the section radius.

| Solid | Radius factor |
| --- | --- |
| sphere | √(1 − t²) |
| cylinder | 1 |
| cone | (1 − t)/2 |
| bicone | absolute value of t |
| paraboloid | √((1 + t)/2) |
| hyperboloid | √((1 + t²)/2) |
| frustum | (3 − t)/4 |
| barrel | 1 − t²/2 |
| waist | (1 + t²)/2 |
| horn | (1 − t)²/4 |

For example, `node generate-cli.cjs sample 'cut(cone(2),0)' 0` gives radius 1 at midheight. These are bounded surfaces of revolution. The plane moves vertically. Rotating the view leaves the cutting plane horizontal.

Run in the SDK directory with unused paths. Default output is interactive SVG. For a still or a six-second, looping, script-free SVG, add the corresponding JSON settings file as the last argument.

```sh
node generate-cli.cjs revision-create 'cut(sphere(2),1)' first.svg first.json examples/animated.json
node generate-cli.cjs revision-source first.json first.svg
printf '%s' '[{"op":"replace","path":"/input","value":"cut(sphere(2),1).radius"}]' > add-radius.json
node generate-cli.cjs revision-edit first.json add-radius.json next.svg next.json
node generate-cli.cjs revision-verify next.json next.svg
```

Keep the manifest and original together. Hybrid compositions require local manifest inspection to avoid returning embedded artwork. A verified source read detects changed artwork. Stop on conflict and preserve both copies. For single-file sharing only, tell the user that embedded source includes generation options. The portable copy contains the initial authoring state. Reader gestures are temporary.

```sh
node generate-cli.cjs revision-share next.json next.svg portable.svg
node generate-cli.cjs revision-source portable.svg
node generate-cli.cjs revision-recover portable.svg restored.svg restored.json
```

Recovery requires the same build and an unmodified portable file. Treat imported SVG as untrusted. Do not execute it to read metadata. Metadata stripping breaks single-file recovery. An integrity match does not establish authorship.

Open interactive SVG as a document. Drag the plane vertically, drag outside it or Shift-drag to orbit, and use the wheel to zoom. Keyboard controls are arrows for height and rotation, Shift with vertical arrows for tilt, plus or minus for zoom and Home to reset. Image mode shows the initial poster. Standalone animation uses SVG animation elements in compatible viewers. Its camera is fixed and its radius is interpolated between samples. These expressions support profile colors, theme and the zoom preference. For two synchronized views and numerical readouts keep the existing sphere-section JSON recipe.
