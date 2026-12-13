# D Draw scientific authoring evaluation

**Decision requested** — Keep 2.0 as the reference. Use this candidate for supervised scientific drawings and prioritize a focused reliability cycle before changing the default. The largest gain was shorter correct sources. Many independent briefs still yielded no drawing, and some valid SVGs made incorrect claims.

[Plan](plan.md) · [Research](research.md) · [Review](review.md) · [First and final scores](trials/score.json) · [User guide](../../STUDIO.md) · [Agent skill](../../sdk/skills/math-diagrams/SKILL.md)

## What is usable now

The local collection contains Studio, the portable SDK, 179 source studies, 758 editable SVGs in two themes and 13 GIFs. The 29 additions include compact finite automata, layered networks, six kinds of data figures, calculus and physics studies, conditional planar intersections, moving perpendiculars and horizontal pyramid sections. Static panels combine two to four independent drawings. Static graphs and data use the same local Node workflow as geometry. Use the script-free animated CDF to demonstrate ties. Interactive SVG requires a script-capable document viewer.

For the first drawing, open the editor, search for **cycle-space-perpendicular** and drag the plane. Orbit below it with Shift-drag. Change P in the source and switch to animated mode. The same relation defines the foot during the entire sweep.

The recommended interface remains the skill, short source, local CLI, sample and editable export. The checkout's optional MCP server can return a source and numerical values. A running service is unnecessary for Studio or the CLI. Keep the existing JavaScript implementation. This cycle does not establish optimal syntax or justify a rewrite.

## Independent generation

The 60 development prompts were available for implementation. Sol and Terra rendered 28 first attempts and 33 after corrections on the reference. These are exploratory compilation counts. Gallery examples received implementation help and have no place in the held-out success rate.

An independent author prepared [40 reserved prompts](trials/sealed/prompts.json) with [numerical and visual criteria](trials/sealed/rubric.json). The [digests](sealed.sha256) preceded implementation. The coordinator opened the prompts after freezing the author package. The reference was 56bc477 and the experimental package was 02d0981. Four fresh author contexts received the same respective briefs and used only the packaged documentation and tools by instruction. All subagents were Sol or Terra. The shared workspace provided no technical isolation, so treat this as a paired replay. One run per arm, no randomization, no model ranking. Differences can come from the authors' choices as well as the package.

A complete drawing must render, have the right mathematics, support the requested behavior and be legible. The denominator includes omissions and impossible requests. The final stage retains the first drawing if a correction did not render. Follow-up edits are separate. Individual criteria are conservative reviewer judgments. In some cases visual and behavior grades also reflect a failed mathematical check.

| Package and stage | Empty | Rendered | Math | Behavior | Visual | All four |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 2.0 first | 5 | 32 | 25 | 23 | 19 | 15 |
| Candidate first | 10 | 24 | 21 | 20 | 18 | 17 |
| 2.0 after correction | 4 | 35 | 28 | 27 | 22 | 20 |
| Candidate after correction | 10 | 27 | 24 | 24 | 22 | 21 |

The targets of 34 first and 38 corrected were missed. On R01–20 Sol completed 8 then 10 on 2.0, and 10 then 11 on the candidate. On R21–40 Terra completed 7 then 10 on each. Both arms correctly diagnosed the nonexistent circle in R14 and the pole in R21 in notes. Neither supplied the drawable parts. These were responsible refusals of the invalid geometry.

Examples of failures include R03 showing a bisector at coincidence, R07 and R08 using word-like mathematical labels, R17 approximating a cubic too coarsely, R24 retracing the projectile after landing, and R31 omitting a draggable network even though ordinary geometric points could implement it. R10 and R12 hit face size limits. R23 needs an initial interior angle and constrained motion together. R36–39 show remaining gaps in chart coverage and discovery.

The [raw Sol grading](trials/grade-sol.json) and [raw Terra grading](trials/grade-terra.json) are preserved. The latter mixed edits into its final stage. The [scorer](../../checks/score-cycle.cjs) uses the unchanged first grade and separately reviews the successful corrections against the original request. A [targeted recheck](../../checks/trial-motion.py) used actual handles, geometry changes and SVG animation bounding boxes. Markup alone had missed working animation. The [record](trials/motion.txt) covers selected gestures and phases. Other motion and visual judgments remain sampled. No exhaustive proof is claimed.

**Release repairs are separate.** After freezing, the graph layout, profile propagation and size limits were corrected. The data parser now supports compact calls and dimensionless axes. Original R35 and R40 and their follow-ups passed numerical replay on the extracted release. These retests did not change the table.

## Cost and edits

With o200k_base, median first source on the 13 drawings complete in both arms was 62 tokens on 2.0 and 52 on the candidate. For the 17 matched corrected drawings it was 63 and 53. On 14 matched complete drawings with working edits in both arms, median compact JSON edit cost was 17 tokens each. The median of per-edit ratios was 21.8% and 26.9%. The candidate missed the under-25% target. This metric includes edit operations and punctuation, excluding paths. Inference, billing, reasoning and total conversation costs are unknown.

Of 31 reference follow-ups, 30 reproduced with valid ancestry. Of 27 candidate instructions, two lacked a rendered parent and 24 of the remaining 25 passed. R28 failed both arms because a modified endpoint left the viewport. The [semantic edit check](../../checks/edited-cycle.cjs) additionally checks 18 candidate edits whose originals passed all criteria, including graph topology and moving tangent slopes. This does not certify every edited label.

A fresh Sol author began from the source and a fresh Terra author from a standalone editable SVG. Both changed P to (2,1,-1) and the azimuth to 65 degrees. Both preserved the implicit elevation and produced identical projections at 97 phases. The [handoff check](../../checks/handoff-cycle.cjs) verifies point-plane incidence, orthogonality, section radius, ancestry and rejection of altered SVGs. Prefer source for ongoing work and embedded revisions for distribution. Keep the CLI sidecar with raw exports. Hand-edited artwork should be saved separately.

[CLI measurements](discovery.json) show 388 and 392 help tokens. Full catalogs cost 467 and 654. A sphere search costs 17 and 22. Candidate best responses cost 22 for sphere and 103 for parity. The missing-node diagnostic costs five. Searching for histogram returns null even though cycle-data-kiln exists. Add concept aliases and examples for fallback constructions before introducing another adapter.

## Performance and compatibility

Three alternating runs on the same host used Node 24, Chromium at 720 by 540, 20 warm and five fresh-process samples per case per run. [Initial run](performance.json), [release repeat](performance-2.json) and [second repeat](performance-3.json) report medians, p95 and byte counts by case. The first run preceded the dimensionless-axis repair. Small samples and concurrent qualification add scheduling noise.

For case-47 animated, raw SVG fell from 162,607 to 18,385 bytes. A repeated warm median fell from 67.3 to 53.3 ms and p95 from 77.8 to 69.6 ms. Compact motion translates and scales a projected ring. Explicit depth arcs still need sampled geometry. The label-motion probe grew from 7,062 to 10,328 bytes to keep text attached. The other five benchmark outputs retained their sizes. [Recovery](recovery.json) and [repeat](recovery-2.json) verified 30 reopenings per case. Shared case-47 fell from 162,999 to 18,777 bytes. Its median recovery fell from about 64 to 50 ms.

Startup and tails remain mixed. One cold case-07 run rose from 116 to 145 ms, another fell from 108 to 105 ms. The short static case-37 recovery p95 rose from about 1.4 to 3.3 ms twice despite similar medians. Additional family handling and compatibility checks are retained for functionality. The timings do not isolate a cause. Synthetic keyboard dispatch includes layout and verifies a changed document. It cannot establish physical input latency.

[Chromium drag results](drag.json) cover four alternating pointer sweeps per package and study. Frame intervals from requestAnimationFrame during actual Playwright mouse drags were 16.7 ms median and 16.7–16.8 ms p95 on both versions. These are headless browser callbacks. No mobile hardware or physical display was measured.

## Qualification evidence

The 208 root tests, SDK media check and full SDK suite passed. The [verification receipt](verified.json) binds the source and output hashes. The [SDK results](sdk-results.json) record the tested commit and browser versions. The packaged source rebuilt the exact delivered Studio file offline. The extracted npm package passed the offline consumer test.

- The extracted editor imported all 758 SVGs. It checked the export hashes and reopened an edited drawing. Seven topics across three modes passed resume checks. All 50 earlier challenges loaded, with prior conservative viewport warnings on case-08 and case-15. All 700 earlier 2.0 and 600 RC2 exports reopened.
- Across 100 studies the invariant check made 42,210 comparisons. The earlier 50 geometry tasks contributed 70,063 more. The spatial check added 14,080 comparisons across 128 plane pairs. Ten science examples passed equations, rendered arrow endpoints and revision checks.
- Chromium, Firefox and WebKit ran 218 paired render and import checks each plus control, camera and section tests. The section and moving-label playback checks stayed within 0.057 drawing units at the measured states. The exported CDF passed 18 checks per engine, including both sides of each jump, tied values, hold and loop. The gallery layout check covered both themes at widths 320 and 720 for 29 studies. It tests initial static bounds and sampled paths. It cannot certify every label during motion.
- All 13 GIFs decoded with the expected frame count and changing images. Four [frame comparisons per GIF](check-frames.jsonl) checked the expected phase against three alternatives using summed RGB error relative to ink on white. In all 52 cases the expected phase was closest or tied. Palette and alpha differences remain, especially on case-40. The collection composites on white to preserve translucent surfaces. The general CLI uses binary GIF transparency and can lose faint fills. Use SVG for fidelity.
- The [negative checks](../../checks/negative-cycle.cjs) detect six valid drawings that contradict the prompt using independent assertions. The compiler rejects invalid slider fractions, zero normals, missing graph endpoints and unordered box summaries. Slider diagnostics identify the fraction range but omit the point name. Requests for Riemann subdivisions or refraction in this compact grammar receive generic unsupported-command errors. It cannot diagnose total internal reflection automatically.
- Graphs remain static. Panels have no shared live state. Sphere cuts can be inclined. Cube and square pyramid sections require horizontal planes. There is no general hidden-surface solver. Conditional intersections may disappear and may feed shapes. Derived point operations, numerical readouts and traces on these nullable points remain unavailable. Arbitrary smooth placement at all possible crossings remains unproven.

## Reproduction and rollback

Use the repository bundle for the full checkout and the collection ZIP for direct use. The trial archive retains the two frozen SDKs, author attempts, grade sheets, contact sheets and evidence. Extract its contents at the checkout root in a fresh directory, then put the collection under output/cycle/extracted. Use Node 24, the installed Playwright engines, FFmpeg with librsvg, Python Playwright for the independent gesture probes and js-tiktoken for cost measurements. Generation itself requires no runtime npm dependencies. Run from the checkout root.

```sh
sha256sum -c .scratch/next/sealed.sha256
npm test
(cd sdk && npm run test:media && npm run test:all)
node checks/negative-cycle.cjs output/cycle/extracted/sdk
node checks/studio-consumer.cjs output/cycle/extracted
node checks/cdf-cycle.cjs
node checks/cycle-media.cjs output/cycle/extracted
node checks/handoff-cycle.cjs
python3 checks/trial-motion.py
node checks/score-cycle.cjs > replay.json
node checks/edited-cycle.cjs output/cycle/replay-C7M7QS
node checks/cycle-performance.cjs output/v2/extracted/sdk output/cycle/extracted/sdk
node checks/drag-cycle.cjs output/v2/extracted output/cycle/extracted
```

The scorer replays edits and applies recorded human-readable judgments. A new model run cannot reproduce the exact author choices. Use checks/author-trial.cjs with a fresh destination to repeat compilation. The previous archive and its [rollback hashes](baseline.txt) are unchanged. Reopen older projects in that archive or check out 56bc477 separately. Keep the candidate with any new source that requires the extended grammar.

## Recommended next decision

Keep 2.0 as the reference. Focus the next cycle on discovery by concept, compact mathematical labels, valid defaults at singularities and a bounded way to place a point on a path with an independent starting position. Require evidence on new unseen briefs before promoting the candidate. Keep the current CLI and optional MCP boundary. The work is local and nothing has been published.
