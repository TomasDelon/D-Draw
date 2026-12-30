# Matching and scanning

## Overlapping matches

```text
graph()
kmp("aba","aababa")
```

State qᵢ records the length of the longest pattern prefix that is a suffix of the text read so far. The dashed edges consume the letter printed on them. They apply the failure function until the letter fits or the prefix is empty. A failure is conditional on the next symbol. It cannot be taken as an independent ε step.

In `sdk.sampleDrawing(source, 0).observations`, `failure[i]` is the longest proper border length of the first i pattern symbols. The transition table follows `alphabet` order. Each step records the symbol, source, fallback sequence and destination. The example visits the accepting state at two overlapping matches. The array `matches` gives their zero-based starts, 1 and 3. The final `accepted` flag means the input **ends** with the pattern. Use `matches.length` for occurrence anywhere in the input.

Use up to 14 pattern characters and 64 text characters drawn from at most eight distinct ASCII letters or digits. The pattern must be nonempty. Small alphabets keep the complete transition graph legible.

## Longest token with priority

```text
graph()
token(If,"if")
token(Name,"(i|f|x)+")
token(Count,"(1|2)+")
lexer("if12ifx")
```

At each cursor the lexer takes the longest nonempty prefix recognized by any token. Earlier declarations win ties. Here `if` is a keyword, `12` is a count and `ifx` is one name. Each emitted token records its name, lexeme, half-open span and the longest matching end for every viable rule. The static graph shows one transition per lexeme. If no rule matches, the scanner retains preceding tokens and reports the first unmatched offset in `errorOffset`.

Use 1 through 16 distinct named rules. Token patterns use the SDK regular expression syntax, with `|` for union and `+` for one or more repetitions. A token that accepts ε is rejected. Input allows 64 ASCII letters or digits. Draw up to 32 tokens, each at most 48 characters.

See [five word examples](../../../examples/tl/words/) for a two-slot buffer, regular choice, a symmetric difference witness, overlapping matches and token priority. Use `sdk.lowerGraph(source).source` to edit the computed DFA or token diagram.
