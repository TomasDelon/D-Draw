# Sealed author trial

| ID | Geometry, appearance and correction notes |
| --- | --- |
| R01 | The three midpoint definitions follow C when it moves. The inner triangle uses a separate accent. |
| R02 | P stays on the radius-five circle. H is the orthogonal projection onto the horizontal diameter. The edit adds the dashed projection segment. |
| R03 | The bisector is of the segment from the origin to P. When P coincides with the origin, the displayed vertical line is the continuous extension of the bisector. The edit updates the endpoint and animation together. |
| R04 | Both circle-intersection branches are derived from the same centers and radii used for the circles. Sampled both branches after the radius edit. |
| R05 | The bounded arc starts at its lower angle. The bisector uses the direction of B plus the north unit vector, rotated back 45 degrees. This gives the upper internal bisector, including its limit when the two rays become opposite. At the initial position the three arrows overlap. The edit narrows B's angular domain. |
| R06 | The circumcenter and circumcircle follow the three vertices. Sampled equal distances to the vertices after moving C. |
| R07 | Both supporting lines extend to the viewport boundary. The label grammar encodes equations in identifier form. I moved from (1,3) to (2,5). |
| R08 | The cube is centered at the origin and the space diagonal connects opposite vertices. The spatial label reads FourSqrtThree. The edit joins opposite vertices of the bottom face. |
| R09 | The horizontal plane is bounded to offsets from −4 to 4. The edited marker is the foot of the origin on the moving plane. Sampled agreement with the section center. |
| R10 | The first source is empty because the documented cone cut sweeps the full height. The correction used a sliding plane at heights 1 through 5 and section vertices from intersections with cone generators. The renderer rejected the 16-vertex faces because spatial faces are capped at 12 vertices. |
| R11 | The wireframe uses vertex coordinates for side lengths 2, 3 and 6. The diagonal is accented and its edited midpoint label reads Seven. |
| R12 | The first source is empty because the documented cylinder cut couples its height to its radius. The correction modeled radius-two rims at heights 0 and 5, with a plane-driven section. The renderer rejected the 16-vertex faces. |
| R13 | The height joins the apex to the base center. The edit joins the apex to the midpoint of the front base edge. |
| R14 | A plane three units from the center misses the radius-two sphere. The requested intersection circle does not exist. At distance two the section is a single contact point. The first source is empty and there is no generated original to edit. |
| R15 | The native tangent study provides a draggable point on the parabola with the specified x range. Its tangent meets the y-axis at (0,−a²). The compact tangent study rejects point declarations, so there is no intercept-marker edit that preserves its on-curve control. |
| R16 | Coupled tracks give x and sin(x) with the same phase. Samples on both legs matched the sine curve. The edit derives its tangent direction from the cosine component. Standalone SVG playback interpolates sampled frames. |
| R17 | A 31-vertex polyline samples the cubic over the exact interval. The turning points themselves are exact. The coordinate labels use identifier text. |
| R18 | The first fill exceeded the polygon's vertex cap. The correction uses 12 vertices for the shaded area and retains the exact quadratic Bézier boundary. The fill has a small chordal approximation. The edited label reads OneSixth. |
| R19 | The source derives y = 1/x by inversion, with the x-axis projection as the intended drag handle, and samples the visible reciprocal branches with polylines. The first path exceeded the path arity limit. The correction split both branches into shorter paths, then encountered the aggregate Invalid points diagnostic. No edit was emitted. |
| R20 | The absolute-value graph consists of two exact line segments meeting at (1,0). The horizontal edit marks (−1,2) and (3,2). |

## Commands

From the repository directory:

```sh
source ../.ddraw-import/env.sh
node checks/author-trial.cjs output/cycle/frozen/package output/cycle/sealed/prompts.json output/cycle/new-sol/first.json output/cycle/new-sol/first
node checks/author-trial.cjs output/cycle/frozen/package output/cycle/sealed/prompts.json output/cycle/new-sol/fix.json output/cycle/new-sol/fix
```

For each entry in edits.json, ran the packaged CLI's `edit ORIGINAL.svg NEW.svg` with that entry's argument array. Used the corrected SVG for R18 and the corresponding first SVG for the other entries. All 15 edit commands succeeded. Used `source` and `sample` to check edited R04, R06, R07, R09 and R16, and sampled the R03 animation from its first source. Browser gestures and playback were unverified.
