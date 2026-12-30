# From a finite automaton to a right-linear grammar

Append `toGrammar()` to a graph with `nfa("word")`. This example accepts any number of a’s followed by one b.

```text
graph()
layer(A); layer(B); layer(C)
initial(A); final(C)
A->A("a"); A->B("ε"); B->C("b")
nfa("aab")
toGrammar()
```

In Node, `sdk.lowerGraph(input).observations.machineGrammar.source` gives the editable grammar. Change the quoted alternatives or the test word and run it again with `regular`. Separate each symbol with spaces because the variable names contain multiple characters.

```text
graph()
rule(Q0,"a Q0","Q1")
rule(Q1,"b Q2")
rule(Q2,"ε")
regular("a a b")
```

Each variable generates all words accepted from its state. A labeled edge emits its symbol and continues at the target variable. A silent edge continues without emitting anything. A final state also has an empty alternative. A nonfinal state with no outgoing edges has only a unit self-cycle, so no derivation from it can finish. The first rule names the start variable. For multiple initial states a fresh `Start` rule chooses among them.

Inspect `observations.machineGrammar` on the transform result for the state-to-variable map in `states`, the start variable, the original word and its acceptance. Each production’s `origin` identifies the contributing edge IDs or the initial, final or dead state. Parallel edges that produce the same alternative share a production.

Use up to 32 generated alternatives in total and 20 input symbols. The finite graph limits also apply. Use one printable character per transition. ASCII uppercase letters, whitespace and `$` are reserved by the grammar syntax. Use `ε` for silent edges and `nfa("")` for the empty word. An explicit alphabet’s unused symbols are omitted from the grammar.
