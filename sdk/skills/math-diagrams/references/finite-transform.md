# Editable finite-machine transformations

End a finite `graph()` with a transformation. Use one operation per drawing. The output is an executable graph with the same example word. For partial transition tables use `nfa`, since `run` with an alphabet checks completeness before transformation.

```text
graph(); mathjax(); layer(A); layer(B); layer(C)
initial(A); final(C)
A->B("ε"); B->C("b"); C->C("b")
nfa("bb"); trace()
eliminateEpsilon()
```

The silent closure of A contains A and B. The emitted graph has a direct b transition from A to C. Its input cursor advances once on each b. In Node, `sdk.lowerGraph(input)` returns `{source,observations,standalone}` for a transformation and `undefined` for an ordinary graph. Save `source` to edit the result, apply another transformation, or pass it to `compareMachines` alongside the original machine without the directive.

| Last statement | Construction | Evidence in observations |
| --- | --- | --- |
| `eliminateEpsilon()` | Close before and after each letter. Mark a state final if its closure contains a final state. | `closures` gives each state's closure and target sets in alphabet order. |
| `determinize()` | Enumerate reachable subsets, including the empty set if reached. | Each output state lists its source `states`. |
| `complete()` | Preserve deterministic states. Add missing edges to a fresh looping sink if needed. | `sink` gives its ID or null. |
| `complement()` | Determinize and complete before flipping acceptance. | The subset map includes the accepting sink if reached. |
| `quotient()` | Minimize the reachable subset automaton. | Each class lists its `members`. The `partitions` array groups indices into `subsets` from the acceptance split to stability. |
| `trim()` | Keep states reachable from a start that can also reach a final. | `reachable`, `productive`, `useful` and a shortest accepted `witness`. Null denotes an empty language and "" denotes the empty word. |
| `reverse()` | Reverse edges and exchange initial and final sets. | Each state retains its `origin`. The same example word tests the reversed language. |
| `star()` | Add a fresh accepting start, silent entries and silent returns from every original final. | The new state is marked `synthetic`. |

For an empty trim or reversal with no original finals, a synthetic rejecting start keeps the graph executable. Declare `alphabet("01")` explicitly when missing symbols affect the intended language. Otherwise NFA execution infers letters from transitions and example input. Use one symbol per edge and distinct edge names for parallel transitions.

## Two inputs

Separate two complete graph programs with `against()`. The output uses the union of their alphabets and the first word. Both inputs must have valid example runs.

```text
graph(); layer(A); layer(B); initial(A); final(B)
A->B("t"); B->A("t"); run("ttt")
against()
graph(); layer(X); layer(Y); layer(Z); initial(X); final(Z)
X->Y("t"); Y->Z("t"); Z->Z("t"); run("")
product(and)
```

This product accepts odd lengths of at least three. `product(and)`, `product(or)`, `product(xor)` and `product(difference)` visit reachable pairs of subsets. Difference means left minus right. Each state records `left` and `right` source sets. The observations include `inputAccepted`, `rightAccepted` and `accepted` for the shared word.

Use `combine(union)` for independent initial branches or `combine(concat)` for silent links from left finals to right starts. States have distinct L and R identifiers and retain `operand` and `origin`. See `examples/tl/finite/` for eleven small programs.

## Limits

Both input and emitted source must fit 8192 characters. Graphs allow 64 states and 256 edges. NFA execution explores at most 128 subsets. The generated alphabet declaration allows up to 32 symbols. State identities and layer order survive local edits where possible. New layers, removed states and transformed edges can change spacing and routes. The compiler regenerates edge names and colors and drops manual pins, annotations and auxiliary tables. The ordinary emitted graph can be styled independently.
