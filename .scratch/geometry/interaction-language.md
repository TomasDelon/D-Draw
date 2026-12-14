# An interaction language for D Draw

Keep the mathematical construction and the permission to edit it explicit. A compact expression and named definitions can describe the same forward geometry. A separate declaration can say that dragging a derived object writes a particular input on a particular domain. The useful question for D Draw is whether authors and readers can predict that write and recover from a failed edit. The geometry roadmap already supplies section, projection, branch tracking and inverse drag as distinct cases. [Geometry plan](plan.md)

## Primary research and its implications

- Ivan Sutherland's *Sketchpad* let users position and modify visible components with a light pen and represent relationships through constraints. Ben Shneiderman's direct manipulation paper describes visible objects and rapid, incremental, reversible actions. For D Draw, a point or rim can be the visible interaction target even when a separate parameter is the thing changed. Show that parameter and give the reader a reliable way back. [Sutherland's thesis](https://www.cl.cam.ac.uk/techreports/UCAM-CL-TR-574.html), [Shneiderman's paper](https://www.cs.umd.edu/~ben/papers/Shneiderman1983Direct.pdf)
- Andrew Kennedy demonstrates static checking of physical dimensions in numeric expressions. D Draw can start with ordinary object kinds and only the dimensions needed by actual constructions. For example, a plane offset after normalization is a length, and a section area is a squared length. Neither a kind check nor a dimensional check establishes that an intersection exists or has a unique result. [Kennedy's dissertation](https://www.cl.cam.ac.uk/techreports/UCAM-CL-TR-391.html)
- Foster and colleagues formalize bidirectional view updates with a forward read and a write that also receives the old source. Their GetPut and PutGet laws motivate testing unchanged-view writes and accepted edits. The old source can preserve information lost by the view, such as which side of a sphere the plane was on. [Foster et al., §3](https://www.cis.upenn.edu/~bcpierce/papers/lenses-full.pdf#page=6)
- Sketch-n-Sketch's PLDI 2016 paper uses execution traces to constrain the synthesis search and heuristics to resolve ambiguity when graphical changes have multiple source explanations. Mayer, Kunčak and Chugh later describe evaluation update for more general program changes. These are precedents for connecting output edits to source. D Draw's sphere case only needs a declared write target and a closed-form update. [Chugh et al.](https://pldi16.sigplan.org/details/pldi-2016-papers/38/Programmatic-and-Direct-Manipulation-Together-at-Last), [Mayer et al.](https://arxiv.org/abs/1809.04209)
- DeltaBlue demonstrates incremental multi-way constraint planning with alternative computation methods. It is relevant if a future construction needs many legitimate edit directions. A single declared direction can be evaluated directly, and a typed relation by itself does not select a method or establish feasibility. [Sannella et al.](https://constraints.cs.washington.edu/solvers/spe-deltablue-93.html)

## What the repository does today

The root player uses a scene-defined `fromPoint` to obtain a patch for one or two numeric parameters, then snaps and applies a geometry constraint. A draggable object names an existing handle. Root Studio separately distinguishes, for example, no common circle points from coincident circles with infinitely many common points. The portable SDK has its own drawing parser, named spatial objects, and a specific inverse for linked sphere sections. The section controller retains the last nonzero side and exposes a warning when a rim drag starts with no side available. Its browser regression source checks both signs, a return from the equator and the warning for an equator start. Reader drag state is temporary. [Root handles](../../interactive/handles.mjs), [root object interactions](../../interactive/objects.mjs), [root Studio constructions](../../engine/studio/constructions.mjs), [SDK spatial model](../../sdk/space-model.cjs), [linked-section controls](../../sdk/section-controls.cjs), [SDK browser regression source](../../sdk/test-section-browser.cjs), [README](../../README.md)

I ran the following read-only observations at checkout `4cb9a20` with the root as the working directory. Both drawings give radius 4 and section center approximately `(2,1,2)`. The named version also reports the perpendicular foot at `(2,1,2)`. The comparison covers forward observations, since the compact example declares a reader gesture and the named example adds a foot and depth presentation. [CLI](../../sdk/generate-cli.cjs), [named spatial syntax](../../sdk/skills/math-diagrams/references/space.md), [linked section syntax](../../sdk/skills/math-diagrams/references/linked-sections.md)

```sh
node sdk/generate-cli.cjs sample 'cut(sphere(5),plane(2,1,2,9)).linked.inverse' 0
node sdk/generate-cli.cjs sample 'space();S=sphere(5);H=plane(2,1,2,9);O=(0,0,0);F=foot(O,H);cut(S,H).depth' 0
```

## Typed relationships and permitted updates

The following signatures are design notation. They describe the inputs, result cases, and edit permissions a compiler would need to distinguish.

```text
foot(Point3, Plane3) -> Point3
mid(Point3, Point3) -> Point3
cut(Sphere3, Plane3) -> Empty | Touch(Point3) | Circle3
radius(Circle3) -> Length
rimRadiusDrag(cut(S, H)) writes H.signedOffset
    fixed S.radius, H.unitNormal
    branch last nonzero sign of H.signedOffset
```

For a sphere centered at the origin and a plane `n·x=d`, normalize with `u=n/||n||` and `h=d/||n||`. For `|h|<R`, the section center is `h u` and the radius is `sqrt(R²−h²)`. Equality gives a tangent point and `|h|>R` gives an empty section. A nonzero normal is a value requirement. The perpendicular foot of an arbitrary point `P` is `P+(h−u·P)u`. Derive the foot and section from the same plane state so the spatial and planar views agree. For this representation, positive rescaling of both plane coefficients leaves `u` and `h` fixed. Negative rescaling gives the same geometric plane with reversed orientation and sign.

For `R=5` and requested radius `r=3`, both `h=4` and `h=−4` satisfy the forward equation. The declared branch supplies the sign in `h=sign·sqrt((R−r)(R+r))`. Moving from radius 4 to 3 with initial `h=3` writes `h=4`, keeps the normal fixed and, if rendered back with the original normal coefficients `(2,1,2)`, corresponds to `d=12`. Starting at `h=−3` yields `h=−4`. At radius 5 both sides meet. Preserve the previous side when reaching it during a gesture and require a side choice, by moving the plane, before accepting a radius-changing drag from a fresh equator state. Near the equator the inverse is sensitive to small radius changes. A feasibility check alone therefore says little about controllability. If the allowed height interval is narrower, restrict the reachable radius by that interval and branch. Apply any clamping or quantization before reporting the accepted target. [SDK inverse implementation](../../sdk/section-controls.cjs)

For the proposed contract, check that an unchanged accepted radius leaves the model state and branch untouched, and that reading an accepted update returns the accepted radius within numeric tolerance. Check that the normal and sphere radius are preserved. Treat undo separately from those laws. An undo should restore the pre-gesture height and branch together, even across a drag to the equator. The root timeline already treats a captured drag as one history transaction. The linked section controller provides a reset via Home. [Foster et al., §3](https://www.cis.upenn.edu/~bcpierce/papers/lenses-full.pdf#page=6), [root timeline](../../interactive/timeline.mjs), [SDK linked controls](../../sdk/section-controls.cjs)

The same discipline applies to labeled intersections. For an oriented line `P+tV` with `V≠0`, the two line–circle roots can be named by the smaller and larger `t`. Both names meet at tangency. With no roots, hide their positions and retain their identities for re-entry. Keep the line's defining endpoint order fixed during the test, since reversing it reverses the order of the roots. Attempting to drag a midpoint provides a different ambiguity. With `A=(0,0)` and `B=(4,0)`, a request for midpoint `(3,0)` could move either endpoint or translate both. An explicit write to `B` with `A` fixed determines `B=(6,0)`. [Branch continuity ticket](issues/19-branches.md), [SDK drawing references](../../sdk/skills/math-diagrams/references/drawings.md)

## Compile diagnostics and runtime states

I sampled `space();S=sphere(5);H=plane(2,1,2,9);F=foot(S,H)` at phase 0. Default stderr reported `Space line 1: Expected a previously defined point named S`. Adding global `--json-errors` returned `MD_UNKNOWN`. The current diagnostic catalog classifies known producer messages and has an unknown fallback. The proposed diagnostics below are examples for the compiler that resolves names and edit declarations. Local messages can refer to the author's bindings and spans while shared diagnostics can retain stable codes without echoing source. [Spatial model](../../sdk/space-model.cjs), [CLI diagnostic catalog](../../sdk/diagnostics.cjs), [diagnostic regression source](../../sdk/test-diagnostics.cjs)

| Phase | Example | Proposed result |
| --- | --- | --- |
| Compile, name and kind | `F=foot(S,H)`, with `S` bound to a sphere | Highlight the first argument. Expected Point3, found Sphere3 defined at `S=sphere(5)`. Offer the sphere center if that is the intended point and the language exposes it. |
| Compile, edit direction | Radius drag declares a write to `h` over `[-5,5]` with no branch rule | Highlight the edit declaration. Radius 3 permits offsets −4 and 4. Require a signed interval, a declared branch rule or a direct plane control. |
| Compile, known invalid value | `plane(0,0,0,9)` | Highlight the normal. Supply a nonzero normal. If a normal can vary, check the domain or handle zero in the evaluator. |
| Evaluate, valid empty geometry | `R=5`, `h=6` in a section mode whose range permits emptiness | Keep the plane and show an empty section. Disable the rim target until a circle is present. |
| Gesture, unresolved branch | Fresh equator state and attempt to shrink the rim | Keep the accepted geometry and show how to choose a side, with the plane control still available. |

## Small usability experiment

Run a formative, within-participant comparison with eight people who can read a plane equation and have never used the tested prototype. Use only public sphere-section examples and matched variants. Give each participant the same training task and two three-minute scored trials, alternating both treatment order and the sign assigned to each treatment across participants. Use identical gesture mechanics, geometry, reset and pointer sensitivity. In the baseline show the current drawing and its usual instruction to choose a side. In the other condition also show the signed offset controlled by the rim, indicate the active side, and show a visible recovery instruction if the side is unresolved. The experiment evaluates that feedback as a bundle.

Each trial uses an inclined plane with `R=5` and starts off-equator on its assigned side. Ask the participant to use the rim to set radius 3 on that same side, predict the sign before committing the drag, restore the starting geometry, then open a fresh equator state and set radius 3 on a specified side. For the last step the expected route is to move the plane to the specified side and then use the rim. Use `|r−3|≤0.1` and the required sign to score the two targets. Require restoration of the starting height within 0.1 and of its side before opening the fresh equator state. Count timeouts and facilitator interventions as failures.

The primary outcome is completing all steps with no help within three minutes. The prototype advances on this measure only if at least three more participants succeed with the extra feedback than with the baseline. Record the paired outcomes, time, first sign prediction, wrong-side attempts, and unresolved rim drags. A short post-trial question asks which value changed and why the same radius can yield two offsets. Inspect order effects and report failures, including confusion about reset and snapping. Eight participant pairs can expose whether this feedback helps on this task. They cannot establish a preferred general syntax or predict performance on other constructions.
