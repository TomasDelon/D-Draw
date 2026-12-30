# State elimination and Arden's lemma

Start with an executable finite graph. End with `eliminate(B)` to draw a generalized automaton after removing B. Use `equations(B)` to show the same update with the recurrence and its solution. List several states in the desired order. Empty parentheses remove every original state in declaration order.

```text
graph(); layer(A); layer(B); layer(C)
initial(A); final(C)
A->B("a"); B->B("b"); B->C("c"); A->C("d")
nfa("abbc")
equations(B)
```

Here the suffix language at B satisfies `X(B) = b X(B) | c X(C)`. Since b excludes the empty word, Arden's lemma gives the unique solution `X(B) = b* (c X(C))`. The updated edge from A to C reads `d|ab*c`. The graph marks edges touched by the last substitution. To obtain the full language expression, change the last line to `eliminate(B,A,C)`.

The compiler adds a fresh initial state and a fresh accepting exit, connected to the original starts and finals by ε. Each elimination of k replaces every path label from i to j by the union of its previous value and the ordered product

```text
R(i,k) R(k,k)* R(k,j)
```

Parallel alternatives use `|`. Juxtaposition means concatenation. A missing edge denotes ∅. If the loop admits ε, the expression still describes the least solution. The equation view marks that case explicitly. Use `examples/tl/finite/least.dd` to see it.

## Inspecting a derivation

In Node, `require('./state-elimination.cjs').transform(input)` returns `{source,observations}`. The emitted graph is an editable static drawing. Its edges can represent whole languages. The example word and acceptance refer to the original executable automaton. The observations include the initial equations, the remaining state IDs, generalized edges and one step per pivot.

Each step gives the right-hand side, loop, empty-word test, residual expression, solution, guarantee, substitutions and resulting equations. In each update inspect `before`, `incoming`, `outgoing`, `bypass` and `after`. The final `expression` is null until every original state has been removed. A finished expression of ∅ denotes the empty language. Other expressions can be checked with `regex` and `compareMachines` when within the position automaton limits.

Use up to 14 original states, single ASCII letters, digits or ε on edges and 128 characters per derived expression. The graph source and MathJax label limits also apply. For dense graphs, try an order that removes states with few predecessors or successors first. To show intermediate stages, draw successive prefixes of the elimination order from the original machine.
