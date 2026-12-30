# Context-free grammars

Start with `graph()`, declare each nonterminal once, then choose one operation.
The first rule defines the start symbol. Each quoted string gives one alternative.

```text
graph()
rule(List,"Item Tail")
rule(Tail,", Item Tail","ε")
rule(Item,"key","id")
predict("key , id")
```

With single-letter names and no spaces, `rule(S,"aSb","ε")` describes a
three-symbol alternative and an empty one. Either `""` or `"ε"` denotes the
empty sequence. Reserve `$` for end of input. A longer nonterminal name or
whitespace in **any** alternative or the input enables space-separated tokens
throughout the grammar. Use `"a S b"` in this mode. Single uppercase ASCII letters
require a rule. Other undeclared tokens are terminals. Use a longer start name
such as `Start` to make `"id"` one terminal when there are no spaces.

| Operation | Computation |
| --- | --- |
| `useful()` | Compute which variables generate terminal words. Follow paths from the start using only generating rules, then retain useful productions. |
| `firstFollow()` | Start FOLLOW of the start symbol with `$`. Compute FIRST and FOLLOW in synchronous rounds until stable. A variable is nullable exactly when ε belongs to FIRST. |
| `directors()` | For each alternative, take FIRST without ε and add FOLLOW of the left side if nullable. Flag lookaheads shared by alternatives of the same rule. |
| `predict("word")` | Expand the stack using one lookahead. Stop on acceptance, mismatch, missing entry or conflict. |
| `cyk("word")` | Fill the triangular chart from shortest spans upward. Preserve all categories and successful binary splits. |
| `leftFactor()` | Recursively extract maximal common prefixes. A prefix that is itself an alternative produces an empty suffix. |
| `removeLeftRecursion()` | Replace **direct** left recursion by a fresh variable for repeated tails. Requires a base alternative and non-nullable recursive tails. Indirect left recursion can remain. |
| `cnf()` | Isolate a referenced start, lift terminals, binarize, eliminate empty and unit rules, and drop useless symbols. Retain the empty word only at the new start when needed. |

For CYK, supply binary pairs of variables or a single terminal. An unreferenced
start may also produce ε. Use a separate `cnf()` drawing to inspect a conversion.
A grammar with no terminal derivations produces an empty list of normalized rules.

## Reading the analysis

The SDK module `sdk.lowerGraph(source).observations.grammar` returns symbol rows and
numbered productions. The `iterations` array starts with the initial sets.
For each subsequent snapshot, `reasons` at the same index gives the triggering
rule ID for every new set member. Empty arrays are empty sets. A FIRST array
containing `ε` includes the empty word.

Prediction snapshots show the stack top first and the unread input before
each action. The final `accepted` value is true or false, or null when a
conflict prevents a deterministic decision. CYK rows start at length one.
Each cell covers the zero-based half-open interval [start, end). A split at
`at` references the left category on [start, at) and the right category on
[at, end). Empty input uses a single cell [0, 0). Transformed productions
carry `origins`, the one-based input rule IDs for a construction witness.
Equivalent derivations can share the same output rule.

Use at most 8192 source characters, 32 input alternatives overall, 8 symbols
per alternative, 20 symbols per word and 16 characters per token. Prediction
allows 128 snapshots and 64 stack symbols. Transformations allow 128 output
productions. A large transformation may exceed the input limits for another
drawing. These operations calculate finite sets, traces and rewrites. A
director conflict alone does not establish ambiguity.

[Editable examples](../../../examples/tl/grammar/) · [Graph syntax](graph.md)

## Token trees and the shift/reduce stack

```text
graph()
rule(E,"E + E","n")
bottomUp("n + n + n",2)
```

Use `parseTokens("word",choice)` for a leftmost derivation. It always reads
space-separated tokens. Use `bottomUp("word",choice)` for a postorder replay of
the chosen tree. It follows the usual spacing convention. Both use a one-based
index that defaults to 1. The bottom-up replay illustrates shift/reduce actions
for one successful tree. It does not construct an LR table or decide whether
the grammar is LR.

Playback advances one action per second. The amber mark tracks the current
action. In the top-down view the leftmost stack symbol is next. In the bottom-up
view the rightmost stack symbol is on top and the green marks identify roots
of the current forest. The final stack contains just the start symbol.
The input and stack columns show the state **before** the indicated action.
All leaves share a baseline. Each empty production has an explicit ε leaf
whose start and end coincide.

Inspect `observations.grammarTree` for `nodes`, zero-based half-open spans,
`steps`, `choice` and `count`. A reachable cycle in the productive parse
forest gives `count: "infinite"`. In this case only choice 1 is supported.
It displays one finite witness. A missing parse, a count beyond safe integer
precision, a tree over 64 nodes or a drawing over 4096 scene units produces
a diagnostic. Use letter and number names or simple operator punctuation
for the MathJax labels.

## Right-linear grammar to automaton

```text
graph()
rule(S,"aS","bT","ε")
rule(T,"bT","a")
regular("abba")
```

Each nonterminal becomes a state. Use zero or more single-character terminals
followed by at most one nonterminal. A unit production adds a silent edge.
An empty alternative marks its source accepting. A terminal-only alternative
ends at a shared accepting state. Longer sequences introduce private path
states. The graph runner evaluates the supplied word as an NFA, subject to
the usual graph limits including 64 states and 128 reachable subsets.
Inspect `observations.regularGrammar.transitions` for each edge's input
production number in `rule`.

## SLR(1) construction

```text
graph()
rule(S,"S+N","N")
rule(N,"n")
slr("n+n")
```

Use `slr("word")` to construct the canonical LR(0) item sets and run an
SLR(1) parser. Each completed item contributes reductions on FOLLOW of its
left side. Only the completed augmented start item accepts at end of input.
The stack alternates states and grammar symbols with its top on the right.
A reduction pops one symbol and one state per right-side symbol, then
pushes the left side and its GOTO state. A reduction by ε pops nothing.
Select a row to highlight it.

The trace stops at a missing ACTION entry or a conflict. An amber row with
two actions separated by a slash shows the competing choices. Conflicts
outside the trace appear below it with just their state and lookahead.
Inspect `observations.slr.states` for the items, transitions and ACTION
entries. The augmented production has ID 0. The `slr1` flag covers the
whole table, while `accepted` describes this run only and is null when
the run hits a conflict. Construction supports up to 128 item sets and
96 trace rows, subject to the 8192-character scene and 4096-unit drawing
limits. See [the conflicting grammar](../../../examples/tl/grammar/slr-conflict.dd).

## Ambiguity

```text
graph()
rule(E,"E + E","E * E","n")
compareTrees("n + n * n",1,2)
```

Indices start at one. Use two distinct parses of the same input. The first
divergent expansion in left-to-right preorder is highlighted in both trees.
Even identical rule numbers can divide the input into different spans.
Inspect `observations.comparison.span` for the half-open token interval.
For a precedence grammar with only one parse, use `parseTokens` instead.
