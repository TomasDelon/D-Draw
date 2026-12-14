# D Draw · Mathematical authoring

Status: ready-for-agent

## Problem Statement

An author can reproduce a handsome example by looking up its name, yet struggle to describe a different construction or change a single relationship. A reader can sometimes move a point away from its intended trajectory. A file can render successfully and still show a misleading section, a label on the wrong branch or motion unrelated to the requested explanation. The goal is to make a short mathematical description sufficient for an accurate, attractive, editable illustration.

## Solution

Describe objects, relationships and the quantities allowed to change. Choose output and optional settings. D Draw infers the remaining appearance and interaction. A reader manipulates the drawing itself. Another AI can recover and change the mathematical source without reading thousands of SVG coordinates. The same source produces still, interactive and animated versions when the construction supports them.

## User Stories

1. As an author, I want to describe an unseen figure without an example ID so that I can invent new illustrations.
2. As an author, I want to supply a mathematical domain so that the renderer knows where the function exists.
3. As an author, I want consistent profiles so that separate illustrations look like part of the same book.
4. As an author, I want targeted overrides so that editing one curve leaves the rest intact.
5. As a reader, I want to drag a plane directly so that I can explore a section without a panel of sliders.
6. As a reader, I want to orbit above and below an object and zoom so that its structure is clear.
7. As a reader, I want dependent points to follow their construction so that an impossible state cannot be dragged into existence.
8. As a reader, I want linked views to agree at tangencies and empty sections so that topology changes are understandable.
9. As a reader, I want rear geometry to be distinguishable from visible edges so that depth remains legible throughout rotation.
10. As a reader, I want compact typeset labels that move continuously so that I can follow the same mathematical object.
11. As a teacher, I want to request axes, ticks and formulas separately so that the figure contains only meaningful marks.
12. As a teacher, I want motion to demonstrate the named change so that a moving marker cannot be mistaken for a changing surface.
13. As a publisher, I want script-free animation and a useful first frame so that a figure works offline and degrades gracefully.
14. As a publisher, I want GIF exports sampled from the same timeline so that the mathematics survives format changes.
15. As an AI author, I want concise diagnostics and numerical samples so that I can correct my assumptions cheaply.
16. As an AI editor, I want to retrieve only source and relevant settings so that a minor revision costs few tokens.
17. As an illustrator, I want hand edits detected and protected so that regeneration cannot silently erase work.
18. As an existing user, I want my older figures to reopen so that a new language feature does not invalidate my archive.

19. As an author, I want to name a relationship once and reuse it across views so that a single edit updates all consequences.
20. As a reader, I want a selected branch to remain identifiable through a crossing so that I can trace a continuous geometric argument.
21. As an author, I want to describe regions and surfaces implicitly so that I can work without deriving a parameterization.
22. As a teacher, I want tangent planes, gradients and local frames to follow a moving point so that the illustrated differential quantities remain correct.
23. As a student, I want to deform a linear map through a singular state so that I can see what information disappears.
24. As a physicist, I want the motion and phase portrait to share units and an initial condition so that I can detect drift.
25. As a teacher, I want to change a physical law or boundary condition while preserving its drawing so that students can compare cases.
26. As an author, I want a staged proof and a final still from the same objects so that key relationships survive each presentation.
27. As a reader, I want a magnified view of a critical event so that I can follow details without losing context.
28. As an author, I want to reuse a parameterized construction in unrelated figures so that I do not repeat boilerplate.
29. As a keyboard or touch user, I want the same constrained motion and a motion-free alternative so that I can inspect the figure independently.
30. As an AI editor, I want compact failure witnesses so that I can distinguish a bad equation from a misplaced label.
31. As a reviewer, I want the drawing to state where a numerical approximation is unresolved so that I cannot mistake uncertainty for an empty intersection.

## Implementation Decisions

- Keep one public authoring path through the skill and local CLI. Studio is an optional editor. The existing MCP adapter delegates to the same behavior. Keep the current JavaScript code and portable package.
- Keep descriptions separate from presentation. An explicit local choice wins over an applicable design profile, then inferred defaults. A style override cannot relax a mathematical constraint. Report unsupported settings.
- Give the geometry module ownership of domains, independent parameters, derived objects and possible empty states. Readers and timelines change the same independent values. Camera motion changes projection only. Reuse existing analytic solutions before adding numerical methods.
- Give the drawing module ownership of projection, visibility, typographic layout and motion continuity. Keep equal geometric scale by default. Share decisions across formats. Preserve stable object identity across updates.
- Keep validation bounded and deterministic. Never run author input as code. Keep existing readers and verified revision history. Introduce a version change only when evidence shows that interpretation must change.
- Treat named studies as fixtures. Removing example lookup must leave new mathematical descriptions renderable. Introduce shared machinery only after two concrete uses justify it.

## Testing Decisions

Use the existing public drawing and revision interfaces as the primary test surface. Generate, sample, edit and recover the same source. Compare with independently calculated expected values. Check the delivered SVG in a browser to catch clipping, incorrect depth, inaccessible controls and jumps invisible in numerical samples. Use the existing section, motion lock, browser placement, offline package and revision tests as precedents. Review actual artwork alongside measurements. A valid document alone earns no visual credit.

## Out of Scope

Biology, additional business diagrams, statistics dashboards, a mandatory control panel, a new orchestration service, a language rewrite, arbitrary JavaScript evaluation, an unrestricted computer algebra system and public distribution. Retain existing capabilities in the compatibility suite.

## Further Notes

The delivery plan records proposed milestones, open decisions and evidence. A short source on one task cannot establish universal language optimality. Evaluate a bounded task set, count guidance and corrections, and retain counterexamples.
