# Expanded D Draw beta

Status: implementation complete, awaiting milestone review. See the [verification report](report.md).

Review base 1bc160d. Tomás requested a much larger delivery before the next checkpoint. Complete the whole scope independently. Measure it by independently useful drawings, operations, edits and outputs, not elapsed time alone. Keep the prior beta usable. No external publication.

## Problem Statement

The first beta describes two solids. An AI still needs verbose data for new constructions. The author wants to express mathematical relationships briefly, reuse them across domains, control motion, and let another AI resume from delivered files.

## Solution

Add an optional, bounded text notation for scientific studies that compiles into the established SDK. Use the existing geometry graph, style defaults, validation, portable document renderer and revision model. Make source discoverable and locally editable. Deliver a standalone collection with at least twenty distinct working studies across geometry, calculus, transformations, vectors, physical models and spatial sections.

## User Stories

1. As an author I can name points and reference earlier definitions to construct a new figure.
2. As a teacher I can constrain motion to a box, ring or circle and mark a right angle, midpoint or projected length.
3. As a student I can drag a source and see all dependent quantities move with it.
4. As a mathematician I can build an affine image, reflected point, centroid or inversion and check it numerically.
5. As an analyst I can express a tangent, normal, secant or vector projection without writing a full schema.
6. As an editor I can add marks or adjust semantic colors with a small source change and preserve the original.
7. As an illustrator I can distinguish annotations from mathematical objects and opt into labels and readouts.
8. As an animator I can set a duration, move a point along a path and loop the figure offline.
9. As a reader I can open a script-free animation as an image and a draggable figure as a document.
10. As a publisher I can render a real GIF using the existing local media tools.
11. As a collaborator I can recover a portable source and check version and byte integrity before editing.
12. As an AI client I can inspect the vocabulary, request only source, receive actionable line errors, check a frame and update a revision.
13. As a user I can browse examples, copy the actual source, change the output mode and save a usable standalone artifact.
14. As a maintainer I can verify previous workflows, measure performance, reproduce the package and identify outstanding differences.

## Implementation Decisions

Use explicit, acyclic, data-only commands and named points. Retain the old JSON and CLI. Keep camera controls and old cuts. Prefer existing graph operators over new math. Animate captured geometry rather than raster warping. Reject unsupported motion explicitly. Retain local FFmpeg as optional media tooling. Keep generated programs compiler-owned. Keep drafts and all review evidence local.

## Testing Decisions

Use the approved public CLI, SDK revision outputs, independent consumers and offline SVG documents. Exercise valid and invalid geometry, typed references, defaults, motion closure and intermediate mathematics, camera and gestures, compact handoff, invalid metadata, reproducibility, script isolation, GIF decoding and package contents. Measure source size versus expanded data on real studies. Re-run compatibility tests against the documented baseline.

## Out of Scope

Unrestricted code evaluation, a general CAS, arbitrary manual SVG merge, cloud deployment, an orchestration service and release publication.
