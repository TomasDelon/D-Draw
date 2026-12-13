# Review of the geometric language candidate

Two fresh reviewers examined `git diff d56b667...43d3079` covering e72f629, 5829f88 and 43d3079. The review preceded the evidence package. Findings and dispositions follow in their original categories. Implementation fixes landed in 0568864.

## Standards

The reviewer found no direct violation of AGENTS.md. English, local scope and source editing were preserved.

1. **Explicit errors, spec §2.** In space-model and space-svg the renderer accepted `.fill` on a section without using it. Fixed. The fill opacity now changes from 0.14 to 0.28. A regression test checks the result.
2. **Primitive obsession.** Space labels identified dots by radius 3.3, which could also describe a sphere. Fixed by returning the projected point coordinates directly.
3. **Duplicated code.** The spatial renderer repeated its label offset table. Fixed using one table in the serialized scene.
4. **Duplicated code.** Compact and full domain validation differed on the minimum arc radius. Both require 0.001 now. The two validation entry points remain for syntax errors and for validating direct JSON input.
5. **Shotgun surgery.** Catalog membership differed in Studio and packaging, including GIF eligibility. Studio and the packager share a catalog now. The complete GIF option uses the sampler's motion flag.
6. **Primitive obsession.** Spatial motion supplied a dummy track. It now declares motion explicitly.
7. **Shotgun surgery.** The RC2 lock renderer depends on the text of the original single-turn program. Added an assertion and tested all 600 previous files. The dependency remains to preserve byte identity.

Items 2–7 are design judgments. The first is a behavioral requirement.

## Spec

1. **§2, “Compare edit locality, ambiguity and token counts.”** The isolated prototype and measurements were absent from the implementation diff. See the notation decision and results in the report.
2. **§5, “Measure layout and continuity.”** The initial tests covered byte parity and loop closure. Added browser measurement of label and point bounds, overlaps, and animated label movement relative to markers.
3. **§4, “polyhedra, hidden edges.”** Base fills painted a solid stroke under dashed edges. Fixed. The base has no stroke and each edge is drawn once.
4. **§2, “Support intersections.”** Rounded decimal radii could reject internal tangency. Fixed with scale-aware tolerance and checks at both internal and external tangency.
5. **§2, “Require bounded parsing and explicit errors.”** Tiny coordinates could round the extent to zero. Fixed with a minimum extent and a finite-output test.
6. **§5, “framing, label placement and collision avoidance.”** Long spatial labels could run beyond the viewport. The renderer accounts for estimated width, bounds the anchor and limits text to 24 characters. Arbitrary font substitution and overlaps under user rotation remain possible.

The reviewer found no scope creep.

Seven standards findings, with the ignored fill modifier the main behavioral issue. Six spec findings, with nonfinite output the main correctness issue.
