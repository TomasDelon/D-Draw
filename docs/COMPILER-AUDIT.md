# D Draw compiler and visual audit

Review target `c200d1c`. Read this alongside the [geometry-first decisions](GEOMETRY-FIRST.md), the [new backlog](ILLUSTRATION-ROADMAP.md) and the [reproduction script](../checks/discipline-audit.cjs). This review proposes changes. It grants no new release status.

## Verdict

D Draw has drifted from its own philosophy in three places. A user must choose a drawing family too early. Each renderer decides too much about visual presentation. Some outputs look authoritative while the compiler has checked only that their syntax and coordinates are valid.

Keep the bounded expression evaluator, geometric dependencies, domain solvers, offline SVG, original palette, small authoring examples and source recovery. The existing 69 historical comparisons protect particular examples. They cannot establish that an unfamiliar scientific brief will work.

## Evidence and independent review

Terra independently reviewed the code with read-only access. The coordinating review reproduced or narrowed its findings and added visual and authoring checks. Run `node checks/discipline-audit.cjs` from the repository root. The command prints observations, including failures, without asserting that current defects should persist.

1. **Composition breaks between disciplines.** [Dispatch](../sdk/figure.cjs#L5) chooses a family before shared objects are available. [Panels](../sdk/figure.cjs#L24) can arrange separate pictures. They cannot bind a plot to the voltage of a node. Appending a model vector to the truss fails. Appending a plot to the divider even changes the parser selected. [Model resultants](../sdk/model-annotations.cjs#L2) already demonstrate the desired reuse inside one family.
2. **Scientific meaning can be lost in drawing.** A 9 V ideal source and a 1 kΩ resistor between the same two nodes correctly yield 9 mA. The [symbol renderer](../sdk/schematic-symbols.cjs#L20) draws both on y = 180, with the battery plates inside the resistor zigzag. The audit gives no warning. This is the first visual regression to fix. Topological connectivity must survive changes of route.
3. **Chemistry has an unmarked trust boundary.** [Atom parsing](../sdk/schematic.cjs#L50) accepts Xx triple-bonded to H. The drawing audit returns zero warnings. Duplicate bonds and unsupported bond orders are checked. Element identity, valence and formal charge need separate handling. Explicit abstract sites must remain available for teaching.
4. **Layout depends on accidental scale.** The independent review suspected all large single layers. Direct measurement narrows that finding. The right and down layouts expand and space centers 68 units apart. The [circular layout](../sdk/graph.cjs#L340) puts 64 circles of diameter 44 only 9.323 units apart in a 4458 by 300 viewBox. A three-carbon chain with x coordinates 0, 1 and 40 fails the short-bond check. The author should be able to preserve physical coordinates and choose a schematic layout or a detail view.
5. **Appearance is inconsistent by construction.** The same 365 px placement gives nominal small text of 10.53 px on the route, 10.34 px on the truss and 13.38 px on the molecule. These estimates use viewBox scaling, not measured glyph bounds. Chemical symbols may deserve prominence. Their size, weight, baseline and clearance should follow deliberate roles. Compare [atom text](../sdk/schematic.cjs#L123), [lab labels](../sdk/lab-api.cjs#L85) and [graph labels](../sdk/graph.cjs#L418). The active ring of a state must never resemble an accepting ring. Selection should never obscure arrow direction, load sign or bond order.
6. **Recovery and semantic editing differ.** All eight sources in [the network set](../sdk/examples/verification/networks.json) round-trip. Seven return INTENT_UNSUPPORTED from [structured inspection](../sdk/intent.cjs#L59). Only Forces exposes inspectable model objects. An AI can recover and replace text today. It cannot reliably ask which other objects depend on a particular resistor or atom.
7. **Playback can imply a false process.** [Steps](../sdk/steps.cjs#L27) highlight authored parts every 0.8 seconds. That can teach structure. It cannot establish current flow, deformation or a reaction mechanism. Store the distinction between selection, explanation and simulated time in the drawing. Keep animation looping by default with a meaningful return.
8. **Example-specific code exists.** [Named proofs](../sdk/lab-proof.cjs#L2) select two fixed constructions. Existing documents must still open. Move new lessons into ordinary editable sources and reuse geometry, constraints, annotations and motion. A circuit solver or an automaton transition rule is legitimate domain behavior. A hard-coded voltage divider lesson belongs outside the compiler.
9. **Quality gates are fragmented.** [Default SDK tests](../sdk/package.json#L10) omit direct execution of the network suite. The drawings and composition scripts exercise more. Add a short default mixed-domain smoke test and keep the expensive cross-browser matrix separate. A passed export alone is insufficient.
10. **Portability depends on the route.** The independent reviewer found a Python export path in [renderStatic](../sdk/compiler.cjs#L173). The new direct SVGs follow [figureRenderer](../sdk/generation.cjs#L94) in Node. Do not assign Python to the latter. Publish separate requirements and measurements for each route.

## Smallest architecture change worth making

Keep existing source dialects as input adapters. Start by sharing one named point, one scalar quantity and one vector between the truss and model modules. Give each a stable identity, source location, dependencies, units where appropriate, validity and permitted edits. Let the domain solver own equilibrium. Let projection and typography own presentation. A route may bend on paper without moving a physical joint.

The first release test is a triangular truss whose apex moves horizontally. Render the member forces, reaction arrows and a linked reaction plot from that single construction. For supports at 0 and 6 and a downward load of 8 at x, the right reaction is 8x/6. Verify 2, 4 and 6 at x = 1.5, 3 and 4.5. Collapse the height to zero, report instability, clear invalid dependents and restore them when valid. Then change the load in a recovered SVG and recompute all views. The second test reuses the scalar in a divider and its transfer curve. If it requires a new plotting engine, the shared interface has failed.

Use the existing model, material, projection, revision and audit modules wherever they fit. Keep specialized routing and domain symbols. Avoid a new runtime, an engine rewrite or a new ecosystem of services. Consider another backend only after a measured failure on a representative scene. Leave ordinary rendering independent of any gallery.

## Visual review contract

Review the original pre-handoff drawings and regenerated candidates side by side, with identifiers hidden. Include an old sphere section, trefoil, tangent, parity machine, ring, divider and loaded bridge. Check a static still, an intermediate state and the worst camera angle. Reject a drawing if the viewer cannot tell what connects, which line is in front, what can move, or which mark a symbol describes. Preserve the existing mathematical character and palette. Keep labels short and directly attached. Keep legends, values, axes, ticks and grids opt-in unless intrinsic to the subject. Require explicit human aesthetic approval of the reference set before declaring a house style finished.

## Authoring target for the first demonstration

The following is a design sketch. It does not compile at c200d1c. Prototype it with the existing parser and compare it with a named model declaration before choosing syntax.

```text
truss()
x=drag(3,1,5)
A(0,0)
B(6,0)
C(x,4)
pin(A)
roller(B)
bar(A,C)
bar(B,C)
bar(A,B)
load(C,0,-8)
show(reaction(A),reaction(B))
panel(plot(reaction(B).y,x))
```

The drawn joint, solver input and plot must all refer to the same x. The graph samples the actual reaction over the declared domain. Moving C updates its marker. Hard-coding the analytical formula in the drawing would defeat the test. The formula belongs in an independent check. Reuse the same binding for a varying resistance and measured voltage. A local exception for truss plots fails the acceptance test.

### Order within the first milestone

- **Repair known false outputs first.** DD-001 through DD-004, DD-051 and DD-052. Each needs a failing fixture, a fix and a regression through the public interface.
- **Prove composition on one real drawing.** DD-011 through DD-017, DD-041, DD-049 and DD-211. Only introduce the object types the truss and divider actually require.
- **Review a physical-size proof sheet.** DD-021 through DD-030 and DD-031 through DD-035. Use the same theme, nominal type scale and output width across disciplines. Listen for confusion about the science before discussing taste.
- **Verify transfer.** Run the divider, automaton and molecule edits on the extracted package. Exercise the same revision tools on all four. Publish failed cases as well as successes.
- **Decision gate.** Approve the shared visual direction and the authoring syntax together. Continue with subject-specific extensions only when these examples survive edits without special handling.
