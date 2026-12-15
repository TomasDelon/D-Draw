# Projected model label layout

Use `label(P,P)` for a point or `label(L,a)` for a path. The current model renderer follows the projected point or path anchor automatically. Repeated panels keep separate label offsets.

```text
model();P=dot(1,0,1);Q=dot(-1,0,-1);L=segment(P,Q);show(P,Q,L);label(P,P);label(Q,Q);label(L,a);orbitCamera(0,360,25)
```

Placement estimates glyph widths and targets an 11 CSS pixel minimum font at 365 pixels of display width with the standard profile. At a crossing a moving symbol can briefly overlap an unrelated stroke to retain its side. A label that cannot safely clear a marker, another label or its panel may be hidden. Check `auditModel(svg)` for `deferred-label` on stills and shorten the label or remove nearby marks. Placement is greedy and smoothing is per rendered step. Check extreme views with `auditGlyphs`.

## Standalone layout helper and earlier revisions

`require('./model-layout.cjs')(shapes, width, previous)` returns a new shape array with adjusted positions for visible text labels. Pass the projected stage shapes and total SVG width; the stage coordinate system is assumed to be 380 units high. Other shapes and text attributes, including `data-object`, are preserved. The input shapes are not modified.

Pass a caller-owned plain object as `previous` to retain label offsets across successive frames. The function updates that object in place. Keep a separate object per diagram, and clear it when the label order or scene changes. Keys distinguish repeated labels with the same `data-object` by their occurrence order. Omitting the object gives a fresh layout on each call.

The layout finds the closest projected circle or line segment belonging to each label's object, and uses that geometry as its anchor. When no geometry is available, the existing text position is the anchor. It scores nearby candidate positions for proximity, canvas edges, points, line segments, earlier labels, and changes from the previous offset. This is a greedy heuristic; dense diagrams may still overlap. It estimates text bounds from character count and font size, and assumes centered text with a central baseline, as emitted by the model stage. It recognizes circles and absolute `M`, `L`, and `Z` path geometry, not curves, arbitrary SVG transforms, painted areas, or actual font metrics. Canvas edges are considered, but panel boundaries are not. No halos or legends are generated.
