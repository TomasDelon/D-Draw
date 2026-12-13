# Math Diagrams roadmap

**Starting point** · [v0.4.0](https://github.com/TomasDelon/math-diagrams/tree/v0.4.0)

**Historical plan** · The notes below track the original research milestones. See the [current SDK](sdk/README.md) and [release checks](sdk/VALIDATION-1.2.md) for the portable distribution.

**Related** · [Subject backlog](docs/COVERAGE.md) · [Authoring today](QUICKSTART.md) · [First implementation tasks](docs/FIRST-SPRINT.md)

## Product test

An author asks for a tangent to a parabola. A learner drags the point, sees the equation change, resets the figure, then saves a still and a looping GIF. A teacher places the same figure in a course. A flashcard shows the curve on the front and reveals the tangent on the back. Each output uses one mathematical construction. Opening a previously saved card reproduces the chosen point.

A second test replaces the parabola with a plane cutting a sphere. A third follows a word through an automaton. Together these cover continuous motion, a camera, linked views and discrete events.

## What is already there

The 0.4.0 catalog has 93 entries. The package also supplies nine runnable examples. Its regression suite has 108 tests, including 68 reference SVG hashes. The browser gallery has parameter controls and one dedicated playback path. The portable module exports a local GIF and MP4 function. These counts describe different things and should never be added together.

| Existing surface | Keep | Next change |
| --- | --- | --- |
| [Planar drawing](components/planar.mjs) and [placement](components/placement.mjs) | Mathematical coordinates, plot helpers, measured labels | Invert projections, expose anchors, stabilize moving labels |
| [3D geometry](engine/src/geometry3d.js) and [surfaces](components/surface-plot.mjs) | Camera, depth-sorted geometry, parameter traces, mesh levels | Keep geometry available to a mounted viewer and export its camera |
| [Graph](components/network.mjs) | Directed edges, loops, state handles | Highlight a state or edge by stable ID without changing layout |
| [Catalog](catalog.mjs) and [reference](component-reference.mjs) | Parameter ranges, ordinary JS functions and concise signatures | Discover by intent, domain and capability |
| [Gallery](gallery/app.mjs) | Existing style, status, light and dark themes | Replace shared dialog state with an instance per embedded figure |
| [Motion](media.mjs) | Async frame callback and local FFmpeg | Share a clock with playback, add controls and test decoded exports |
| [Local tools](server.mjs) | Search, inspection and registered SVG or PNG rendering | Extend with animation and portable figure assets after the library API settles |

## Smallest reusable architecture

Keep one repository and one public module with optional browser and Node entry points. The scene stays independent of the DOM, Electron, the chat host and FFmpeg. Add plain functions to the existing JS API. A new subject should usually add a recipe, occasionally add a component and rarely change the engine.

| Responsibility | Owns | Excludes |
| --- | --- | --- |
| Recipe | Mathematical inputs, derived values, a scene and optional handles or motion | Browser events, file paths |
| Player | One figure’s interaction state, view, animation time, focus and disposal | Lesson storage and answer grading |
| Export | An immutable snapshot, target size, theme, encoder and diagnostics | Editing the learner’s state |
| Host | Saved instances, permissions, asset paths, accessibility and packaging | Reimplementing projection, plotting or animation |

The following is the proposed consumer API. Names can change after the first three examples.

```js
const view = mount(element, 'tangent', { a: 1 })
view.set({ a: 0.5 })
const saved = view.snapshot()
const still = render(saved, { format: 'svg' })
view.destroy()
```

The static API remains usable independently.

```js
import { Tangent, svg } from './Math-Diagrams.mjs'
const still = svg(Tangent({ a: 0.5, labels: 'auto' }), { theme: 'light' })
```

**Persistence.** Store a registered recipe ID, its version, validated inputs, optional camera and time, and a static asset reference with alternative text. Store a random seed only when needed. Derived coordinates, SVG element IDs and UI history stay out of the record. A snapshot is plain data. A new construction is authored in trusted JavaScript. There is no expression parser or additional diagram syntax.

**One update path.** Dragging, keyboard changes, host updates and time samples feed the same validator. Compute dependent values once. The player can skip intermediate paints. Export evaluates every requested sample exactly. Keep formulas and geometry tied to the same derived values. A missing recipe version falls back to the saved image and reports a recoverable warning. Never silently reinterpret an old card with changed defaults.

**Visual standard.** Preserve the 520 × 300 illustration stage and the compact 320-unit card treatment, MathJax labels, original palettes, subtle grids, thin lines and rounded joins. Geometry that encodes angles or distances uses equal scales. Put controls outside the artwork. Inspect both themes at actual card width. Keep the label’s side stable while moving unless it becomes unreadable. A highlighted object also needs a shape, line or label cue.

## Milestone 0.5 · Drag and reuse in 2D

1. Mount two independent figures on one page. Add update, snapshot, restore, reset and disposal. Keep the first implementation close to the existing gallery. A static import must work without a browser.
2. Add inverse projection and opt-in handles. Map pointer coordinates through the actual SVG transformation, including letterboxing, panel offsets, crops and zoom. Freeze auto-fit during a drag. Keep handle hit areas larger than the visible marks.
3. Start with the parabola, then a triangle apex and a projected vector. Cover motion along a curve, free movement inside a valid region and projection onto a line. Keep state valid at boundaries and near zero-length vectors.
4. Add pointer capture, cancel, keyboard nudging, coarse and fine steps, one undo entry per drag, redo, reset and focus cues. Reserve pan for the background. Provide buttons for zoom and fit, plus a two-finger gesture. Leave ordinary page scrolling available until the user engages the viewer.
5. Integrate a single local card preview. Its image remains usable when scripting is disabled. Verify that dragging never flips the card.

**Acceptance.** With the point at a = −1, the tangent slope is −2. At zero the tangent is horizontal. A pointer cancel restores the previous state. Saving, closing and restoring yields the same SVG. A second figure on the page remains unchanged. See [the first sprint](docs/FIRST-SPRINT.md).

## Milestone 0.6 · Rotate, zoom and inspect in 3D

1. Use the current camera and packed mesh. Evaluate the existing offline viewer’s orbit and pinch behavior against this model. Take the smallest compatible interaction code after review. A CPU SVG projection is the reference. Use a lighter mesh during gestures only if measured frame times warrant it.
2. Support orbit about a fixed target, pan, zoom anchored at the pointer, pinch, keyboard steps, reset and front, side and top views. Decide ownership on pointer-down so a handle cannot simultaneously turn the camera.
3. Keep a stable world-space envelope throughout motion. Reproject traces, axes, points, labels, dashed hidden portions and linked panels from the same camera. Handle the exact pole, an axis aligned with the view and an off-screen origin gracefully. Provide a corner triad where appropriate.
4. Use a plane-height handle before attempting general 3D dragging. Map the pointer ray to an explicit plane, axis or surface. For ambiguous or parallel rays keep the last valid value and offer the numeric control.
5. Freeze the selected camera into SVG, PNG and motion export. If optional acceleration is unavailable, use the same scene in SVG with a reduced preview resolution.

**Acceptance.** In a unit sphere at h = 0.8, the disk has radius 0.6 and area 0.36π before and after rotation. Orbit cannot change these numbers. The orange cylinder trace must satisfy both equations at every sample. Include a saddle to test visibility and a narrow stacked layout to test linked views. Compare projected landmarks between preview and export.

## Milestone 0.7 · Animation and dependable GIFs

The current encoder accepts scene or SVG frames, normalizes time with i/n, renders an SVG sequence and produces an infinitely repeating GIF or an MP4. Its current limits are 2–600 frames, at most 60 seconds and up to 60 frames per second. The first priority is predictable output at ordinary card and chat sizes.

| Task | Implementation | Proof |
| --- | --- | --- |
| Shared timeline | A pure time-to-state function shared by play, pause, step, seek and export. Support linear motion, easing, keyframes, holds and forward/reverse playback | Seeking directly to a frame gives the same geometry as playing to it |
| Endpoints and events | Use i/n for periodic motion, i/(n−1) for one-shot sequences. Deduplicate ping-pong endpoints. Hold an event for a duration defined in seconds | A finite automaton consumes one character per event. A finite animation includes its final state |
| Supported changes | Animate parameters, a camera path, a trace, opacity, annotation visibility, linked graphs and successive algorithm states | The tangent, sphere and breadth-first search use one timeline abstraction |
| Visual stability | Calculate the frame envelope up front, cache static math and mesh data, keep IDs stable, reserve room for changing digits and reuse label positions | No shifting axes, flashing text, cropped labels or camera breathing |
| GIF timing and color | Start with 20 fps, explicit loop count, a global palette and matte backgrounds. Round cumulative delays to GIF centiseconds. Offer a controlled one-bit transparency option and inspect edges | Decode the result and check actual duration, loop metadata, color stability, size and selected frames |
| Resource limits | Separate palette analysis and encoding for large jobs. Estimate frames × pixels before rendering, bound concurrency, support cancellation and clean incomplete outputs | A stress run completes within the published budget or reports the specific limit and a smaller preset |
| Distribution | Add CLI flags, a reusable Node function, a poster frame, downloadable GIF and MP4 and a diagnostic summary. Keep exact SVG and PNG exports | Generate the same demonstration from the CLI and a local application |

Suggested presets for trials are 640 px wide at 10 fps for a short card, 960 px at 20 fps for chat and 1280 px at 20 fps for a course preview. Measure readability, resulting bytes and export time. For a requested byte limit, first reduce redundant frames, then fps or size within the approved range. Report any adjustment. Preserve an explicit GIF request. Offer MP4 as a separate export for long or high-color motion.

**Acceptance.** A four-second loop at 20 fps has 80 time samples and a four-second decoded duration. Test no duplicate seam, fixed versus moving layers, legitimate pauses, finite playback, both themes and failure cleanup. Compare decoded frames with the source at the beginning, extrema, event boundaries and end. A successful encoder exit alone is insufficient.

## Milestone 0.8 · Four subject pilots and AI authoring

Start [wave 1](docs/COVERAGE.md) as soon as a 2D point and a discrete event can be replayed. Deliver one worked example per field first. Promote the remaining tasks by demand and by how much they reuse. Wider coverage can continue after the host integrations ship.

- Give each supported recipe a short ID, a sentence describing the visual question, terms in English, French and Spanish, a parameter example, valid ranges, supported outputs and a thumbnail. Index these from one registration point.
- Keep the quick guide small. A skill should choose a useful view, retrieve only the relevant signatures, render, inspect and adjust. The runtime owns mathematics and layout. Keep component details with their code.
- For known constructions, allow a one-call render with defaults. A follow-up such as “move the cut higher and keep the same camera” changes only the relevant state. For a novel request, compose ordinary component functions locally. Promote an abstraction only after a second independent use or a demonstrated correctness benefit.
- Extend the existing search, inspection and render tools incrementally. Accept known IDs and validated arguments through public tools. Keep arbitrary JavaScript execution confined to trusted authoring environments. If a host lacks a compatible runtime, deliver a static asset or a supported interactive file and clearly identify what works.
- Return short, actionable diagnostics for invalid parameters, out-of-range traces, unplaced labels, unavailable encoders and excessive frame counts. Include the offending parameter, allowed range and a repair suggestion.

## Milestone 0.9 · Reuse across applications

| Host | First delivery | Integration test |
| --- | --- | --- |
| Flashcard desktop app | Use the existing SVG asset reference first. Store optional recipe and snapshot metadata separately. Mount the browser player only while the card is active. Keep question and answer state separate | Create a card offline, edit one parameter, close and reopen, flip, reset and review without leaking the answer |
| Anki export | Package each figure as a local media asset with a stable name. Start with SVG or PNG and an optional GIF. Enable an interactive enhancement only on clients that pass a real deck test | Import on target clients, disable scripting and check that the learning objective remains visible |
| Course application | Use the same player and asset in a figure block with an accessible caption and an optional exercise prompt. Freeze a selected frame for print | Embed two figures, link one shared parameter intentionally and export a page with both labels legible |
| Chat and local tools | Start with a skill and the portable module to produce inline PNG, downloadable SVG or GIF in a runtime with the required capabilities. Retain the stdio server as a local adapter | From a fresh conversation, generate an unfamiliar figure, change one value and export it. Verify actual output in the target chat |
| Interactive chat plugin | Package a self-contained viewer for hosts that support it, with a static fallback and a small validated input surface | Verify a real in-chat control, state change and export. Record unsupported environments explicitly |

**Deployment boundary.** No cloud service is in scope. A local stdio server does not create a connection to hosted chat. If a host requires a reachable service, that decision stays open. Local generation, offline HTML, flashcards and courses remain independently useful.

## Milestone 1.0 · Release decisions

1. Preserve all 68 baseline SVG fingerprints under the default style. Changes to approved art need a visible before-and-after review and an explicit version note. Test fixed card width, 390 px mobile and 1280 px desktop, both themes, keyboard and touch. Verify two instances, reset, disposal and reduced motion.
2. Run an authoring benchmark on 12 fixed briefs, three per field. Reserve at least four unseen combinations. Use three independent runs per brief and compare matched tasks with the same model and environment. Ask for two parameter changes and a format change on a subset. Log whole-session tokens when the host exposes them. Keep code-token counts separate.
3. Score mathematical accuracy, completeness and legibility separately. A missing arrow, wrong unit or false intersection blocks the example. Record technical success, first acceptable draft, revisions, median and p95 time, export duration, bytes and peak memory. Have a human approve the reference artwork. Automated and blind AI checks support that decision.
4. Proposed targets for the initial pilot are at least 90% acceptable first drafts, all accepted examples passing their domain checks, a median blind visual rating of at least 4/5, and no increase in median authoring tokens on comparable tasks without a documented benefit. Measure against 0.4 before committing to tighter targets.
5. On a named reference device, target p95 update time under 33 ms for a standard drag or orbit after warm-up. Reduce preview detail before changing mathematical accuracy. Publish the fixture, browser, device, resolution and sample size with every performance claim.
6. Check a clean checkout and a card-to-course round trip using the same recipe. Verify that an older saved card works offline after upgrading. A 1.0 library release can ship while host-specific capabilities are marked experimental.

## Versioning and scope

- Record each accepted change as a focused Git commit. Keep the main branch usable. Tag tested milestones, maintain a changelog and document any snapshot migration. Pin build dependencies, retain notices and record the FFmpeg version used for media baselines.
- Version reusable components, recipes, tests, gallery examples and authoring guidance together. Keep machine paths, personal decks, transcripts, API credentials, old private repositories and generated media caches out of the public repository.
- No separate diagram language, hosted renderer, custom editor, automatic physics solver or second general 3D engine is required for this plan. If profiling or a concrete teaching example exposes a gap, document the smallest remedy and compare it with the baseline.
- Reuse reviewed behavior from previous work. Before importing code, verify provenance, rights and dependencies, then add a small regression test first. Translate a good idea into the existing component API whenever importing the whole project would complicate installation.
