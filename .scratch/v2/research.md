# Geometric language choices for a compact scientific editor

RC2 source review at `e72f629`. Paths are relative to the repository root. Task numbers refer to `.scratch/v2/tasks.txt`. These are design recommendations, with no browser or usability testing.

## Name objects when another construction needs them

GeoGebra lets authors name points, lines and circles at creation. Its distinction between free and dependent objects concerns where values come from. A free object can still be fixed against movement. Keep dependency, drag permission and visible labels separate so hiding a vertex label in task 13 leaves the vertex available to the centroid. [Naming objects](https://geogebra.github.io/docs/manual/en/Naming_Objects/) · [Dependencies](https://geogebra.github.io/docs/manual/en/Free_Dependent_and_Auxiliary_Objects/)

RC2 already expresses this compactly for points. `M=mid(A,B)` keeps both references, and a centroid expands into helper points. Shape statements receive generated IDs and `circle` takes a center reference and numeric radius. The assignment branch dispatches to point operations. Keep anonymous shapes for decoration and allow names for reusable geometric results. This adds type checking but avoids repeating a definition whenever another object uses it. See `sdk/drawing.cjs:67–119,141–152,193` and `sdk/CONSTRUCTIONS.md`.

- **Circumcircle (02).** GeoGebra supports both center/radius and three noncollinear points. A three-point construction should expose its center for labeling and report collinearity. Distinct operation names can make the inputs clearer at the cost of more vocabulary. [Circle](https://geogebra.github.io/docs/manual/en/commands/Circle/)
- **Common chord (05).** GeoGebra offers all intersections, an indexed result for supported inputs, or a numerical search from an initial point. Both endpoints matter here. Prefer a named pair and specify what happens at tangency or separation. The manual's index option alone gives no guarantee of continuous identity during dragging. [Intersect](https://geogebra.github.io/docs/manual/en/commands/Intersect/)

## Separate motion from playback

SVG can interpolate attribute values declaratively. RC2 samples 97 phases including both endpoints, emits looping `animate` or `animateTransform` elements and switches visibility discretely. It rejects numerical readouts and changing label text in this exporter. Linear interpolation of sampled circle coordinates follows chords between samples, so use the construction to evaluate precise positions. Task 15 also needs an explicit distinction between one revolution per cycle and stopping after one revolution. [SVG animation](https://www.w3.org/TR/SVG11/animate.html#AnimationFunctionValues) · `sdk/motion-svg.cjs:20–61` · `sdk/motion.cjs:21–26`

## Preserve meaning and editability separately

Use SVG `title` and `desc` for a human-readable name and explanation, including what changes during motion. SVG provides non-rendered `metadata` for additional data. RC2's editable export embeds source and revision information in `dd-source`. Recovery checks the SDK version and compares the rebuilt portable SVG byte for byte. This catches conflicting edits, but even harmless reformatting can prevent recovery. Retain the original source and warn that recipients can read embedded comments. [SVG descriptions](https://www.w3.org/TR/SVG2/struct.html#DescriptionAndTitleElements) · [Metadata](https://www.w3.org/TR/SVG2/struct.html#MetadataElement) · `sdk/drawing-document.cjs:9–26` · `sdk/revision.cjs:91–104` · `sdk/skills/math-diagrams/references/drawings.md`
