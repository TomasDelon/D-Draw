# Graphs and automata

Start a `.dd` source with `graph()`. Write one statement per line or separate statements with semicolons. Use static or interactive SVG. Add `run("101")` or `shortest(A,B)` for [step playback](networks.md). Keep the `.dd` source for later edits.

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
