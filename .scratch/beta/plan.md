# D Draw beta delivery plan

The [AI Authoring and Geometric Language 2.0](../v2/spec.md) implementation and verification are complete. [RC1 evidence and limits](../v2/report.md) await one local beta decision. RC2 of the previous milestone is preserved. No publication is authorized.

The [proposed next work cycle](../next/plan.md) combines the baseline decision and the full local work plan in one approval. Its internal checkpoints require progress updates only.

## 1. Authoring direction

A creator describes geometry once. A reader can inspect it as static SVG, manipulate it as interactive SVG or play it as offline, script-free animated SVG. An AI can retrieve the source and make a targeted edit without consuming the rendered document.

[Evidence](../sphere/map.md) covers continuous orbit, the sphere and cylinder comparison, standalone animation, recovery failures and existing revision support. The finite benchmark justifies trying a shorthand. It does not settle a general language.

**Approved** — Tomás authorized milestone 2 as a unit.

- Keep current JSON and public APIs. Add a small, optional geometric notation that compiles to validated data. Start with horizontal sections and a dependent radius. Test generality on existing vector and curve cases before expanding the grammar. Never evaluate author text as code.
- Use the existing revision manifest as the editable project record. Let AI clients request just the authoring input. Offer source embedded in SVG for explicit single-file sharing. Warn that sharing includes the description. Never silently overwrite direct SVG edits.
- Keep the existing CLI and skill as the primary route. Preserve the existing optional MCP adapter. Avoid a new service, runtime dependency or language migration without measured need.
- Judge the beta through the public CLI and exported documents, including a clean offline consumer. Keep internal implementation choices reversible.

## 2. Working beta

After approval, use to-spec and to-tickets to publish the detailed spec and local vertical slices. The ordering below is the proposed breakdown. The agent owns routine adjustments. Use implement and tdd for each slice, review the result and continue immediately with unblocked work. Keep evidence in the tracker.

| Work | Requires | Demonstrable result |
| --- | --- | --- |
| A. Preserve the baseline | Direction | Inventory root and SDK capabilities, examples and known failures. Reproduce the orthogonal-projection mismatch against the original before changing references. |
| B. Author a section | A | Create static sphere sections from compact input and existing JSON. Validate decimals, boundaries and invalid inputs. Add a radius with one edit. Keep default presentation clean. |
| C. Explore the section | B | Open interactive SVG offline. Drag the plane, zoom and orbit past both poles without altering geometry. Check edge-on views and smooth labels. |
| D. Play the section | B | Open animated SVG as a document and image with no scripts or network. Check initial state, loop, near-pole accuracy, fallback and file size. Keep the direct SVG validator intact. |
| E. Reuse geometry | B | Demonstrate a cylinder and edit existing projection and parabola drawings. Report which operations generalize and which need existing JSON. |
| F. Resume authorship | C, D | Recover from a revision or a portable SVG. Regenerate all three modes. Detect missing source, malformed metadata, version mismatch and manual changes. Preserve originals. |
| G. Use it as an AI | E, F | Exercise the local skill and CLI from a clean directory without chat history. Compare input, edit, guidance and tool response tokens. Record errors, bytes and cold and warm timings. Verify the optional adapter remains compatible. |

**Approval requested at completion** — Review one runnable gallery and the evidence together. Decide whether the language and interaction are useful enough to stabilize. No individual example needs sign-off. If a design fails, iterate before presenting it.

## 3. Release candidate

After the working beta is accepted, run the full compatibility suite against the recorded baseline. Include construction graphs, diagrams, automata, legacy timelines, GIF, profiles, revisions, static and interactive SDK exports and offline packaging. Check independent clean installs, document platform coverage and remaining differences, and investigate regressions. Recheck tokens, file size, geometry, animation and direct edits against the accepted examples. Review public docs and English skill instructions. Prepare a versioned local package, migration notes, reproducible commands, known limitations and rollback instructions.

**Approval requested at completion** — Accept or revise the local candidate based on evidence. External publication, remote renaming, cloud changes and paid operations remain separate explicit authorizations.

## Operating rules

Continue within the approved milestone through routine failures and internal decisions. Preserve prior outputs. Keep prototypes isolated. Record unresolved product tradeoffs for the next milestone. Escalate immediately only if the existing authorization or direction cannot support a safe next step. A milestone report includes a working artifact, reproducible evidence, limitations and one recommendation.
