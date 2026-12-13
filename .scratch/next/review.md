# Scientific authoring review

The two independent reviews covered the candidate through 02d0981 against 56bc477. Corrections landed after the independent author package was frozen. This record includes the disposition of each finding. See the [qualification report](report.md) for additional findings from the author and media experiments.

## Standards

- The portable graph renderer could place adjacent nodes too close for any visible edge in a dense layer. The viewBox now grows to accommodate the actual layer. A ten-node regression checks clearance.
- Graph and data limits disagreed with the public 8,192-character source limit. Both now enforce that limit and the references document it.
- Graph appearance overrides were ignored. The portable drawing path now passes the profile through to graph and data rendering. Tests cover a monospace font and stroke scaling.
- Ticket 04 used a prototype heading outside the local comments convention. The prototype decision now lives under Comments. Completed tickets follow the repository's existing terminal state.

The reviewers also raised four maintenance concerns. XML escaping and layer calculations overlap across renderers. Root layout depends on the larger rendering pipeline, so sharing it directly would compromise portability. CLI and rendering code both select drawing families. Spatial projection combines geometric decisions with styling. These remain candidates for small refactors when another caller needs them. The ambiguous motion flag was renamed to spatialMotion.

## Spec

The reviewer questioned whether a disappearing intersection could be dereferenced by downstream constructions. The public parser and construction validator reject downstream point definitions, traces and numerical readouts on conditional intersections. Shapes may use these points and disappear when they are absent. Tests in sdk/test-dynamic.cjs cover the three invalid uses and disappearance through tangency. The proposed null dereference could not be reproduced through that interface. A general algebra for optional points remains outside this cycle.

Standards had four concrete findings addressed and four judgment calls. Spec had one investigated concern and zero confirmed defects in that review.
