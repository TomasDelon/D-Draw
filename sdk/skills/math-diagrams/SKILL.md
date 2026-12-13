---
name: math-diagrams
description: Create and test portable interactive or static mathematical SVGs. Use this skill when a user needs a draggable geometry construction, curve study, projection, sphere section, or other mathematical figure. It covers direct SVG authoring, compilation from a mathematical specification, design profiles and integration into applications.
---

# Math Diagrams

Deliver one figure unless the user asks for a collection. Identify the variables, allowed movements, domain boundaries and mathematical facts that must hold. Decide what the reader should be able to see before moving anything.

## Choose the route

The SDK root is two levels above this file in the source tree and in the package. If the skill was copied separately, locate the installed `math-diagrams-single` package or its CLI. From the SDK root, run the following commands with Node 20 or later.

```sh
node generate-cli.cjs capabilities
node generate-cli.cjs context
```

Pass a generation settings file to `context` when available. Run `check-profile` on a bare profile such as `examples/profile-technical.json`. The profile describes the appearance. Keep it separate from the math.

**Compiled.** Use an exact registered recipe or write a data-only specification. For a projection, start with [this specification](references/projection.json). For other families, read [curve studies](references/curve-studies.md) or [constructions and sphere sections](references/constructions.md). Use the actual compiler.

```sh
node generate-cli.cjs generate examples/projection.json figure.svg examples/settings-technical.json
```

Inspect `profileCoverage` and warnings on the API result. The four original recipes preserve their existing composition. Choose `variant: "configured"` for an alternative layout when appropriate. In automatic mode, exit code 3 means that a person or an AI still needs to author the drawing. Correct validation errors in known inputs.

**Direct.** Use [direct authoring](references/direct-authoring.md) when requested or when the compiler cannot represent the intended mathematics. Read the profile first. Write a complete SVG with literal initial artwork, a title, a viewBox and local code. Use the matching profile hash, theme and format for `accept`. The validator uses Node and Python 3 and leaves the SVG unchanged. If the SDK is unavailable, you can still draw directly using supplied settings. Say which checks you could run. Never invent a validation result or profile hash.

**Editing and composition.** To revise a figure, reuse a construction or add an inset, read [revisions and components](references/revisions.md). Keep the editable manifest. Use shared points for linked geometry. Hybrid SVGs combine a compiled base with static insets.

## Drawing and interaction

- Keep equal scales for distances, circles and angles. Check the coordinate transform before adding labels.
- At rest show the mathematical points. Reveal interaction cues near real targets, on keyboard focus or by touch. Keep the rest of the scene readable during a drag.
- Move the geometry directly. Use the wheel or pinch for zoom when useful. Keep navigation and settings outside the illustration.
- Keep fixed labels still and move attached labels with their anchors. Reserve space for the longest readout with fixed decimal precision. Use one caption at a time.
- Update geometry once per frame and commit the final pointer position on release. Respect reduced motion and avoid extra smoothing that makes a point lag behind the pointer.

## Verify the result

Review executable code before running it. Check finite geometry, boundaries and degeneracies. In a projection, test a parallel vector, a perpendicular one and the zero vector. Verify that the projection plus residual recovers the input and that the residual is orthogonal to the line. Check observations with `verifySnapshot` where available.

Open the actual file in a compatible browser. Test dragging, keyboard movement, zoom when supported, a narrow viewport and a script-free export. Confirm that static artwork is visible without JavaScript. Syntax checks alone cannot establish safety, visual quality or mathematical correctness.

For embedding, read [SVG documents](references/integration.md) or [inline integration](references/inline-integration.md). Use an inline module when trusted application scripts are permitted and embedded documents are blocked. Otherwise deliver the permitted static format. Report limitations and any checks you could not perform.

For a series, use `generateBatch` in order with one shared profile. Parallel runs suit independent requests. Retain each source specification or authored drawing so a future edit can start from it.
