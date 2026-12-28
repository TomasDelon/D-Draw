# Inspect and revise a drawing by intent

Use intent edits for a sphere cut written in the [linked section grammar](linked-sections.md) or for named points in a [planar construction](drawings.md). The summary lists named objects with their IDs, roles and kinds. A follow-up for one ID or role includes the object's initial world coordinates where applicable, its direct parents, and any available domain or conservative coordinate bounds. Exact IDs take precedence over roles. When several objects share a role, query their IDs from the summary. Coordinates describe the authored initial state.

From `sdk/`, start with the included examples:

```sh
node generate-cli.cjs studies oblique-sphere > sphere.dd
node generate-cli.cjs studies median > median.dd
node generate-cli.cjs draw sphere.dd sphere.svg interactive
node generate-cli.cjs revision-share sphere.json sphere.svg sphere-shared.svg
node generate-cli.cjs source sphere-shared.svg
```

Save one JSON object per edit file. For a sphere, replace the cutting plane using coefficients for `ax + by + cz = d`. This example changes the signed offset from 3 to −3 and retains the linked view and inverse drag. The rim radius is 4 on both branches.

```json
{"op":"replace-plane","target":"cutting-plane","coefficients":[2,1,2,-9]}
```

To show the sphere center, perpendicular foot and radial guide together, use the existing `.radius` modifier via this edit:

```json
{"op":"show-foot","target":"perpendicular-foot","visible":true}
```

For the median study, turn the point `D` into the perpendicular foot from `C` onto line `AB`. Its initial world position changes from `[0,-1]` to `[1,-1]`. The authored point ID and presentation modifiers carry through.

```json
{"op":"replace-relationship","target":"D","relationship":"foot","parents":["C","A","B"]}
```

Add the midpoint of `C` and `D` in a separate edit:

```json
{"op":"add-point","id":"H","relationship":"mid","parents":["C","D"]}
```

The supported planar relationships are `foot(point,lineStart,lineEnd)` and `mid(point,point)`. To replace a relationship, start with an authored foot or midpoint. To add a point, use a fresh name and existing parents. Source edits retain text outside the edited statement. A referenced plane declaration stays in place when the cut's operand is replaced, so any other references keep their original meaning.

Save the first JSON example as `plane-edit.json`. Inspect the current foot, apply the change and recover the original parent from retained files.

```sh
node generate-cli.cjs inspect sphere.svg foot
node generate-cli.cjs patch sphere.svg moved.svg plane-edit.json
node generate-cli.cjs inspect moved.svg rim
node generate-cli.cjs undo moved.svg sphere.svg restored.svg
```

Include the returned `sourceHash` in the edit to reject a stale source. The patch can also be inline JSON. Patch and undo create portable SVGs at unused paths. Undo requires the matching parent, including its original settings. To patch a source string in memory use `editDrawing(input,edit)`. For optimistic concurrency pass the last known revision ID to `reviseDrawing(manifest,edit,expectedRevisionId)`.

Portable recovery checks the metadata, SDK version and full SVG against a deterministic rebuild without executing document scripts. If a hand edit causes a conflict, keep the modified file and use the original verified source or manifest to generate a separate output. For sphere cuts the inspection reports empty intersections, contact and an undetermined inverse branch at the equator. Invalid geometry, stale edits, and ambiguous targets raise errors before returning a revised source or artifact.

Run `node test-intent.cjs` in the SDK directory for both fixture workflows, including direct source comparison, portable recovery and immutable undo.

## Revise one slider

```sh
node generate-cli.cjs draw examples/verification/similar.dd similar.svg interactive
node generate-cli.cjs inspect similar.svg P
node generate-cli.cjs patch similar.svg changed.svg '{"op":"set-fraction","target":"P","value":0.4}'
```

Use the reported fraction interval. The edit changes the starting fraction only. The endpoints, motion target and explicit bounds stay in place. Update any initial-position check independently when changing the start.

## Rename and revise nested points

For a planar drawing without definitions, rename a named point and its references with `{"op":"rename","target":"A","id":"Anchor"}`. Comments and other names are retained. The new ID must be unused. Definition sources must be edited directly.

To replace one nested point expression in a named declaration, use a zero-based path through its arguments. For `D=mid(mid(A,B),C)`, `{"op":"replace-nested","target":"D","path":[0],"expression":"foot(C,A,B)"}` replaces only the inner expression. The replacement accepts bare `mid`, `foot`, `median` or `altitude` expressions. The edited source must still compile; surrounding spacing and modifiers are retained. Both operations support `sourceHash` and revision ancestry as above. Inspection reports named point dependencies from authored expressions, including nested expressions, rather than generated helper IDs.

Graph and schematic inspection returns nodes or sites and authored edges or components. Components without explicit IDs use their operation name followed by a one-based occurrence number (for example `resistor2`). `set-argument` uses a zero-based argument index on an authored statement; `rename` changes a node or site ID and its references. For a generated ring bond, target `bond:C2:C3` with index 2 and a numeric order. It becomes an explicit bond. For a graph node, index 0 sets the quoted label, preserving its ID and edges. Edits are validated by recompiling the drawing, and source hashes and revision IDs provide the same stale checks as other families.

Use `inspectDrawing(input,{details:true})` for the full list, including dependency IDs and edit metadata for graph and schematic objects. The default compact summary omits argument lists. A molecule rename preserves the element.

Use the bond key shown in the SVG, for example `bond:C1:N1`, for inspection and edits. It stays the same when declarations move or the authored order changes. Earlier ordinal targets such as `bond1` remain valid for the current text only. Save the canonical ID before reordering a source. Each independently bound handle is marked editable in detailed inspection.

## Motion inspection and reversible upgrades

Run `node generate-cli.cjs inspect source.dd --details` or call `inspectDrawing(source,{details:true})`. For planar constructions and named models, `motion.variables` gives the controlling coordinates, initial values, bounds and handle names. Angles on circular tracks wrap in degrees. A null handle indicates no direct visible control. `motion.constraints` exposes planar domains or authored solvePoint restrictions. `motion.dependents` lists the named objects downstream of each driver, including indirect dependencies.

For `A=(0,0);B=(4,0);P=slide(A,B,.25,.1,.9);M=mid(P,B);segment(P,M)` change P.fraction to move M. Inequalities can reduce the feasible directions at a particular pose. The report describes authored coordinates and does not compute local constraint rank.

Prefer `A=(1,2)` for new fixed points. Existing `A=point(1,2)` remains readable. Use the edit `{"op":"upgrade"}` with patch to shorten planar point declarations while preserving comments and unrelated text. The edit checks the entire expanded construction for equality. Keep the parent SVG for undo.

```sh
node generate-cli.cjs patch old.svg new.svg '{"op":"upgrade"}'
node generate-cli.cjs undo new.svg old.svg restored.svg
```

Use `node generate-cli.cjs diagnose-drawing source.dd` to locate failing instances and shared definition commands before editing.

For a model, inspectDrawing(source,{details:true}).motion exposes the variables, their handles and bounds, dependents by variable name, and panels by variable name (zero-based). This describes potential dependencies in the expanded template. Generated names may appear in dependents. Author edits against original declarations. Each simultaneous update reads the previous round. Local let bindings evaluate in order. A literal nonnegative integer count follows that many rounds. An expression count conservatively includes zero rounds and reachable later inputs. Membership does not guarantee visible movement in every pose. The panel list tracks geometry references, not camera changes or automatic framing.

## Distinguish a control from a consequence

Before drawing a second panel, inspect the first panel's driver. A camera
changes the view. A driver changes the mathematical state. In a model,
`motion.cameraPanels` lists the zero-based spatial views separately from
`motion.panels`, which lists views affected by each driver. For example, a
disk radius can affect both a flat base and a solid, while orbiting affects
only the solid. Do not add a second input just to synchronize the two views.

For a locked ellipse or a pair of locked curve points, inspect the single
`phase` variable in [0,1]. Its handles share a timeline. A visible untracked
point is fixed during this gesture. Its source coordinates can still be edited.
For an unlocked secant each abscissa can move independently. In a model, `clock: true` identifies playback and `discrete: true` identifies integer states. Projection
directions in inspection results are radians. The source command
`move(direction,42)` uses degrees.

```text
space()
S=sphere(3)
H=plane(0,0,2,1)
O=(0,0,0)
F=foot(O,H)
K=cut(S,H).radius
segment(O,F).dash
```

Here `H.offset` is the signed distance 0.5. Moving H updates F and K.
A spatial adjustment reports the displacement along its supplied direction
as `A.shift`. To edit a numeric literal in a named spatial object, use a
zero-based argument index. This patch changes the plane constant to 3,
giving a distance of 1.5. It preserves the plane normal and the other calls.

```json
{"op":"set-argument","target":"H","index":3,"value":3}
```

Include the current `sourceHash` to reject a stale edit. Derived points follow
the recompiled geometry. Identifiers, modifiers and expressions cannot be
replaced by this spatial numeric edit.

## Other inspections

- Linked sections expose the plane offset, its interval and the panels it affects. A torus can yield two radii, one or none. A bounded helicoid yields a segment inside its height interval.
- Equation inspection lists rendered objects in order. The generated IDs describe that rendering and should not be used as authoring names.
- Lab reports describe initial observations. A region's two integral bounds depend on one another. Bounds in the report apply at that pose. A handle may write both surface coordinates. An unclassified lab control means the inspector lacks a complete mapping.
- A graph walk exposes a discrete step, including step zero. Check all active states in an epsilon closure. A molecular selection shares atom and bond keys across the three views and leaves the coordinates fixed.

## Editing literal inputs

Run `inspect original.svg --details` or call `inspectDrawing(source,{details:true})`. Copy the target, occurrence and path from an entry in `inputs`. Include the report's `sourceHash` at the top level of the edit to reject a stale source. Offsets in each span count UTF-16 code units and exclude the end. Paths count from zero, including omitted arguments. Repeated commands may require a zero-based occurrence.

For `cut(torus(2,.7),.38).range(-.88,.88).linked.symbols()`, change only the minor radius with

```json
{"op":"set-input","target":"cut","path":[0,1],"value":0.6}
```

The section height has path `[1]`. In `tangent([0,0,.5],-1.6)` the quadratic coefficient has path `[0,2]`. A named scalar literal uses `[]`. Only complete numeric inputs listed by inspection can be changed this way. Formula fragments, quoted statements and chained modifier arguments are excluded. Values must be finite and within ±1000. Each family also validates its own domain.

To move `u=parameter(1,0,2)` into a disjoint interval, change the three values together. The compiler resolves up to 64 distinct inputs against the original source and validates the resulting drawing as a unit.

```json
{"op":"set-inputs","changes":[{"target":"u","path":[0],"value":4},{"target":"u","path":[1],"value":3},{"target":"u","path":[2],"value":5}]}
```

For graph walks read `motion.word` and use `{"op":"set-word","value":"0111"}`. This replaces the input of `run` or `nfa` while preserving transition labels. Check the resulting trace and acceptance. A syntactically valid word can lead to rejection by the automaton.

## Scene edits

Inspect a top-level name with `ddraw inspect pair.dd a`. Use `ddraw inspect pair.dd --details` for the full listing. To start from an existing drawing, `ddraw start lab-double-pendulum pair.dd g=3.71 a=2.1` changes the named literal and initial angle. The editor targets the original span of a numeric literal, never a matching string inside comments, components or formulas.

For `set-input`, use `path:[]` for a literal declaration and `path:[0]` for the first argument of a drag or input. A `set-word` operation accepts a machine name as target and a string as value. Timed runs can include times. For example, `{"op":"set-word","target":"M","value":"bba"}` changes only the chosen machine. Keep the inspected source hash when applying an edit to a file that could have changed.
