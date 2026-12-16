# D Draw

Scientific illustrations built from a mathematical description, with an appearance shared across figures.

## Language

**Figure** — A scientific illustration defined by its objects, their relationships and the quantities that can change.

**Editable source** — The description an author can revise to generate another version of a figure.

**Static SVG** — A vector drawing of one state of a figure.

**Interactive SVG** — A figure whose state a reader can change, for example by dragging a cutting plane.

**Animated SVG** — A figure whose state changes over time within the SVG document. It can also be interactive.

**Timeline** — The values a parameter takes at key moments and the rule for moving between them.

**Design profile** — Shared visual choices for a set of figures, independent of the mathematical relationships.

**Study** — An editable example of a figure, including its initial values and any planned motion. One study can produce several SVGs.

**Editable SVG** — An SVG that carries the source and settings for its revision. An editor checks that the source reproduces the drawing before applying changes.

**Trajectory** — The path a point follows during planned motion. A trace draws that path on the figure.

**Sample** — The calculated state of a study at one instant. A frame is a static rendering of that state.

**Motion lock** — A rule that keeps interactive controls on the same trajectory as playback. All moving inputs use a shared phase. Inputs without a track stay fixed. A trace only draws a path.

**Domain** — All positions a control may occupy. For example, a segment includes both endpoints. A domain can exist without playback.

**Inline point** — A point specified where it is used. It contributes to the geometry without adding a marker, label or independent control.

**Median** — A segment from a triangle vertex to the midpoint of the opposite side.

**Altitude** — A perpendicular segment from a vertex to the line of the opposite side. Its foot may lie outside the side.

**Dependent point** — A point recomputed from other objects. Moving a triangle vertex changes its orthocenter. The reader cannot drag the orthocenter independently.

**Section plane** — A plane intersecting a solid. In an equation ax + by + cz = d, the signed distance from the origin is d divided by the length of (a, b, c).

**View** — The camera used to project a spatial construction onto the page. Orbit and zoom change this projection while preserving the geometry.

**Independent parameter** — A quantity an author, reader or timeline may vary within its domain. A section plane’s height can be independent while the section radius follows from it.

**Parameter line** — A curve on a surface obtained by fixing one surface parameter and varying the other. A sphere’s latitude angle and a cutting plane’s height use different units.

**Section** — The set of points shared by a surface and a cutting plane. Depending on the position it can be empty, a single point, one curve or several components.

**Linked views** — Two or more views of the same mathematical state. Changing a shared parameter updates each view while each camera can remain independent.

**Branch** — One of several possible solutions to a mathematical relationship. A chosen branch distinguishes, for example, the two heights giving the same circular section of a sphere.

**Level set** — All points in a domain where a function takes a chosen value. A contour is a planar level set.

**Locus** — The set of positions satisfying a geometric condition. A point may trace only part of its locus during playback.

**Envelope** — A curve tangent to members of a family of curves. A family of tangent lines to a parabola has the parabola as its envelope.

**Invariant** — A relationship that must hold throughout the declared changes to a figure, such as a fixed distance during a rigid rotation.

## Teaching and appearance

**Study** — An illustration organized around a question the reader can answer from its visible relationships.

**Verification fixture** — An input chosen to exercise a behavior or expose a defect. It can be useful for testing even when it conveys little to a reader.

**Teaching sequence** — An author or AI chooses the mathematics, construction and order of explanation. The compiler evaluates general relationships and renders the declared stages. Named classroom examples belong in editable sources or skills. Existing proof recipes remain compatibility cases.

**Style policy** — The existing mathematical typography, spacing and palette provide continuity. Choose materials per object and purpose. Expose a section through a translucent shell, use opaque shading to read curvature, and reserve gradients for a depth cue or an encoded quantity. Explicit author choices override automatic choices. Styling must preserve mathematical endpoints, corners and incidences.

**Model** — A set of named mathematical objects evaluated in declaration order. Only objects selected by show appear in the drawing.

**Sampled geometry** — A numerical representation used to draw an object. Its vertices approximate the defining equation within the selected bounds and resolution.

The public checks for models use sampleDrawing for coordinates, generateDiagram for SVG output and recoverRevision for source identity. Browser checks cover gestures separately.

**Driver** — A bounded scalar that determines one or more objects. Dragging a handle selects a value on its permitted trajectory. A clock selects a value by playback time.

**Linked view** — A projection of selected objects that shares the same driver with the other views of a drawing.

**Warp** — A pointwise map applied to the coordinates of a path or surface. The original object remains available for comparison.

**Support** — The full mathematical object on which a point or curve is defined, independent of the portion drawn.

**Contact** — A limiting intersection where a circle has collapsed to one point. The point survives, while a tangent to that circle has no unique direction at contact.

**Seed point** — A preferred position used to select the closest solution among positions satisfying the constraints.

**Walk** — An ordered list of vertices connected by specific edges. A vertex or edge can appear more than once.

**Run** — A sequence of configurations starting from an allowed initial configuration and following the transition rules. A silent transition consumes no input. For finite words, acceptance requires consuming the whole word and satisfying the machine’s acceptance condition.

**Configuration** — The current state, input position and any memory needed to determine which moves are possible. A stack, a counter and a clock can distinguish configurations at the same state.

**Word path** — A walk whose successive transition labels concatenate to a word, with silent transitions contributing the empty word. A single wavy arrow can stand for the whole walk.

**Initial set** — The states in which a run may start. The accepting set contains states in which a finite automaton may accept after reading the entire word. The sets may overlap.

**Junction** — A named site at which connections meet. Two crossing lines share a junction only when they explicitly share that site.

**Member** — A straight bar of a pin-jointed truss. A positive axial force denotes tension and a negative one denotes compression.
