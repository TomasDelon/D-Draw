# Compact interactive figures

Use one JSON object with `revision-create` or `generateDiagram`. Optional `id` and `title` override defaults. Use distinct IDs in collections. Put appearance in SDK settings.

- `{"kind":"projection","vector":[3,4],"onto":[1,0]}` projects onto a line through the origin. Its direction must be nonzero. The sign of the direction does not change the line. The viewport covers the drag domain.
- `{"kind":"sphere-section","radius":2,"height":1}` intersects the sphere with z = 1. Drag over the full diameter. Radius defaults to 1.
- `{"kind":"curve","curve":[0,0,0.5],"at":1,"normal":true}` draws a tangent and optional normal. Coefficients start with the constant term, up to degree six. Default drag domain is [-2,2].
- `{"kind":"curve","curve":"sin","at":[0,1]}` draws the tangent at P and the secant PQ. At coincident points the secant slope is the derivative. Sine and cosine use radians, defaulting to [-π,π]. Use `"domain":[lo,hi]` for the draggable interval. The plot extends slightly beyond it.

Start with the unnumbered arrowed axes for curves. Omit the equation, grid and numerical values unless useful to the question. Add `"showFunction":true` for the curve equation. Request quantities by name in `readouts`, for example `["x","slope"]`. Curves support x, y, slope and, with two points, secantSlope. Projections support length, projection, residual and angle. Sections support height, radius and area. Set `{"profile":{"ticks":"always"}}` in the settings file to number axes. Grid and axes can be switched independently.

Edit `/input/at`, `/input/onto` or `/input/height` in a revision. Use the full spec for explicit viewports, bounds, styles or additional constructions.

In a full repository checkout, `node cli.mjs sdk/examples/oscillator.json --gif` exports both SVG and GIF. GIF requires FFmpeg with librsvg, a single numeric `at` and an explicit domain. The SVG starts at `at`. The GIF moves from the lower to the upper endpoint and back with a cosine ease over three seconds. This is a parameter sweep, not a physical time calibration.
