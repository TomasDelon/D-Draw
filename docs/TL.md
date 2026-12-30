# Languages, automata and compilers

[Interactive gallery](https://tomasdelon.github.io/D-Draw/tl.html) · [Authoring guide](../sdk/skills/math-diagrams/references/graph.md#formal-language-transformations)

Explore 50 topics through 62 editable drawings. Open a linked source and paste the program into Studio from the same checkout. In interactive scenes, drag a handle to move through a construction or change a witness.

**Illustration** means the author supplied the construction or argument. A scene may calculate values as you drag. **Analysis** means a command computes a result from the supplied machine, grammar, word or constraints. Proof bars display the stated inferences without checking their validity.

## Foundations

| ID | Topic | Editable drawings | What to look for |
| --- | --- | --- | --- |
| F01 | Quantifiers and counterexamples | [Witness grid](../sdk/examples/tl/foundations/quantifiers.dd) | Illustration. Choose a column and find a row that defeats a single shared witness. |
| F02 | Prefixes, factors and concatenation | [Binary word](../sdk/examples/tl/foundations/prefix.dd) | Illustration. Move the cut and recover the original word from its two pieces. A general interior factor needs a second cut. |
| F03 | Least fixed point | [Growing relation](../sdk/examples/tl/foundations/fixed-point.dd) | Illustration. Start from the empty set and find the first round with no new pairs. |
| F04 | Inductive construction | [Build a tree](../sdk/examples/tl/foundations/tree-induction.dd) | Illustration. Identify the leaves, the first internal node and the final join. |
| F05 | Structural recursion | [Height and size](../sdk/examples/tl/foundations/tree-induction.dd) | Illustration. Compare taking the maximum child height with adding both child sizes. |
| F06 | Tree induction | [Subtrees](../sdk/examples/tl/foundations/tree-induction.dd), [Induction rule](../sdk/examples/tl/proofs/induction.dd) | Illustration. State a hypothesis for each child. The separate arithmetic proof shows how a hypothesis is discharged. |
| F07 | Relation closure | [Reachable pairs](../sdk/examples/tl/foundations/fixed-point.dd) | Illustration. Compare R with R⁺. To obtain R* by hand, add any missing diagonal pairs. |

## Regular languages and finite systems

| ID | Topic | Editable drawings | What to look for |
| --- | --- | --- | --- |
| R01 | Expression membership | [Pulse and echoes](../sdk/examples/tl/words/choice.dd) | Analysis. Trace qee through a choice followed by repetition. The vertical bar denotes union. |
| R02 | Test a proposed expression | [Missing empty word](../sdk/examples/tl/words/proposal.dd) | Analysis. Compare zero or more echoes with one or more using exclusive OR. Check the initial pair before reading a symbol. |
| R03 | Machine, word and table | [Parity table](../sdk/examples/tl/words/table.dd) | Analysis. Follow abba in the table and count how often b changes the state. |
| R04 | Recognize a word property | [Two starts](../sdk/examples/tl/words/multiple-starts.dd) | Analysis. Identify which start accepts a word made entirely of b symbols. |
| R05 | Path invariant | [Split a run](../sdk/examples/tl/foundations/prefix.dd), [Parity machine](../sdk/examples/tl/words/table.dd) | Illustration and analysis. Compare the parity of consumed 1s in the split run with the parity of b symbols in the table. Map 1 to b and 0 to a. |
| R06 | Regular constructions | [Union](../sdk/examples/tl/finite/union.dd), [Concatenation](../sdk/examples/tl/finite/concat.dd), [Star](../sdk/examples/tl/finite/period.dd) | Analysis. Locate the choice of branch, the transfer between machines and the return for another repetition. |
| R07 | Product automaton | [Joint acceptance](../sdk/examples/tl/finite/product.dd) | Analysis. Determine when both components accept the same prefix. |
| R08 | Reachable and productive states | [Useful route](../sdk/examples/tl/finite/trim.dd) | Analysis. Explain why X and Y disappear for different reasons. |
| R09 | Remove silent transitions | [Silent path](../sdk/examples/tl/finite/closure.dd) | Analysis. Check which states can consume b after an ε move. |
| R10 | Determinization and completion | [State sets](../sdk/examples/tl/finite/subsets.dd), [Missing transitions](../sdk/examples/tl/finite/complete.dd) | Analysis. Track the active set after r and see where a missing transition on 0 leads in the second machine. |
| R11 | Minimization | [Four phases](../sdk/examples/tl/finite/quotient.dd) | Analysis. Find the two pairs of states with identical future acceptance. |
| R12 | Arden’s lemma | [Repeat r](../sdk/examples/tl/finite/arden.dd), [Silent loop](../sdk/examples/tl/finite/least.dd) | Analysis. Check whether the loop admits ε before claiming the least solution is the only solution. |
| R13 | State elimination | [Parallel routes](../sdk/examples/tl/finite/bypass.dd), [Full elimination](../sdk/examples/tl/finite/expression.dd) | Analysis. Combine the direct route with the route through a loop, then eliminate all states in a second example. |
| R14 | Equivalence and complement | [Disagreement](../sdk/examples/tl/words/proposal.dd), [Blue bead](../sdk/examples/tl/finite/complement.dd) | Analysis. A reachable accepting XOR pair witnesses disagreement. Complete the machine over the declared alphabet before flipping acceptance. |
| R15 | Closure properties | [Class table](../sdk/examples/tl/foundations/closure.dd), [Reversal](../sdk/examples/tl/finite/reverse.dd) | Illustration and analysis. Read the hypotheses for each guarantee and test reversal on one machine. |
| R16 | Regular pumping lemma | [Repeat a block](../sdk/examples/tl/foundations/regular-pumping.dd) | Illustration. Vary the cut and exponent for one word. A finite sample cannot establish the universal claim. |
| R17 | Finite systems | [Two slots](../sdk/examples/tl/words/producer.dd), [Joint launch](../sdk/examples/tl/words/synchronize.dd) | Analysis. Trace a supplied buffer model and compare independent actions with a shared event. |
| R18 | Exponential state growth | [Separating suffix](../sdk/examples/tl/foundations/suffix-witness.dd) | Illustration. Choose a differing bit and append zeros to expose it. The drawing fixes n at four. |
| R19 | Lexing and KMP | [Keyword or name](../sdk/examples/tl/words/tokens.dd), [Overlapping matches](../sdk/examples/tl/words/borders.dd) | Analysis. Compare the tie on if with the longer match ifx. Follow the retained prefix after matching aba. |

## Grammars and derivations

| ID | Topic | Editable drawings | What to look for |
| --- | --- | --- | --- |
| G01 | Chomsky hierarchy | [Nested families](../sdk/examples/tl/foundations/hierarchy.dd) | Illustration. Match production restrictions to the corresponding language classes. |
| G02 | Design a grammar | [Matched blocks](../sdk/examples/tl/foundations/balanced.dd), [Nested commands](../sdk/examples/tl/grammar/parse-tokens.dd) | Illustration and analysis. Compare recursive wrapping with a token grammar that can terminate in ε. |
| G03 | Regular grammars and automata | [Grammar to machine](../sdk/examples/tl/grammar/regular.dd), [Machine to grammar](../sdk/examples/tl/grammar/from-machine.dd) | Analysis. Follow the role of a final state in the reverse conversion. |
| G04 | Leftmost derivation and tree | [Nested loops](../sdk/examples/tl/grammar/parse-tokens.dd) | Analysis. Locate the empty production between the innermost do and end. |
| G05 | Soundness and completeness | [Two inclusions](../sdk/examples/tl/foundations/balanced.dd), [Two proof directions](../sdk/examples/tl/proofs/probability.dd) | Illustration. Prove each inclusion separately. The probability example shows the same two-direction proof layout. |
| G06 | Grammar cleanup | [Useful variables](../sdk/examples/tl/grammar/useful.dd) | Analysis. Remove non-generating variables first and reconsider reachability from S. |
| G07 | Context-free closure and pumping | [Class guarantees](../sdk/examples/tl/foundations/closure.dd), [Paired blocks](../sdk/examples/tl/foundations/paired-pumping.dd) | Illustration. Pump both marked zones together while keeping the middle fixed. Only one decomposition is shown. |
| G08 | Ambiguity | [Two trees](../sdk/examples/tl/grammar/ambiguity.dd) | Analysis. Find the first branching difference above the same terminal sequence. |
| G09 | Precedence and associativity | [Operator levels](../sdk/examples/tl/grammar/precedence.dd), [First parse](../sdk/examples/tl/grammar/association.dd), [Second parse](../sdk/examples/tl/grammar/bottom-up.dd) | Analysis. Compare a grammar with separate precedence levels to two groupings of repeated addition. |
| G10 | Chomsky normal form | [Binary productions](../sdk/examples/tl/grammar/cnf.dd) | Analysis. Track auxiliary variables and check how the grammar preserves the empty word. |

## Parsing and program analysis

| ID | Topic | Editable drawings | What to look for |
| --- | --- | --- | --- |
| A01 | CYK parsing | [Sentence chart](../sdk/examples/tl/grammar/cyk.dd) | Analysis. Find a split that combines a noun and a phrase into the start variable. |
| A02 | LL and LR traces | [Predictive parsing](../sdk/examples/tl/grammar/predict.dd), [SLR parsing](../sdk/examples/tl/grammar/slr.dd), [Conflict](../sdk/examples/tl/grammar/slr-conflict.dd) | Analysis. Compare expansion with shift and reduction. The last example exposes competing actions. |
| A03 | Nullable, FIRST and FOLLOW | [List grammar](../sdk/examples/tl/grammar/first-follow.dd) | Analysis. Determine what may follow Item when Tail disappears. |
| A04 | Director sets and LL(1) conflicts | [Competing choices](../sdk/examples/tl/grammar/directors.dd) | Analysis. Explain why lookahead b can select two productions for A. |
| A05 | Factoring and left recursion | [Shared command prefix](../sdk/examples/tl/grammar/left-factor.dd), [Recursive expression](../sdk/examples/tl/grammar/remove-left-recursion.dd) | Analysis. Extract a common prefix and eliminate direct left recursion in separate grammars. |
| A06 | Recursive descent | [Call stack](../sdk/examples/tl/semantics/descent.dd) | Illustration. Follow the supplied sequence of calls and returns for a single input. |
| A07 | Attribute dependencies | [Feedback edge](../sdk/examples/tl/semantics/dependency-cycle.dd), [Tree values](../sdk/examples/tl/semantics/attributes.dd) | Illustration. Toggle the extra dependency and identify the cycle that prevents evaluation in dependency order. |
| A08 | Attributes after rewriting | [Two ways to sum](../sdk/examples/tl/semantics/attributes.dd) | Illustration. Follow a synthesized sum as it becomes an inherited accumulator. The semantic actions are supplied. |
| A09 | Static analysis | [Backward liveness](../sdk/examples/tl/semantics/live-variables.dd) | Illustration. Step through the fixed control-flow example and inspect the union at the branch. |

## Types, proofs and compilation

| ID | Topic | Editable drawings | What to look for |
| --- | --- | --- | --- |
| S01 | Typing derivations | [Application and pairing](../sdk/examples/tl/proofs/typing.dd) | Illustration. Trace the assumption for x into both uses. |
| S02 | Hindley–Milner constraints | [Substitution](../sdk/examples/tl/types/application.dd), [Occurs check](../sdk/examples/tl/types/self-application.dd) | Analysis. Unify supplied constraints and inspect the cyclic case. These examples omit constraint generation and let-generalization. |
| S03 | Hoare logic | [Sequence rule](../sdk/examples/tl/proofs/hoare.dd) | Illustration. Find the side condition and the assertion shared by the assignments. |
| S04 | Operational semantics | [Store update](../sdk/examples/tl/proofs/operational.dd) | Illustration. Read the big-step derivation from variable lookup to assignment. |
| S05 | Compiler stages | [Target architectures](../sdk/examples/tl/semantics/compiler.dd) | Illustration. Follow the intermediate forms and identify where the diagram branches to three targets. |

## Reproduce the checks

From the repository root with the SDK development tools installed, run

```sh
npm --prefix sdk run test:tl
node gallery/author-index.cjs --check
node gallery/full.cjs
node checks/atlas-integrity.cjs
node checks/latest.cjs
STUDIO_BROWSER=firefox node checks/tl-gallery.cjs
STUDIO_BROWSER=webkit node checks/tl-gallery.cjs
```

The TL check reads this index and the live inventory. It recompiles each
program using the browser worker embedded in the offline TL page. It also
samples the original and expanded versions of every transformed program in
both themes at the same clock position. In this edition 43 of the 62 sources
use a transformation. The remaining 19 use existing graph or scene operations
directly. A successful comparison establishes agreement between the two
rendering paths. Mathematical claims need separate tests or argument.

For a transfer test, replace the input to the conflict example with just
`x`. The specific run accepts. The grammar still has a conflict on another
input, shown separately below the trace. In the unification example, replace
`bool` with `a -> c` in the second constraint. The result should now report
an occurs check because the right side contains the variable being solved.
