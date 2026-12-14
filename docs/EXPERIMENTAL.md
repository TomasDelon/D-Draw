# D Draw experimental quick start

The 2.0 package remains the reference. For this build run Node 20+ from the extracted candidate package. Pick the relationship first and read only its guide.

| Goal | Editable source | Guide |
| --- | --- | --- |
| Move a plane | `cut(sphere(5),3).linked.inverse` | [Geometry](../sdk/skills/math-diagrams/references/geometry.md) |
| Shade a curve | `curve3(cos(t),sin(t),t/5,0,6*pi).tube(.08)` | [Equations](../sdk/skills/math-diagrams/references/equations.md) |
| Link two views | `polar(cos(3*t))` | [Functions](../sdk/skills/math-diagrams/references/linked-functions.md) |
| Follow a constrained point | `A=(0,0);B=(3,1);P=slide(A,B,.4);segment(A,B)` | [Drawing](../sdk/skills/math-diagrams/references/drawings.md) |
| Trace a rolling point | `locus(cycloid,1,2)` | [Loci](../sdk/skills/math-diagrams/references/locus.md) |

```sh
node generate-cli.cjs draw 'cut(sphere(5),3).linked.inverse' first.svg interactive
node generate-cli.cjs inspect first.svg rim
node generate-cli.cjs edit first.svg second.svg replace 'sphere(5)' 'sphere(6)'
node generate-cli.cjs source second.svg
```

Choose static, interactive or animated. Keep each matching JSON file. Open interactive SVGs directly. Use `sample` for numbers and `review` for compilation issues. For a standalone editable SVG use `revision-share first.json first.svg portable.svg`. Preserve the original before editing.
