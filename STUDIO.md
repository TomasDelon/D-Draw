# D Draw Studio

Open **index.html** in the extracted collection. No installation or server is needed for the editor. If a chat client shows source code, save the HTML file and open it directly in a browser.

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
- **gif** contains six ready-to-use examples. The CLI can encode more using local FFmpeg with librsvg.
- **sdk/examples/studies** contains all 36 short sources. The SDK needs no runtime npm packages for this workflow. The full source checkout supplies development tools and the optional MCP server.
- **exports.json** lists file hashes and revision IDs. **sdk/THIRD-PARTY-NOTICES.md** and **sdk/MathJax-LICENSE.txt** describe bundled materials.

Only open interactive documents from a trusted source. The offline editor validates an editable import before generating its own preview. Integrity checks do not prove who authored a file.

## Scientific Authoring 1.0 candidate

The editor includes 100 studies. Search for “midline”, “polarization” or “frustum”. In the first example, replace the line defining the highlighted segment with `path(A,D,E,B).secondary`. Change `names(A,B,C,D,E)` to `names(D,E)` to keep just two point names. Use `fit()` for a conservative view of derived geometry. Use explicit label sides for particular publication layouts.

From the extracted folder, run `node sdk/generate-cli.cjs studies --find "perpendicular"` to discover examples without loading the complete list. The [drawing guide](sdk/skills/math-diagrams/references/drawings.md) covers the compact syntax and its limits.

Keep your original files and application folder. Extract the candidate into a new folder. Import an editable copy, then save under a fresh name. The underlying SDK retains its development package identity. No installation or format conversion is required to open the editor. To roll back, reopen the previous folder and original sources. Earlier editors do not recognize newer commands. Keep plain SVG for readers who do not need to edit.
