# Planar drawing grammar and diagnostics

This guide describes the bounded planar drawing syntax. See the [drawing guide](skills/math-diagrams/references/drawings.md) for operations, argument types, styles, motion and examples. Spatial, section, panel and graph languages have separate guides.

A source contains statements separated by semicolons or newlines. `#` begins a comment through the end of the line. A statement has the form `[name =] operation(arguments)[.modifier ...]`; a coordinate point uses `name=(x,y)`. Names are case-sensitive identifiers beginning with a letter. Arguments are comma-separated decimal numbers, names, a coefficient list where supported, or nested point expressions where a point is accepted. For example, `A=(0,0); B=(2,0); M=mid(A,B); segment(A,mid(A,B)).dash`. Definitions must precede their uses. Named shapes may be used by shape commands, but cannot stand in for points. Styles depend on the object: `.hide` and label sides apply to points, `.dash` to shapes, and colors apply to both. Motion commands such as `move(P,1,2)` operate on compatible controls. The drawing guide specifies each operation's restrictions.

Run `node generate-cli.cjs diagnose-drawing source.dd` or call `diagnoseDrawing(source)`. Successful expansion returns `null`. An error includes a code, message and available locations. Slice the original text with `source.slice(start,end)`. Offsets count UTF-16 code units starting at zero, including original line endings.

- `statement` locates the authored statement or the particular `use(...)` that failed.
- `definition` locates the command inside the shared definition.
- `span` narrows the location to a unique offending token when possible. A repeated reference can leave this null even when the statement is known.
- A modifier `suggestion` includes the token range and a replacement. Only a unique single-edit correction that compiles the entire static SVG is offered. A shared definition edit affects every instance. Review the intended appearance before applying it.

For example, `A=mid(B,C);B=(0,0);C=(1,0)` reports a forward reference. Replacing the second declaration with `B=mid(A,C)` produces a cycle. Missing references and shapes used as points have distinct codes.

Named model errors can point back to a unique binding, a formula declaration or a single inline view. Ambiguous generated names, multiple views, later validation failures and other grammars may lack an exact location. The compiler bounds statement count, expansion length, nesting and generated points. Successful compilation alone cannot verify the mathematical intent.

## Model calls

A named vector and an inline vector share the same point arguments.

```text
model()
A=dot(0,0)
B=dot(1,2)
show(A,B,vector(A,B))
```

Name a result with `V=vector(A,B)` when another operation needs to reference it.
The compiler reads the outer call of each statement and checks inline drawing
operations inside `show`. A symbol used as a label cannot select a renderer.
The operation table in [model-calls.cjs](model-calls.cjs) covers presentation
actions and point annotations. Other operations retain their own validators.

For `model();A=dot(0,0);B=dot(1,2);V=vector(A,B);W=segment(A,V);show(W)`,
`diagnoseDrawing` reports `WRONG_REFERENCE_TYPE` on argument 2 of `segment`.
It expects a point and receives a vector. The argument number starts at one.
Source ranges count UTF-16 code units from zero and exclude the end.
Ambiguous calls may return only the original diagnostic. A one-edit spelling
suggestion requires exactly one candidate that compiles the full static drawing.

## Scene locations

For a drawing starting with `scene(`, the diagnostics use the physical
line and the original source offsets, including CRLF. Quoted semicolons
do not split a statement. A unique missing name is selected within its
statement. Invalid TeX, a bad drag domain and excessive repetition select
the failed statement. The `hint` is advice, not a verified replacement.
An unclosed block points to its opener when the parser identifies it.
Errors inside imported assets may point to the call site. Errors with no
source location can still return a null span.
