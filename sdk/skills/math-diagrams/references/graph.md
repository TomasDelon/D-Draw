# Graphs and automata

Start a `.dd` source with `graph()`. Write one statement per line or separate statements with semicolons. Use static or interactive SVG. Add `run("101")` or `shortest(A,B)` for [step playback](networks.md). Keep the `.dd` source for later edits.

## Automata with MathJax

Use `mathjax()` for new automata. Put raw TeX between double quotes in a .dd file, with one backslash per command. Use the same convention for states, arrows and graph annotations. Labels are measured and compiled to SVG outlines offline. A source without this setting preserves the original graph typography. Unsupported macros generate errors. Use the base and AMS math subset, with no external packages, markup, user macros or environments. Keep labels within 256 characters.

```text
graph()
mathjax()
layer(s)
layer(q_0,q_1)
layer(f)
set(I,q_0,q_1)
initial(s)
final(f)
s->I("\varepsilon")
q_0->f("a")
q_1->f("b")
nfa("b")
```

A set names existing states. Use it as the argument of initial or final, or at either end of a transition. A set-to-set transition expands to all ordered pairs, up to 256 edges in total. The NFA closes all starts under silent transitions before reading the first symbol. A deterministic run needs a single start. Both \epsilon and \varepsilon denote the silent symbol in an NFA. Stack labels can use `"a,Z\to AZ"`. Keep a space after a command followed by letters.

Use `node(A.q_0,"q_0^{(1)}")` for a local name. A.q_0 and B.q_0 are distinct IDs and display as q_0 until styled. A prefix alone creates no transitions or acceptance rules. Keep the underlying symbol of an executable transition simple. For a named edge `e:A->B("a")`, use `tex(e,"a_{1}")` to change only the displayed label. A condition written only in a label is illustrative. For an executable condition, use a named edge with `guard` in a [clock or counter](#clock-and-counter-traces) run.

```text
graph()
mathjax()
layer(p)
layer(q)
layer(r)
initial(p)
final(r)
p~>q("x")
q~>q("y")
q~>r("z")
```

Use ~> for a word path of unspecified internal structure. It can connect explicit states or return to its source. Use -> for a transition. Expand word paths into individual transitions before requesting execution. For an opaque machine with disjoint end sets, use the [scene notation assets](scenes.md). Leave the middle empty unless the construction actually needs visible states.

## Basic graph syntax

```text
graph()
id(parity)
title("Even parity of ones")
layout(compact)
layer(E)
layer(O)
initial(E)
final(E)
E->E("0")
O->O("0")
E->O("1",secondary)
O->E("1",primary)
```

Append `layer(S); E->S("X"); O->S("X"); S->S("0,1,X")` for a rejecting sink. Compact layout has three fixed slots and keeps earlier state centers in place. Each compact layer contains one node. The start arrow and double ring denote the initial and accepting states, respectively.

## Layers and styles

- `layer(A,B)` declares two nodes in an ordered layer. Use `layout(right)` for left-to-right columns, `layout(up)` for bottom-to-top rows or `layout(down)` for top-to-bottom rows. Rightward layout is the default.
- `layout(tree)` places each parent above its children, preserving edge order and leaf order. Declare one root in the first layer and each other node in the next layer after its parent, with edges written from parent to child. `layout(circle)` places all nodes around a circle in layer declaration order.
- `selected(A,B)` fills selected nodes with their palette role. `annotation(top,"formula")` and `annotation(bottom,"formula",secondary)` add plain Unicode text above or below the graph; formulas are supplied as text, not evaluated.
- `node(A,"Soil moisture",secondary)` sets the node label and its color. The ID stays `A`. Labels use plain Unicode text with JSON string escaping. Longer names in layered graphs are set as plain text at natural width. Short state symbols retain their circles.
- `initial(A)` marks the initial state. `final(B,C)` marks any number of accepting states.
- `A->B` draws a directed edge. `A--B` draws an undirected edge. A quoted label can carry a transition symbol, channel name, probability or weight. Graphs draw authored edges and labels as supplied. A run checks deterministic transitions. Check probability sums separately.
- Use `name:A->B("label",warning,dashed,36)` for a named edge with a custom appearance. The optional arguments in order are label, palette role, line style and route. Use an empty label `""` to skip label text. Available roles are `primary`, `secondary`, `tertiary`, `quaternary`, `warning`, `ink`, `muted` and `grid`. Strokes are `solid` by default or `dashed`.
- For a connection, the route is a signed bend between −65 and 65 pixels. Positive bends go to the right of travel in screen coordinates. Reciprocal and parallel connections use separate curves by default. Some straight edges bend automatically around intervening nodes. For a self-loop, supply `top`, `right`, `bottom` or `left` as the route to choose its side explicitly.
- Use distinct names for parallel edges so that each channel keeps its identity across edits. Edges without a name get an ID from their endpoints and direction. An optional `id(my-graph)` sets the SVG element namespace. Use distinct graph IDs for separately authored panels.

Nodes and named edges use up to 32 ASCII letters, digits and underscores. A figure ID starts with a letter and also permits hyphens. The 8,192-character source limit applies alongside the limits of 64 nodes and 256 edges. Large layers expand the viewBox. Node, edge and title labels are limited to 36, 48 and 100 characters respectively. Layered layout preserves the order you supply. Inspect crowded figures and adjust the order, labels or bends as needed.

See the [graph studies](../../../examples/studies/cycle-graph.json) for a causal diagram, a weighted route, relay coverage, parallel feedback channels and a divisor lattice.

## Stepping through input

Add `trace()` to a `mathjax()` graph with `run("word")`, `nfa("word")` or `stack("word","Z")`. Choose one view per graph from `trace()`, `table()`, `subsets()` and `minimize()`. The default rightward layout fits the transition labels and reserves extra room for loops.

```text
graph()
mathjax()
layer(p)
layer(q)
initial(p)
final(q)
p->p("a")
p->q("\varepsilon")
q->q("b")
nfa("aab")
trace()
```

The underline marks the last consumed symbol, with ε for the empty prefix. A heavier edge shows the transition just taken. Shading marks the current states and a double ring marks acceptance. Read the equation below the input from the previous configuration to the current one. The ending check or cross reports the verdict.

- Tap a symbol to jump to the end of its prefix, including silent moves. A prefix beyond an early halt selects the halt. Tap the graph to advance. Left and Right step, Home returns to the start, and Space plays or pauses.
- For an NFA, the first frame shows the declared starts. A separate ε* frame follows each symbol image or start set with outgoing silent edges. This frame takes the entire closure, including cycles, without moving the underline. In the example, try changing `aab` to `aba` and watch for the empty set.
- For a stack, `(p, AAZ)` means state p with A on top. A silent move can change the configuration without consuming a symbol. Write a literal underscore as `\_` on a trace edge and `_` in the input word. Long stacks may use exponents for repetitions. A trailing ellipsis abbreviates a long stack or set. Observations retain the full contents.

Use `sampleDrawing(source,phase).observations` for `cursor`, `activeStates`, `activeEdges` and `configuration`. Each entry in `walk.steps` records state and edge IDs, the consumed prefix length and the symbol, with null for the start. Silent closure also sets `closure` to true. Use `editDrawing(source,{op:"set-word",value:"ab"})` to change the input while preserving edge labels, the stack bottom and any step limit.

Compare [parity](../../../examples/atelier/automata/binary-parity.dd) with [division by three](../../../examples/atelier/automata/binary-remainders.dd) on the same six bits. Change the last bit to 0 in both. The first machine tracks the last bit, taking the empty prefix to have value zero. The second updates the remainder to `(2r + bit) mod 3`. In [double the second block](../../../examples/atelier/automata/double-block.dd), each a adds two stack symbols. Remove the last b and inspect the stack at the halt.

## Clock and counter traces

Both executions use `mathjax()` and include the trace automatically. One state is initial. A named directed edge reads one symbol. Use `guard` to test memory before crossing it and `update` to change memory on arrival. The drawing typesets these rules on their edges. The execution reads the rules directly. A `tex` display override alone has no effect on a run.

```text
graph()
mathjax()
layer(q)
layer(f)
initial(q)
final(f)
again:q->q("a")
fire:q->f("b")
update(again,reset)
guard(fire,"2<=x<4")
timed("aab",1,3,5)
```

**One clock.** The input pairs show symbols and absolute timestamps. The clock x starts at zero and advances by the elapsed time between events. Each positive delay has a separate frame, shown as a plus sign and the duration. Then the machine tests the guard and takes an instantaneous step. A reset sets x to zero. Here the last a resets x at time 3. The b at time 5 arrives with x equal to 2. Try changing 5 to 7 to test the open end of the interval.

Give one nondecreasing timestamp per symbol. Simultaneous events run in source order. Times and clock bounds range from 0 to 999999.999 with up to three decimals. Arithmetic uses integer thousandths. Timed edges can reset the clock. Each consumes a symbol.

```text
graph()
mathjax()
layer(p)
layer(f)
initial(p)
final(f)
put:p->p("a",ink,solid,top)
take:p->p("b",ink,solid,bottom)
close:p->f("c")
guard(put,"n<2")
update(put,+1)
guard(take,"n>0")
update(take,-1)
guard(close,"n=0")
counter("aababbc")
```

**One counter.** The nonnegative integer n starts at zero by default. A signed update adds its value, and `reset` sets n to zero. A move below zero is disabled. Change the word to `aaabbbc`. The third arrival finds the buffer full, even though the number of arrivals equals the number of departures. A slash marks the blocked symbol. The underline stays at the last consumed symbol.

Use `counter("word",start,limit)` for a different initial count or transition budget. Initial counts, guard bounds and magnitudes of changes are integers below one million. The default budget is 96 transitions and valid limits range from 1 to 96. A repeated configuration and a budget stop have separate symbols and a null verdict. Counter edges can read ε. See [counting down in pairs](../../../examples/atelier/automata/silent-pairs.dd) for several silent steps at one input position.

**Guard grammar.** Use one comparison of `x` or `n` with a constant on the right, with `=`, `<`, `<=`, `>` or `>=`. A bounded interval can use two ascending comparisons, as in `"1<n<=5"`. Declare at most one guard and one update per named edge. Competing edges with the same symbol must have disjoint enabled ranges. A silent edge competes with every other edge from its source. An optional `alphabet("ab")` checks symbols. A missing move with unread input rejects the word. Reaching a final state with no input left accepts it.

Both modes support up to 64 input symbols. Sample `observations.configuration` for `kind`, `counter` or `clock`, and the ordinary trace fields. Timed steps also report absolute `time`, with `elapsed` on delay frames. A blocked step records `attempt`, `candidateEdges` and no active state. An empty candidate list means no edge read that symbol. Otherwise the listed edges were disabled. A tap on an event selects the configuration after that event, before the next delay. For a local timing edit use `editDrawing(source,{op:"set-argument",target:"timed",index:3,value:"7"})` on the first example. To edit a guard, target `guard:fire` at index 1 and supply a quoted expression.

## Linked DFA table and trace

Append `run("101"); table()` to a deterministic directed graph with an initial state. The drawing adds an input cursor, a transition table keyed by state ID and symbol, and the complete state trace. Playback highlights the current state and next input symbol; after each transition it also highlights the table cell used and the corresponding trace entry. The cursor moves past the input at the final step. `run(""); table()` shows the initial state and an empty input (ε). Missing transitions appear as em dashes in the table; a run still requires a transition for every input symbol. With mathjax(), the table and trace display state labels while observations retain the original IDs.

Use `sampleDrawing(source, phase)` for a particular step, or `createRevision(source, {format})` with `static-svg`, `animated-svg`, or `interactive-svg`. The sampled observations include `cursor` (number of consumed Unicode symbols), `transition` (the transition just taken, or null initially), `table`, and `trace` alongside `walk` and `active`.

## Executions

Choose one execution after defining edges. Discoveries, augmentations and symbol reads select snapshots. A trace can also show elapsed time or silent moves between reads. The final snapshot is the static export. Use the arrow keys to step in the interactive SVG.

```
graph();layer(A);layer(B,C);layer(D);A--B("4");A--C("0");B--D("2");C--D("1");B--C("2");spanning()
```

Replace the last command with `bfs(A)`, `dfs(A)` or `shortest(A,D)`. Discovery breaks ties by source order. Spanning requires a connected undirected graph with nonnegative integer weights. Shortest accepts nonnegative decimals. An unlabeled edge costs one.

```
graph();layer(A);layer(B,C);layer(D);A->B("3");A->C("2");B->C("1");B->D("2");C->D("3");flow(A,D)
graph();layer(A,B);layer(C,D);A--C;A--D;B--C;matching()
graph();layer(A);layer(B);layer(C);initial(A);final(C);A->B("ε");B->A("ε");B->B("a");B->C("a");alphabet("ab");nfa("ab")
```

Use integer capacities up to 10^12. Flow marks positive-flow edges and the final reachable side of the cut. Matching requires two layers with undirected edges between them. The observations include the augmenting path and updated selected edges. At most 255 augmentations are allowed.

For a total deterministic machine, declare `alphabet("01")` before `run("101")`. A nondeterministic machine uses `nfa("word")` with ε for silent edges. By default its active set starts at the initial closure. The trace view shows that closure as a separate step when there are silent edges to follow. The sampled walk includes up to 128 reachable subsets, their transition indices in alphabet order, and a minimized class per subset. These are inspection data. The drawing highlights the original states. Only deterministic runs support `table()`.

## Local placement

```text
graph();layout(compact);layer(A);layer(B);initial(A);final(B);x:A->A("0");y:A->A("1");f:A->B("a",primary);g:B->A("b",secondary);pin(f,.4,left,4)
```

Name an edge before placing its label. In pin(f,.4,left,4) the fraction is the parameter along the visible path from start to end. Left and right follow the direction of travel. Gap is in drawing units. Fractions range from .05 to .95 and gaps from 0 to 32. Automatic labels respect the reserved space. Self-loops take different available sides. Explicit sides and bends reserve their lanes before automatic routing. Use auditDrawing to find graph-layout warnings with the affected edge ID if the layout runs out of space or two explicit routes coincide.

## Reachable subsets and equivalence

```text
graph();regex("(a|b)*abb");alphabet("ab");nfa("aabb");minimize()
graph();layer(A);layer(B,C);initial(A);final(C);A->B("ε");B->A("ε");B->B("a");B->C("a");alphabet("ab");nfa("aab");subsets()
graph();layer(A,B);layer(C,D);f:A--C;g:A--D;h:B--C;matching(paths)
```

A regular expression generates a position automaton. State 0 is the start and each numbered position represents one occurrence of a letter or digit. Use ε for the empty word, parentheses, concatenation, alternation with | and postfix *, + or ?. Use an explicit alphabet to include symbols absent from the pattern. Limits are 63 literal positions, 256 transitions and 128 reachable subsets.

Use subsets() or minimize() after nfa to display the reachable state sets and follow execution. S identifies a subset, C an equivalence class and a star an accepting row. Repeated class IDs show the sets combined by minimization. A missing transition reaches ∅. Displays accept up to 32 rows and 12 symbols. Sample walk.distinguish[i][j] for a shortest separating suffix between two subset indices. Null means equivalent and the empty string means the states already disagree on acceptance.

For bipartite matching, matching(paths) inserts a step before each augmentation. Solid green edges enter and dashed warning-colored edges leave the matching. Sample walk.steps for the ordered path, removals and matching value before and after the change.

## Stable routes and fixed vertices

```text
graph();layer(A,B,C);layer(D,E,F);A--D;B--F;C--E;arrange(A,B,C,D)
graph();layer(A);layer(B,C);p:A->B("4");q:A->B("7");r:A->C("2");selectEdge(q)
graph();layer(A);layer(B,C);layer(D);A->B("0");A->C("0");B->D("1");C->D("1");shortest(A,D)
```

Use arrange() to reduce crossings by swaps within layers. List nodes that must keep their authored positions inside the parentheses. This bounded local search handles connections between consecutive layers in right, up and down layouts. The crossings observation counts straight centerline crossings before bends. A global minimum is not guaranteed. To switch between tree, circle and layered layouts, keep the same layer and edge declarations and use layout(tree), layout(circle) or layout(down) when the topology allows it.

Use selectEdge(q) to emphasize a named edge independent of its text. For shortest paths, equal costs keep the first discovered path. Zero is a valid cost. Negative weights and unreachable destinations raise diagnostics.

## Partial orders and hypergraphs

```text
graph();layer(O);layer(A,B);layer(I);O->A;O->B;A->I;B->I;O->I;hasse()
graph();layer(A,B,C,D);hyper(X,A,B,C);hyper(Y,B,C,D)
```

Declare the order from bottom to top. hasse() shows just the cover relations. It rejects cycles and edges running against the layer order. The first example draws a diamond lattice. The author supplies the order, with no automatic assumption that arbitrary inputs form a lattice.

hyper(X,A,B,C) creates an incidence vertex X connected to members A, B and C. Declare the members in layers and use a unique name per hyperedge. The last layer lists incidence vertices. Sampling exposes the original groups in hyperedges. Traversal operates on the incidence graph.

## Animation meaning

For animated SVG, generateDiagram and freshly compiled revisions provide timeline.meaning and timeline.clock outside the artifact. The clock describes playback. Graph traces use execution, network connection highlights use selection, the pendulum uses simulation and proof stages use derivation. Other constructed motion uses construction by default. Unclassified artwork uses unspecified. Obtain physical time from the model observations when available. A bond highlight indicates selection only.

## Finite collections

```text
graph();factor(60)
graph();residues(7,-2,5,12,8)
graph();residues(6);operation(multiply)
graph();partitions(5)
graph();permutations("aab")
graph();necklaces("aabb")
graph();bracelets("abcd")
```

factor accepts integers from 2 through 1000000. Prime leaves are filled. residues accepts a modulus from 2 through 64 and marks the classes of up to 128 signed representatives. operation(add) or operation(multiply) adds a table through modulus 12. The secondary color marks units and the warning color marks nonzero zero divisors. Sample observations.collection for each inverse or zero-product witness. This arithmetic is modulo n. Only prime moduli produce fields.

partitions lists positive summands in descending order. permutations lists distinct arrangements. necklaces identifies rotations, and bracelets also identifies reversals. Use up to eight ASCII letters or digits and at most 64 distinct results. Sampling exposes collection.items and, for words, the action permutations, the orbit of each representative and indices of transformations fixing it. Edit the generating statement by name to recompute the collection.

## State and memory

```text
graph();layer(P);layer(Q);layer(F);initial(P);final(F);a:P->P("a,Z→AZ");b:P->P("a,A→AA");c:P->Q("b,A→ε");d:Q->Q("b,A→ε");e:Q->F("ε,Z→ε");stack("aabb","Z")
graph();layer(S);layer(F);initial(S);final(F);x:S->S("1→1,R");y:S->F("_→1,S");tape("11")
```

stack takes a word and an initial stack symbol. By default the first row shows the input and the second shows the stack with its top on the left. A transition reads one input symbol and replaces the top with up to four symbols. ε reads nothing or pops the top. Silent moves must be unambiguous. Acceptance requires a final state and fully consumed input.

tape starts at cell zero. A transition reads and writes one symbol, then moves left, right or stays in place. Underscore represents blank. The tape extends in both directions. A final state halts immediately.

Use ASCII letters, digits or underscore. Both commands take an optional final step budget from 1 to 96 with default 64. Sample walk.steps and walk.stop. A check means accepted, a cross means rejected, a circular arrow means a repeated configuration and dots mean budget exhausted. Only rejection and acceptance yield Boolean verdicts. The visible memory window scrolls. A history contains the entire memory.

## Derivations

```text
graph();rule(E,"E+E","x");parse("x+x+x",1)
graph();rule(S,"AB");rule(A,"x");rule(B,"SB");expand(3)
graph();premise(A,"P");premise(B,"P→Q");infer(C,"Q","→E",A,B);infer(D,"Q∨R","∨I",C)
```

The first nonterminal starts the grammar. Use one uppercase ASCII letter per variable. List nonempty alternatives of at most eight symbols. parse accepts up to 20 tokens and an optional one-based tree number. The second tree for x+x+x groups the first two terms. Each step underlines the half-open token span of the next leftmost rewrite. Sample walk.count, walk.steps and node spans. Unit cycles, missing productions and inexact parse counts fail explicitly. Use at most 32 productions and 64 tree nodes.

expand rewrites all variables in parallel for up to 32 rounds with one production each. Trailing dots indicate a depth cutoff. walk.stop distinguishes limit from terminal. Exceeding the 64-node drawing limit raises an error.

premise binds a formula to an ID. infer names a conclusion, formula, rule label and one or more premise IDs. Steps follow the dependencies. Rule names and logical validity are author assertions. Circular dependencies and missing premises are rejected.

## Finite maps and interpretations

```text
graph();layer(A);layer(B,C);layer(D);f:A->B("f");g:B->D("g");p:A->C("p");q:C->D("q");commutes("f g","p q");members(A,a,b);members(B,u,v);members(C,j,k);members(D,x,y);map(f,v,u);map(g,x,y);map(p,j,k);map(q,y,x)
graph();members(A,1,2,3);members(B,2,3,4);difference(D,A,B);overlap(I,A,B);incidence()
graph();truth("P -> Q")
graph();members(U,a,b,c);members(P,a,b);members(Q,b,c);forall(U,"P -> Q")
```

List arrows in travel order. Without maps, commutes records an assertion marked by ?. For verified equality, list the ordered members of each object and the image of each domain member in order. A noncommuting square returns a counterexample under observations.comparison. Finite sets deduplicate members in first-occurrence order. Use union, overlap or difference to define another named set. incidence connects every set to exactly its members.

truth enumerates Boolean assignments for up to five variables. Use !, &, | and -> in decreasing binding order, with right-associative implication and parentheses. forall and exists evaluate one bound variable over a named nonempty universe of up to 32 elements. Each predicate is its named subset. The active row colors the true subexpressions. These commands do not quantify over arbitrary structures or prove theorems.

For graphs, circuit diagrams and trusses, a shared SDK profile such as `{typography:{scale:1.1},vectors:{arrowhead:'filled',arrowSize:12}}` adjusts labels and arrows. Sizes range from 6 to 15. Use `'none'` to suppress tips. With default vector settings the compiler retains each family's original arrow style. A short physical vector caps its head length at 38% of the shaft plus tip length.

Automata use the theme ink for state outlines. A double ring means
acceptance. A soft interior disk marks the current state without changing
the stroke. On an explicitly selected state a small inset dot marks
activity. Use `node(A,"A",secondary)` only when the color carries meaning.

### Automaton drawing conventions

Keep every self-loop symmetric, with the same radius and chord across states. Rotate it to change sides. Place its label independently. For a long guard or stack operation, increase the distance between the two states just enough to clear the label and arrowhead. Keep short transitions compact.

Choose path notation independently of how the states are drawn. A wavy arrow labeled by a word can join two ordinary states, including states in different machines in a larger construction. It hides the individual transitions along the path. A single bent arc still denotes one transition.

Use an oval to hide the internal graph. For disjoint initial and accepting sets, place I and F inside the end regions. Trace each end along the oval with a straight inner boundary. Double the entire contour of F. Leave the middle empty unless the requested construction explicitly exposes internal structure. These are review conventions pending compiler support.

For a picture of an unspecified machine, start from this working source. Use `node generate-cli.cjs assets notation` to inspect the anchors.

```text
scene(540,346,1)
rect(0,0,540,346,#101113)
load(notation)
A=twoEnds(270,173,209,121,#e6ebef)
label(I,A.L.x,A.L.y,31,#e6ebef)
label(F,A.R.x,A.R.y,31,#e6ebef)
```

[Word path](../../../examples/verification/automata/07.dd) uses `wavy(P,Q,ink,tip)` independently. [New start](../../../examples/verification/automata/09.dd) attaches a silent arrow to the initial set. [Concatenation](../../../examples/verification/automata/11.dd) connects two endpoint sets. In these pictures, each double end belongs to its local machine. State the global accepting set separately when reasoning about the composition. Use graph execution to answer acceptance questions. A scene arrow alone does not compute reachability.

## Run a machine without rendering

An execution command specifies the kind of machine and one example input. Reuse its transitions and guards with another word. Save the example or an edited revision directly from its D Draw source.

```sh
ddraw start lab-binary-parity even.dd
ddraw start lab-binary-remainders third.dd
ddraw compare even.dd third.dd
ddraw run even.dd --word 10
ddraw start third.dd reject.svg --word 10
ddraw start lab-reset-window clock.dd --word ab --times 1,3
ddraw run clock.dd --word ab --times 1,5
```

`10` is the shortest separating word. It represents two in binary. The parity machine accepts it and the remainder machine rejects it. For the clock, the elapsed time changes from two seconds to four. Check that the right endpoint of the guard is open.

In Node or offline Studio, `const run = sdk.compileMachine(source)` returns a function. Call `run()` for the authored input, `run("10")` for another word or `run("ab",[1,5])` for a timed word. Use `""` for empty input. Each result owns its steps. Check `stop` when `accepted` is null. A cycle or transition limit does not certify rejection. Use `sdk.withWord(source,word,times)` to create editable text. In Studio use `dd` in place of `sdk`.

`sdk.compareMachines(leftSource,rightSource)` explores reachable pairs of subsets breadth first. The comparison uses the union of the two alphabets, with missing transitions going to the empty subset. A DFA run on an undeclared edge still reports an error. Declare a total transition table if you intend to replay every witness with `run`. Only finite `run` and `nfa` machines are supported. Each determinization is limited to 128 subsets. Product search stops with a diagnostic after one million transitions. `word:null` means equivalent and `word:""` is a disagreement on the empty word. A witness longer than 64 symbols exceeds the illustration input limit.

## Formal language transformations

Choose one final operation. Keep its input as the revision source. In the
JavaScript SDK, `sdk.lowerGraph(input)` returns the derived D Draw program
and observations for supported transformations. Ordinary graphs return
`undefined`. If `standalone` is false, the intermediate exceeds the 8192
character input limit. Edit the compact original or shorten the input word
before using the expansion as a separate drawing.

- [Finite operations](finite-transform.md), [synchronization](synchronized.md),
  [elimination and Arden equations](state-elimination.md)
- [Patterns and tokens](word-machines.md), [automaton to grammar](machine-grammar.md)
- [Grammar analysis, conversions, CYK, SLR and parse trees](cfg.md)
- [Judgments and inference bars](inference.md)

Use `unify()` to solve explicitly supplied first-order type constraints.

```text
graph()
constraint(App,"a -> b","int -> c")
constraint(Cond,"c","bool")
unify()
```

A lowercase letter with optional digits names a variable. Other names are
constants. Products bind more tightly than right-associative arrows.
Parentheses override grouping. Use up to 24 constraints of at most 100
characters per type. The solver bounds expanded terms to 60 nodes and
traces to 48 steps. Inspect `observations.unification` for the originating
rule, substitutions, constructor clashes and the occurs check. This solves
the constraints supplied by the author. Generalization and instantiation
of polymorphic expressions remain the author's responsibility.
