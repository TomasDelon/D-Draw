# Sol development trial

Both JSON maps target the original briefs. The keys with empty source strings are deliberate omissions. The trial runner generated 17 SVGs from the first map and 19 from the corrected map. Generation confirms the packaged SDK accepted the source. Gesture behavior and SVG playback were not tested in a browser.

| ID | Coverage in the corrected pass |
| --- | --- |
| D01 | Empty. The documented intersections require fixed defining points, and the marks would also need to disappear outside the circle. |
| D02 | The angular handle traverses 330° to 395° on a fixed control arc. A separate horizontal segment control translates the circle and the derived point P. A 13-vertex polyline marks the corresponding moving arc. |
| D03 | Incircle and projected tangency feet use the exact 3–4–5 triangle proportions at twice scale. All three radii carry the symbolic label r. |
| D04 | Four-second cosine and live bisector. Replaced an unsupported rotation about a moving center with the sum of the midpoint and a quarter-turned difference vector. Sampled the right extreme, eighth phase and left extreme. |
| D05 | Empty. The documented line intersection requires fixed inputs. The slope domain also crosses the singular parallel case and needs conditional visibility. |
| D06 | Exact reflection and dashed correspondence guides. The SDK rejected prime glyphs as label identifiers. The reflected points use the suffix p. |
| D07 | Exact vector-sum construction and diagonals with the stated box domain. At the initial position C=(3.5,2) and the diagonal midpoint is (1.75,1). |
| D08 | Exact tangencies at (1.8,±2.4) with perpendicular radii and right-angle markers. |
| D09 | Orthogonal feet on infinite sidelines and dashed extensions. P uses the stated edit domain [−1,5]² for the initial drawing as well. |
| D10 | Empty. The documented circle intersection rejects a moving center. The common chord would also need conditional visibility. |
| D11 | Inclined sphere cut; the plane itself is the drag target. No separate slider widget is present. The sampler reaches −5 and +5 with normal (2,−1,2)/3. A probe for the prompt's later perpendicular edit failed because the moving plane cannot also define a foot. |
| D12 | Empty. The spatial cube has hidden-edge styling, but the documented plane driver is a sphere section. |
| D13 | The legacy cone section uses z shifted by −2. The cut is at −1 in that frame and the sample radius is 1.5. The SDK supplies a marked radius. A separately marked axis was not verified. |
| D14 | Empty. Spatial line geometry can be drawn, but no authored height driver for a line–plane intersection was found. |
| D15 | Empty. The packaged cylinder section is horizontal and its cap heights are tied to the radius. |
| D16 | Exact tetrahedron and triangular face. Sampled the three section vertices at distance 2 on the coordinate axes. |
| D17 | Empty. Fixed plane projection and camera orbit are supported; a separate plane-tilt control was not found. |
| D18 | Empty. The documented spatial animation moves section height or revolves the camera. A normal-only spin at fixed inclination was not found. |
| D19 | Two static views constructed from projected vertices of the same pyramid and section. These are orthographic drawings assembled in one planar viewport, with no live camera settings. |
| D20 | Empty. No ellipsoid section with two planes sharing a control was found. |
| D21 | Exact attached tangent computed with synchronized first, second and third harmonics. The displayed cubic is a 17-point interpolating polyline. The drawing marks both extrema and the inflection. Reducing the polyline from 33 to 17 vertices resolved the first pass's schema rejection. |
| D22 | Exact parabola via quadratic Bézier. A synchronized second harmonic gives the secant point, with explicit increment segments and a continuously extended secant direction at h=0 given by the derivative. Samples included both control endpoints and coincidence. |
| D23 | Exact sine tangent and cosine-driven x over six seconds. The line's tilt indicates slope sign, with no additional positive, zero or negative markers. |
| D24 | Positive and negative triangular regions receive different fills, with their common zero marked. |
| D25 | Empty. No compact drawing form was found for a configurable count of Riemann rectangles with both readouts. |
| D26 | The open endpoint is a hollow ring, and the isolated value at (1,0) is labeled Removable. Small visual gaps accommodate the ring. |
| D27 | Five-second ellipse; the arrow is half a second of velocity, computed by a linear map of position. Sampled the initial and quarter-turn arrows. |
| D28 | Exact quadratic Bézier with a superimposed dashed quadratic Taylor curve and a separately styled linear tangent. |
| D29 | Empty. No compact source form was found for a shared control across a graph and accumulation panel. |
| D30 | Static sampled semicircle trace with exact endpoints, apex, and horizontal top tangent. |

Discovery used the packaged skill's SKILL.md, GUIDE.md and drawing, constructions, curves, direct authoring, sections, space, compact and revisions references. CLI calls used `capabilities --brief`, `--help`, `studies` and the individual keys harmonic, parallelogram, chord-slope, limit, cubic, cosine, orbit and mirror. Targeted `expand` probes checked arc translation, moving-center circles, intersections, labels, space plane dependencies, curve syntax and traces. Targeted `sample` calls checked phase positions and the section parameters listed above. A structured `draw` and `sample` probe reported MD_SCHEMA for the original D21.

From the d-draw directory both passes sourced `../.ddraw-import/env.sh` and called `node checks/author-trial.cjs output/v2/extracted/sdk output/cycle/dev.json output/cycle/devsol/<pass>.json output/cycle/devsol/<pass>` with pass names first and fix. The initial local serialization attempt used an unavailable `python` executable and the runner reported a missing JSON file. The next invocation used `python3` and produced the recorded first pass. Errors for empty sources are runner fallbacks. Interactive empty cases reported “Unknown registered diagram”, and animated empty cases reported “Unknown generation mode or format”.
