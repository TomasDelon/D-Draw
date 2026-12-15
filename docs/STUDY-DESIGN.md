# Who decides what the picture means?

The [glossary](../GLOSSARY.md) gives authors responsibility for the teaching sequence. The previous build automatically put verification fixtures into the gallery. That rewarded adding one successful render per topic and let the number of examples stand in for usefulness.

## Failure analysis

The former spectrum fixture asked for four levels, a transition and a line. Three separate operations chose the line lengths, arrow position, second panel and frequency scale. The solver computed the right frequency, yet the displayed frequency could change without any visible horizontal movement. With one frequency f the axis ended at 1.1f. The mark was always at 1/1.1 of its length. Equal mark heights also conveyed no physical intensity. Without its title the viewer saw unrelated strokes.

[The new draft](../gallery/studies/emission.dd) asks what determines the emitted photon energy. The author chooses the levels, labels, downward arrow and outgoing wave. The renderer handles projection, styles and placement. Change a from 2 to 3.5. The arrow now ends higher and the wave has three cycles instead of four over the same width. This is a schematic representation with a common wave speed. Keep 0 < a < 5 < b for this particular ordering. The expression is not an atomic solver. [Tests](../gallery/test-emission.cjs) check the edited geometry and both historical revision identities.

## Where a change belongs

- **Author source** chooses the claim, objects, symbols, arrangement, comparisons and what to omit. Reordering the levels or showing a second transition should require only a source edit.
- **Authoring program** can generate repeated declarations using ordinary code. For instance, an author can map a list of energies to horizontal curves and reuse the same list to compute several transitions. Save the program and emitted source. Do not execute arbitrary programs inside the drawing parser.
- **Domain calculation** earns a separate module when it computes something independently useful, such as a truss equilibrium or a numerical trajectory. Check its values and physical assumptions independently of any picture. The same trajectory should be usable for the physical position, phase plot or energy history.
- **Compiler** evaluates bounded expressions, dependencies and constraints, then draws selected objects with common projection, typography, interaction and export behavior. Before adding an operation, try to express a different subject through the same interface. A repeated visual convention alone may only require an editable helper.

## Review a candidate

1. Hide the title and code. Ask a reader to identify the quantities and the relationship. Record a failure if the explanation comes only from the title.
2. Change a meaningful input. Verify the expected visible difference and the invariants. Test degenerate cases separately.
3. Try another construction with the same operations. A rail and a projection foot, for example, require different mathematics from emission yet share point, line and direction primitives.
4. Keep renderer tests in the inventory. Select studies manually and record the teaching question. Human recognition remains an open check until someone independent interprets the drawing.

## Remaining audit

The earlier [compiler audit](COMPILER-AUDIT.md) identified family-specific rendering and limited composition. This change addresses the publication path and one legacy example. Inspect named proof recipes, paired physics panels and automatic teaching overlays next. For each, preserve old revisions, extract reusable calculations where justified and move authored arrangements out of the default authoring path. The current gallery still includes JavaScript studies whose state and drawing code are coupled.
