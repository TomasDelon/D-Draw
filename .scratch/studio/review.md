# Independent review

Matt Pocock's code-review skill ran two separate reviews of `git diff 1bc160d...45b70d6`. These findings describe the reviewed commit. Dispositions below record the subsequent changes.

## Standards

**Hard violation**

- All 13 tickets leave the evidence item unchecked. At 45b70d6 the tracker contains only the spec and tickets, with no results or links to evidence for the implemented slices. The milestone plan requires keeping evidence in the tracker. AGENTS.md calls for recording assumptions, evidence and remaining risks. Add a shared evidence record and link completed checks and limitations from the relevant tickets.

**Judgment calls**

- Possible duplicated code in the Studio runtime and revision module. Studio reconstructs the revision fields and metadata independently. Only the SDK checks metadata and document size before export. Extract the shared revision fields, limits and envelope construction, leaving hashing to each environment.
- Possible repeated switches in the drawing parser and trajectory solver. Motion names recur in the grammar, parameter switch and domain checks. An omitted case in the parameter switch would silently leave a point stationary. Group each operation’s arity, domain checks and sampling behavior together.

**Disposition.** The tickets link to the [milestone report](report.md) and measured evidence. Commit e875c71 shares the [portable envelope](../../sdk/drawing-document.cjs) and centralizes operation names, domains and arities. The solver rejects unknown motions. It retains distinct branches for analytic bounds and parameter sampling because they have different inputs and purposes.

## Spec

**Partial**

- “Receive actionable line errors.” The parser wraps parsing errors only. A second-line move outside the domain or a circle with a negative radius omits the line number. Preserve source locations through trajectory and SDK validation.

**Incorrect behavior**

- “Recover a portable source and check version and byte integrity before editing.” Studio recompiles with its defaults. The default CLI share lacks an explicit theme. Shared edited revisions fail comparison because the parent ID is discarded. Preserve recorded options and lineage during verification.
- “Drag a source and see all dependent quantities move with it.” A hidden free point with a visible shifted copy compiles as interactive even though the only visible point is immovable. Require an accessible handle and account for draggable inverse points.

**Scope.** No clear scope creep found.

**Disposition.** Commit e875c71 retains command locations for tracks and construction nodes, checks visible interactive handles, and verifies implicit themes, parent IDs and compressed CLI scripts. [Semantic tests](../../sdk/test-drawing.cjs) and [browser checks](../../sdk/test-studio.cjs) cover the reported reproductions. Whole-drawing constraints can still produce document-level messages. Studio directs custom profiles to the SDK.

Standards had three findings, with missing tracker evidence the hard violation. Spec had three findings, with loss of valid CLI imports the largest interoperability risk.
