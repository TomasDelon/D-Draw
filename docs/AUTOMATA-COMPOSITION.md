# Automata from reusable drawing operations

## Decision and working evidence

Use one definition of each mathematical object. Allow several views of it. Keep the theorem, examples, word and teaching sequence in editable source. The compiler should know how to connect endpoints, evaluate transitions and display a configuration. A request to draw Kleene star does not justify a Kleene-star drawing opcode.

[Notation source](../sdk/examples/assets/notation.dd) contains the visual geometry, written entirely in existing D Draw. The asset catalog packages the source for offline loading. Changing a word path never changes the enclosing region. The straight wave uses evenly spaced samples and a short run into the tip. It needs constant endpoints to choose its sample count. The current opaque region assumes two disjoint, nonempty sets. A single state that both starts and accepts is a counterexample to that convention. Show it explicitly with an incoming arrow and a double ring.

Run `node checks/automata-composition.cjs`. It builds `output/automata-composition/index.html` with eight static compositions wrapped in navigable SVGs. Each source button shows the exact input. The test also runs five graph inputs and checks 39 portable revisions, three formats each. The eight scene inputs were separately compiled in offline Studio, recovered and compared against the SDK. No compiler grammar or execution engine changed in this experiment.

## Coverage by study

The numbers refer to the review sequence. A notation sample demonstrates a picture only. An execution probe checks calculated data and does not imply parity with the hand-drawn reference.

| Study | Working pieces | Remaining requirement and falsifiable check |
| --- | --- | --- |
| 01 Even parity | [DFA](../sdk/examples/verification/automata/01.dd), run, incoming arrow, final ring | Render state subscripts and the consumed symbol using measured MathJax. Removing the last 1 changes acceptance. |
| 02 Silent branching | [NFA](../sdk/examples/verification/automata/02.dd), closure, active sets | Animate silent hops separately with a stationary cursor. The initial closure is A,B,C. After a it is B,C. A silent cycle must terminate. |
| 03 Moore | DFA vertices already identify the output lookup key | Attach output to each state. Show the initial output and one more per consumed symbol. A Mealy variant attaches output to edges instead. |
| 04 Parentheses | Existing stack trace handles restricted symbols and top replacement | Support quoted parentheses and explicit end-of-input guards. Match empty, nested, premature close and leftover open cases. Group equivalent pushes in the view. |
| 05 Counter | Existing arithmetic and bounded updates can calculate the example | Bind a nonnegative integer register to the graph trace. Disable decrement at zero. Test aabb, aab, abb, ba and empty input for positive equal runs. |
| 06 Clock | A scene can rotate a needle and draw the interval | Accumulate elapsed event time, apply guards before resets. Test b just outside and exactly at 2 and 4 after a. Keep playback speed independent of event time. |
| 07 Word path | [Two explicit machines](../sdk/examples/verification/automata/07.dd), local pair asset and wavy connector | Preserve local starts. A path in the surrounding graph must not silently become a one-symbol transition. Ask for a witness if executing it. |
| 08 Abstraction | [Two end regions](../sdk/examples/verification/automata/08.dd) | No hidden states, no internal walk. A symbolic set can have an anchor without an enumeration. |
| 09 New start | [External start](../sdk/examples/verification/automata/09.dd) | A new sole start s points by ε to every former start. A symbolic I suffices for drawing. Executing needs actual membership. Preserve empty-word acceptance. |
| 10 Union | [Branching](../sdk/examples/verification/automata/10.dd) | Disjoint state IDs. Global finals are the union of both final sets. Check empty-word acceptance in either operand. |
| 11 Concatenation | [Pair of regions](../sdk/examples/verification/automata/11.dd) | Connect every first final to every second start by ε. Only the second finals are global finals. Test both nullable cases. |
| 12 Star | [External return](../sdk/examples/verification/automata/12.dd) | New sole start also accepts. Keep original finals. Return from F to I. Check zero, one and several factors, including an operand accepting ε. |
| 13 Reversal | [Exchanged roles](../sdk/examples/verification/automata/13.dd) | Exchange sets and reverse every edge, including silent edges. Verify acceptance against reversed words. Two reversals restore the original relation. |
| 14 Determinization | Append `subsets()` to 02. Reachable subsets and transition indices exist | Generate a linked second graph with stable set identities. The probe has four reachable subsets including the empty sink. |
| 15 Minimization | Append `minimize()` to 02. Final classes and distinguishing suffixes exist | Record refinement rounds and a splitting witness. The four subsets merge to three classes. Distinguish the reachable empty subset from an accepting one using ε. |
| 16 Pumping | [Repeated-state sketch](../sdk/examples/verification/automata/16.dd) with three word paths | Select the same state at two different prefix lengths among the first n+1 positions of an accepting DFA run. Require nonempty y and length of xy at most n. Test zero, one and two repetitions without claiming these samples prove the theorem. |

## Proposed implementation order

1. **Shared geometry and typography.** Let a graph view expose named centers, silhouettes, named sides, edge paths and measured label bounds to scene composition. Reuse the current graph router, pinning and MathJax outlines. Clip endpoints automatically, use a fixed loop chord and radius independent of text, and increase only the affected gap when the actual label bounds require it. A word path references any two anchors. Decorate the underlying curve by arc length so a loop and a straight line share the same wavelength. Test on a network route and a signal sketch. Retire manual tip offsets and the custom sampled loop in 16 when these pass.
2. **Names and sets.** Allow local graph definitions with scoped names. Extend the single initial declaration to a set in nondeterministic mode. Reuse singletons for deterministic runs and reject ambiguous starts there. Keep local final markings separate from global acceptance. Represent empty, overlapping and unknown sets distinctly. A symbolic edge from F to I means a relation between sets. Explicit expansion must preflight the edge budget, including the Cartesian product. Check two graphs that both use q₀ and rename one without affecting the other.
3. **One trace with independent views.** Adapt graph-walk, graph-execution and graph-memory to expose configurations, consumed and pending indices, transition IDs, active sets, outputs and memory changes. Keep clocks on event timestamps. A view can request the tape, a stack column, an output row, a counter or a dial. Never parse rendered TeX to decide a guard. Keep typed symbols separate from display marks. Add bounded updates only when existing state expressions cannot carry the invariant. Recompute from the last changed input. A seek and a replay must agree at the same event, including zero-time transitions.
4. **Graph transformations with correspondence.** Expose existing reachable sets, quotient classes and witnesses as objects usable by another view. Store provenance for each state and edge. Extend the existing partition algorithm to report refinements. Author the order of reveals in source. Implement 09–13 as compositions of copying, set selection, reversal and relations. Compare language membership on small generated machines and check nullable operands and silent cycles.
5. **Teaching and editing costs.** Keep first examples small, expose one editable word and demonstrate one local change. Measure source length, number of literal coordinates, edits needed after changing a label, layout warnings and first-attempt correctness. Check 365 and 720 pixels, both themes, keyboard stepping, reduced motion, portable recovery and Studio parity. Treat diagram readability, semantics and performance as separate gates. Retain the prior revision emitter for any change to existing SVG bytes.

## Suggested author interface for discussion only

The following is design notation, not supported syntax. Prefer extending graph and scene to adding another language.

```text
A = region(I,F)
s = state()
initial(s)
s -> A.I(ε)
```

The same endpoint mechanism would express a word path from one named state to another, such as `path(A.q1,B.p0,w)`. A concrete machine can supply its initial set to a region view. Unknown membership permits drawing but prevents execution with a diagnostic at the requesting statement. A concrete instance binds the region to a graph and expands the relation once, before playback. The string w is a displayed word variable until an actual word and relation are supplied.

## Later families and limits

- Completion, complement, intersection, difference, mirror, pruning and equivalence use explicit alphabets, products, reachability and witnesses. Complement requires a complete deterministic automaton. Keep shortest counterexamples inspectable.
- Regex elimination, language homomorphisms, prefixes, factors, residual languages and Myhill–Nerode use named paths, words and partitions. Preserve ε versus the empty language. A macro-path may expand into several edges and fresh states.
- The existing tape and grammar facilities are starting points for Turing configurations, parse trees and CYK. Additional storage, LL/LR tables and ambiguity views require separate semantics and tests.
- Probabilities, weights, Büchi acceptance, timed reachability, Petri nets and cellular automata need their own validity rules. A clock replay checks a timed word only. A Büchi witness needs a reachable accepting cycle, not a finite final-state verdict. A counter trace with a budget cannot decide an unbounded problem.

## Implemented compiler pass

The [sixteen editable sources](../sdk/examples/verification/automata-tex) use two entry points. [Graph syntax](../sdk/skills/math-diagrams/references/graph.md) adds measured MathJax, scoped identifiers, finite sets, multi-start closure, expanded transitions and independent word paths. [Scene syntax](../sdk/skills/math-diagrams/references/scenes.md) places arbitrary supported TeX on named anchors. The circular site and trimmed connector use ordinary source in the notation asset. No theorem name dispatches to a picture.

Run `node sdk/scripts/studio-build.cjs` then `node checks/automata-tex.cjs --studio` from the repository root with the development dependencies and Playwright Chromium installed. The check builds the self-contained HTML in `output/automata-tex/index.html`, verifies 44 portable revisions, compares interactive artifacts with offline Studio, and toggles each source at two widths. Use `node sdk/test-automata-tex.cjs` for focused mathematical and layout checks. Regenerate the offline CommonJS engine after vendor changes with `node sdk/scripts/mathjax-engine.cjs`.

In this new series 01–04 and 14 have executable traces. The clocks and counters in 05 and 16 are notation. Execution for those registers and separate silent microsteps remain open. Named sets are concrete and flat. An oval has symbolic endpoints only. Scoped identifiers distinguish states but do not import a machine or infer its initial or accepting set.
