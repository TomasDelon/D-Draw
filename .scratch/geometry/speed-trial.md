# Frozen authoring trial · technical checks

The reference was the archived D Draw 2.0 package. The trial used the frozen candidate at 49ecfe0. Two Sol reference sessions ended without performing the test. A fresh Sol session completed that assignment. Terra and Sol each had 20 core and 10 transfer briefs per build. Every edit was revealed after the first attempt and any correction. No sealed sources are included here.

| Observed result | Reference core | Trial core | Reference transfer | Trial transfer |
| --- | ---: | ---: | ---: | ---: |
| First SVG rendered | 34 | 39 | 14 | 20 |
| SVG rendered after at most one fix | 40 | 40 | 19 | 20 |
| Rendered parent with distinct edited source and rendered edit | 38 | 40 | 19 | 20 |
| At least one changed capture among those edits | 36 | 38 | 19 | 19 |

Capture checks compare PNG files in both themes at 365 and 720 CSS pixels and image embeds at 1200 pixels. Animations have five additional time samples per theme. Different screenshots can reflect playback timing. Identical captures can conceal a changed interaction. Neither result assigns semantic credit.

## Authoring costs

Across both models, the trial reduced source tokens from 20,579 to 11,843. The full command stream including sources fell from 22,306 to 13,664. Guidance rose from 9,447 to 20,297. Other responses fell from 7,516 to 6,990. Total recorded traffic rose from 39,269 to 40,951 tokens, about 4.3%. These o200k_base measurements exclude model reasoning and context outside the interface.

The trial spent 1,304 tokens on topic help and 18,993 on guides. No identical guidance response was repeated within a session. The next development experiment should test targeted reference excerpts on separate public exercises. The existing figures do not demonstrate lower total authoring cost.

## GIF checks

The archived test compared decoded GIFs against SVGs rasterized with the same responsive sizing defect. Eight of the 30 animated candidate outputs had a width of 100 pixels when 366 was requested. The reference had zero width failures. Retain the original results and record these failures separately from SVG rendering.

The distributed performance build re-encoded all 30 candidate animations at the requested size. The supplemental check verified dimensions, decoded five sampled frames per animation and compared composited colors on light and dark backgrounds. The largest sampled mean absolute RGB channel error was 2.475 on a 255 scale. This average cannot certify fine labels or motion between samples. GIF has binary transparency.

Run node checks/qualification-visible-edits.cjs and node checks/qualification-export-audit.cjs followed by reference or candidate from the checkout with the imported environment. The latter writes only the separate delivery replay directory for the candidate. The original qualification artifacts are preserved. Independent mathematical, interaction and visual grading remains separate. Retain 2.0 until the adoption criteria are satisfied.

## Release decision after candidate review

Keep the 2.0 reference. The frozen candidate at 49ecfe0 fails the mathematical and behavioral requirements even if every drawing were visually approved. This is a result for the entire authoring workflow. An incomplete source, an unsupported request and an incorrect renderer can all cause a failure. The scores alone cannot identify the responsible component.

| Cohort and stage | Total | Rendered | Math | Behavior | Both | Visual machine pass | Visual unchecked | All three |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Core first | 40 | 39 | 13 | 17 | 13 | 10 | 5 | 10 |
| Core after correction | 40 | 40 | 14 | 18 | 14 | 10 | 6 | 10 |
| Core edits | 40 | 40 | 14 | 18 | 14 | 10 | 5 | 10 |
| Transfer first | 20 | 20 | 7 | 4 | 4 | 5 | 2 | 4 |
| Transfer after correction | 20 | 20 | 7 | 4 | 4 | 5 | 2 | 4 |
| Transfer edits | 20 | 20 | 5 | 2 | 2 | 5 | 1 | 2 |

The after-correction row retains the first source whenever it compiled. Only one candidate compilation needed a retry. The reviewers assessed 120 compiled records covering 60 drawings and 60 edits. All 12 edits passing the three machine checks had parents passing those checks too. These are SVG scores. GIF sizing is tracked separately. No human visual pass has been assigned.

The upper bound from math and behavior together is 14 of 40 core and 4 of 20 transfer after correction. The proposed adoption thresholds are 38 and 18. No further visual review can close either gap. See [the stop rule](plan.md).

### Next development work

1. Prioritize a correct construction over shortening the source. On fresh public exercises, write down the requested relationships, editable quantities and invariants before drafting. For every omitted quantity or unsupported operation record the gap explicitly.
2. Check the world coordinates at the beginning, an interior phase and the end. Verify that the requested object moves under a fixed camera. Check a constrained drag at both limits. A changing viewpoint can leave the entire construction fixed.
3. Preserve the requested curve, direction, labels, measurements and linked views through an edit. Check numerical approximation error against an independent result. Inspect the exported image at narrow width and print scale.
4. Only then measure whether shorter guidance reduces total traffic at equal correctness. Retire this trial and reserve new tasks for qualification. Keep the local performance archive experimental.

Reproduce the candidate summary with DDRAW_TRIAL=speed node checks/qualification-report.cjs --candidate-only in the imported measurement environment. The paired comparison additionally requires both completed reference assessments.

## Paired independent results

All four reviews are complete. All values below count briefs. A corrected parent must render and the edit must change the source for edit eligibility. An edit can meet its own mathematics criterion even if its parent failed mathematics.

| Cohort and stage | Reference math | Trial math | Math gained / lost | Reference math and behavior | Trial math and behavior | Reference all three | Trial all three |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Core first | 13 | 13 | 1 / 1 | 13 | 13 | 2 | 10 |
| Core after correction | 14 | 14 | 1 / 1 | 14 | 14 | 2 | 10 |
| Core edits | 13 | 14 | 3 / 2 | 13 | 14 | 1 | 10 |
| Transfer first | 2 | 7 | 5 / 0 | 2 | 4 | 1 | 4 |
| Transfer after correction | 4 | 7 | 3 / 0 | 3 | 4 | 1 | 4 |
| Transfer edits | 4 | 5 | 2 / 1 | 2 | 2 | 1 | 2 |

After correction the trial gained four math passes and lost one. Its net advantage was zero percentage points on core and 15 points on transfer. Paired 95% bootstrap intervals over 5,000 resamples were −7.5 to +7.5 and 0 to +30 percentage points respectively. These intervals omit model rerun variability and reviewer differences. A gain in automated visual passes cannot establish human preference. Neither build met the adoption thresholds. The two builds used different generated sources, so these changes do not isolate renderer regressions.

Run the paired report without --candidate-only. The aggregate file is output/speed/qualification.json. Retain the private rows locally and exclude them from distributions.
