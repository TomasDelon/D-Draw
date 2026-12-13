# R01–R20 author trial

The correction map contains only changed strings. For each edit, use the correction SVG if present and the first-pass SVG otherwise. The trial and edit commands verified generation. I did not test pointer gestures or animation playback in a browser.

| ID | Geometry, corrections and caveats |
| --- | --- |
| R01 | The three vertices of the inner triangle are derived midpoints. Moving C updates both incident midpoints. |
| R02 | P has a circular drag domain and Q is its orthogonal foot on the diameter. The edit draws PQ. |
| R03 | The bisector is an infinite line through the midpoint in the direction perpendicular to AB. The edit moves the segment endpoint and the end of playback to x=4 together. |
| R04 | Both intersections come from the circle intersection operator with opposite signs. The edit updates the drawn circle and both intersection definitions. |
| R05 | Arrow lengths are finite visual representations of rays. Two locked arc tracks give the bisector half the angle of B. The initial rays coincide at 0°, and the sampled angles include the 180° limiting case. The edit pairs the 30°–120° arc with the 15°–60° bisector arc. |
| R06 | The circumcenter and radius are derived from the vertices. Moving C changes both. |
| R07 | Both lines use exact anchor coordinates. The label command takes identifiers, so the equations appear as words and numerals. |
| R08 | The body diagonal joins opposite cube vertices. Its length is 4√3 and is written as an identifier at its midpoint. The edit adds a diagonal in the z=−2 face. |
| R09 | The native cut supplied the radius and spherical section. The correction uses a projected plane with an arc-constrained handle P to enforce the height bounds. P has coordinates (√(25−h²), h). The poster sample put P at (3,−4) and the opposite section endpoint at (−3,−4). The ellipse outline is sampled at 12 angles. The edit shows the derived center. |
| R10 | The native cone had the right dimensions, but samples at phases .25 and .75 exceeded the requested height interval. The correction uses a projected cone and a height track from 1 to 5 and back. The sampled section radius was 2.5 at height 1 and 0.5 at height 5. The section outline is a sampled ellipse, and the edit marks a dynamically sized radius. |
| R11 | The space diagonal runs from (0,0,0) to (6,3,2). The edit labels its exact length 7 in identifier form. Hidden edges use the same style as visible edges. |
| R12 | Both sources describe a projected cylinder with a height-constrained handle and an elliptical horizontal section. The first draw rejected the expanded 87-point input. Reducing the outlines from 12 to 8 samples still expanded to 59 points through the sum operations, and the one correction also failed with “Invalid points.” No axis edit was submitted. |
| R13 | The height joins the apex to the base center. Three short spatial points define the perpendicular marker. The edit draws the slant segment to the midpoint of the front base edge. |
| R14 | The initial intersection is empty since 3 > 2. The package also reports “Plane misses the sphere.” The empty first source records the impossible circle. Distance 2 would yield a tangent point, with no first SVG available for the CLI edit. |
| R15 | The first source uses the native draggable tangent. The edit replaces it with an exact quadratic Bézier and a locked parabolic track. The tangent goes through points at x=−1 and x=1 with ordinates −a²−2a and −a²+2a. Its marker is at (0,−a²). Samples included a=0, where the tangent remains defined. |
| R16 | The native study gives exact sine point positions and returns to x=0. It displays the tangent from the outset. The vertical projection is missing, and no edit was submitted for the already visible tangent. |
| R17 | The cubic is a polyline through exact values spaced by 0.25, including both exact turning points. The edit writes the coordinate pairs in identifier form. |
| R18 | The upper boundary is a line and the lower boundary is an exact quadratic Bézier. The fill has a sampled lower boundary. The edit writes the exact area 1/6 in identifier form. |
| R19 | The plotted branches use sampled polylines. Inversion gives the exact live reciprocal coordinate, and the two segments show its projections. Dragging uses the horizontal projection X as the handle. The edit changes the bounds to [2,5]. |
| R20 | Two segments give the exact absolute-value graph on the requested domain. The edit shows y=2 and marks both exact crossings. |

Commands run from `d-draw`

```sh
source ../.ddraw-import/env.sh
node output/v2/extracted/sdk/generate-cli.cjs capabilities --brief
node output/v2/extracted/sdk/generate-cli.cjs --help
node output/v2/extracted/sdk/generate-cli.cjs studies
node checks/author-trial.cjs output/v2/extracted/sdk output/cycle/sealed/prompts.json output/cycle/old-sol/first.json output/cycle/old-sol/first
node checks/author-trial.cjs output/v2/extracted/sdk output/cycle/sealed/prompts.json output/cycle/old-sol/fix.json output/cycle/old-sol/fix
```

Additional CLI calls used `studies --find <topic>`, `studies <key>`, `sample <source> <phase>` and `expand <source>`. Each edit was verified with `node output/v2/extracted/sdk/generate-cli.cjs edit <base.svg> <new.svg> <args from edits.json>`.
