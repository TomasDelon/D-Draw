# D Draw Studio

Open **index.html** in the extracted collection. No installation or server is needed for the editor. If a chat client shows source code, save the HTML file and open it directly in a browser.

Studio opens with a selection of mathematical illustrations. Search reaches the full collection. Use the “Graphs” and “Data and statistics” filters to open the specialist examples. The gallery fits the initial geometry into each thumbnail. Exports keep the full window for dragging and playback.

## Start with a scientific question

Search by study key. For each of these examples you can save the source, make a local edit and export an editable copy.

| Question | Study | Try this |
| --- | --- | --- |
| What if a line no longer crosses a circle? | cycle-plane-line-circle | Drag the handle past tangency and back. The two branches disappear and return in the correct order. |
| Where does a perpendicular land on a moving plane? | cycle-space-perpendicular | Select Interactive and drag the plane. Orbit below it with Shift-drag. Change the coordinates of P. |
| Which strings does this automaton accept? | cycle-graph-parity | Compare each loop and reciprocal arrow. Change the accepting state from E to O. |
| How do two cameras show the same section? | cycle-space-pyramid-views | Edit one camera angle. Each panel has its own source. |
| What does a tied observation do to a CDF? | cycle-data-shelter | Watch the moving probe, then change one of the repeated observations. |
| How does velocity relate to a circular path? | cycle-science-circular-motion | Pause the animation at a quarter turn and inspect the direction of the arrow. |

Use [graphs](sdk/skills/math-diagrams/references/graph.md) for compact automata, networks and causal diagrams. Use [data](sdk/skills/math-diagrams/references/data.md) for measured quantities with explicit units. Graphs and panel comparisons use static SVG. The CDF sweep also supports animated SVG. A missing reading is represented by `null`.

From the extracted folder, run `node sdk/generate-cli.cjs studies --best "parity"` to get one editable source with its recommended mode. In an MCP client use `get_study` with `best`. The client can request numerical values from `draw_study` before generating an SVG.

## Try the new geometry

Search for **case-47**. Drag the translucent plane to change the section. Shift-drag to orbit through either pole. Use the wheel to zoom and Home to reset. Append `style(H,warning)` on its own line. Switch between static, interactive and animated exports. Only the interactive file uses JavaScript. For an exact starting position, change the last number in the plane equation and save the source. Gestures are temporary.

```text
space()
S=sphere(2)
H=plane(0,.6,.8,1)
cut(S,H).radius
```

The plane equation is 0.6y + 0.8z = 1. Its normal has length one, so the circle has radius √3. [Spatial syntax](sdk/skills/math-diagrams/references/space.md) covers the supported solids, bounded wireframes and camera controls.

In **case-07**, drag P off the inclined line and past its endpoints. The point stays on the segment. In **case-10**, moving C moves the orthocenter H. In **case-26**, the two arrows share a tail and the second rotates twice as fast. **case-37** highlights a cube diagonal. Try `style(diagonal,tertiary)`. Dashed hidden edges apply to individual convex solids. Separate objects can overlap.

## One drawing, three uses

Choose **Sphere section** in the study list. Drag the plane vertically, Shift-drag to rotate through the poles, and scroll to zoom. Click inside the figure and press Home to reset the camera. Replace the source with the following expression.

```text
cut(paraboloid(2),-.5).radius
```

Select **Animated** to play the loop. Move the slider to pause at a calculated position. You can inspect the section area or save that frame. The main SVG download still contains the entire loop. **Static** exports a poster at the starting position.

Select **Triangle altitude**. Drag C and watch H move. Add a midpoint to the base by appending one new line.

```text
M=mid(A,B).below.tertiary;labels(M)
```

Use **Save editable SVG** to keep the source and settings in the file. Open it again with **Open file**. Use **Plain SVG** for a reader who should not receive your source or comments. Reader gestures are temporary. Keep a .dd file to retain your source when the tab closes.

## Constrained dragging

Choose Elliptic orbit geometry. Drag the point toward either focus. It must stay on the ellipse. The last line, `lock()`, couples manual motion to the animation. Remove that line to explore the full drag box. For a secant with synchronized endpoints, try Even function chords. Moving either endpoint moves the other one.

Earlier editable files preserve their original behavior. To upgrade a construction or curve with planned motion, open a copy, append `lock()` after its motion commands, and save a new editable SVG. Keep the prior file for rollback.

## For an AI or a terminal

Give the agent the SDK folder with its [skill](sdk/skills/math-diagrams/SKILL.md) and [language guide](sdk/skills/math-diagrams/references/drawings.md). Ask it to read the source, make a small change, verify the result and retain the original. The examples below run from the collection root with Node 20 or later.

```sh
node sdk/generate-cli.cjs studies
node sdk/generate-cli.cjs source drawings/light/altitude-interactive.svg
node sdk/generate-cli.cjs edit drawings/light/altitude-interactive.svg next.svg append 'M=mid(A,B).below.tertiary;labels(M)'
node sdk/generate-cli.cjs revision-verify next.json next.svg
node sdk/generate-cli.cjs revision-share next.json next.svg editable.svg
```

The CLI keeps an SVG and matching JSON as a pair. Open the **editable.svg** copy in the editor. Custom design profiles require the SDK. Keep manual SVG edits separate. A failed integrity check protects work that cannot be reproduced.

## What is inside

- **drawings** contains light and dark examples. Open interactive SVG as its own document so its script can handle gestures. An image element shows its poster. Animated SVG plays without scripts where the viewer supports SVG animation.
- **gif** contains 13 ready-to-use examples in the candidate with GIFs. These examples use a white background to preserve translucent surfaces. The CLI uses local FFmpeg with librsvg and keeps binary transparency, which can drop faint fills.
- **sdk/examples/studies** contains all 179 short sources. The SDK needs no runtime npm packages for this workflow. The full source checkout supplies development tools and the optional MCP server.
- **exports.json** lists file hashes and revision IDs. **sdk/THIRD-PARTY-NOTICES.md** and **sdk/MathJax-LICENSE.txt** describe bundled materials.

Only open interactive documents from a trusted source. The offline editor validates an editable import before generating its own preview. Integrity checks do not prove who authored a file.

## Scientific authoring candidate

The editor includes 179 studies. The archive has 758 editable SVGs. Each theme has three exports for each of the original 100 and one requested mode for each of the 50 challenges and 29 new scientific studies. Some challenges only define static geometry. Add a motion before requesting an animation of a fixed 2D construction. Search for “midline”, “polarization” or “frustum”. In the first example, replace the line defining the highlighted segment with `path(A,D,E,B).secondary`. Change `names(A,B,C,D,E)` to `names(D,E)` to keep just two point names. Use `fit()` for a conservative view of derived geometry. Use explicit label sides for particular publication layouts.

From the extracted folder, run `node sdk/generate-cli.cjs studies --find "perpendicular"` to discover examples without loading the complete list. The [drawing guide](sdk/skills/math-diagrams/references/drawings.md) covers the compact syntax and its limits.

Keep your original files and application folder. Extract the candidate into a new folder. Import an editable copy, then save under a fresh name. The underlying SDK retains its development package identity. No installation or format conversion is required to open the editor. To roll back, reopen the previous folder and original sources. Earlier editors do not recognize newer commands. Keep plain SVG for readers who do not need to edit.
