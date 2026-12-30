# Synchronize two finite machines

Use `synchronize("s")` when two machines can prepare independently and must take event `s` together. Separate their graphs with `against()`. Give the first graph the word to test in the combined machine. Use `nfa("")` on the second graph.

```text
graph(); mathjax(); layer(A); layer(B); layer(C)
initial(A); final(C)
A->B("a"); B->C("s")
nfa("bas"); trace()
against()
graph(); layer(X); layer(Y); layer(Z)
initial(X); final(Z)
X->Y("b"); Y->Z("s")
nfa("")
synchronize("s")
```

Pilot A prepares on `a` and pilot X prepares on `b`. Both `abs` and `bas` work. In `asb`, X is still waiting for `b` when the launch signal arrives, so neither pilot can launch. The combined machine accepts when both pilots finish.

- List shared symbols once each in the final string. A shared event needs an enabled transition in each machine and consumes one input symbol.
- A private event advances one machine. When both can take that event, the NFA explores both choices. With `synchronize("")`, the pilots need two separate launch signals, so `asbs` works.
- Silent ε moves always happen locally. Omit ε from the shared string. Each machine takes its own silent closure before the first event and after moving.
- Each graph must parse independently. If you declare an explicit alphabet on the first graph, include every symbol in the combined example word.

Use `sdk.lowerGraph(input)` to obtain editable `source` for `sdk.compileMachine(source)`. The emitted graph contains no ε edges. Look up each P state in `observations.states` for its `left` and `right` sets of original state IDs. Each entry in `observations.transitions` records which side moved (`left`, `right`, or `both`). The first graph supplies the ID, title and example word. For letters and digits it can also request MathJax and a trace.

Limits are 32 combined symbols, 64 reachable pairs and 256 transitions. Standard graph limits also apply to both source and output, including 8,192 characters and 128 reachable subsets during NFA analysis.
