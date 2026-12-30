# Inference bars

Use `bars()` for a static derivation. Start with `graph()`, give each judgment an identifier and list the premises of each inference in reading order. Render with `node generate-cli.cjs draw proof.dd proof.svg static` from the SDK directory.

```text
graph()
mathjax()
premise(P,"p")
premise(H,"p \implies q")
infer(Q,"q","MP",H,P)
infer(R,"p \land q","\land I",P,Q)
bars()
```

- `premise(P,"p")` introduces a leaf. Reusing an identifier as input repeats its entire derivation each time.
- `infer(Q,"q","MP",H,P)` places a named rule between the premises and the conclusion. Omit the rule name with `infer(Q,"q",H,P)`. Plain English rule names appear upright. Use TeX for symbols or a side condition such as `"x \notin FV(\Gamma)"`.
- Conclusions never cited as inputs appear side by side in declaration order. Use `bars("\Longleftrightarrow")` to place a relation between them. The roots share a baseline.
- Proof bars always use offline MathJax. In a .dd file, write one backslash per command. Older doubled backslashes also work. Use base and AMS math, up to 256 characters per typeset label. Embedded double quotes are unsupported.
- Use up to 64 distinct statements, 256 references and 128 expanded occurrences. Separate large proofs if either dimension exceeds 4096 scene units. Keep the entire input within 8192 characters.

The compiler checks references and cycles. The author supplies the mathematical reasoning. `observations.proof` records the asserted judgments, root identifiers and each occurrence's baseline and optional bar coordinates `[left, y, right]`. For a dependency graph with playback, see [Graphs and automata](graph.md).

Try the editable examples in [examples/tl/proofs](../../../examples/tl/proofs/). The typing example reuses a variable judgment. The operational example evaluates an assignment. The Hoare example composes two triples. Induction discharges a marked hypothesis, and probability compares the two directions of an equivalence.
