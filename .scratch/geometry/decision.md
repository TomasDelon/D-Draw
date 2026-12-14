# D Draw local release decision

**Retain 2.0 as the reference.** Candidate 04dac7d is a separate experimental build. It failed the qualification thresholds. No installation was replaced. No publication or remote change was made.

## What the candidate can do

- Apply a world-space tube radius to editable spatial curves. The trefoil and Lissajous checks cover selected crossings from above and below. Paraboloid normals and the helix axis reuse named geometry.
- Show a linked sphere section with signed measurements, rounded values and optional metric units. A unit names the authored scale. It does not convert it. Use the same camera and geometry with screen, dark, print and grayscale settings.
- Explore the Frenet frame and tangent plane using keyboard or simulated touch with .accessible(). An integrated reset is available. If it moves out of the viewport, use Home.
- Review an incomplete static composition one panel at a time. An optional --fit retry changes a single explicit viewport when an initial point lies outside. A possible name correction remains a proposal. Review does not certify general layout quality or mathematical correctness.

The 69-entry compatibility audit classifies 30 direct replacements as verified for their stated scope, 17 as partial and 22 as legacy. All original routes remain available. No claim of identical visual appearance is implied. Old custom print settings require SDK recovery. Physical touch devices, screen-reader announcements and every possible viewing direction remain unverified.

## Independent qualification

The reference was the original 2.0 SDK from 56bc477. The candidate and reference package hashes were recorded before opening the reserved prompts. The manifest matched the earlier digest. The authoring contexts received their packaged guide, one current instruction and compiler feedback. A correction was available on compilation failure or omission. The edit appeared after the initial result or correction was captured. Sol 6.2 attempted the first half of each cohort and Terra 6.1 the second half on each package. The first reference session requested confirmation without starting, and a fresh Sol context handled that assignment.

The public pilot used 12 different instructions. Both authors completed six compiles and six edits each. All edits rebuilt identically from plain source and from portable revisions. The reserved results below show why that pilot is insufficient evidence for adoption.

| Cohort and phase | Reference rendered | Candidate rendered | Gained | Lost | Paired 95% interval in percentage points |
| --- | ---: | ---: | ---: | ---: | ---: |
| Core first | 17/40 | 17/40 | 5 | 5 | −15 to 15 |
| Core after correction | 20/40 | 21/40 | 5 | 4 | −12.5 to 17.5 |
| Core edit | 20/40 | 20/40 | 4 | 4 | −12.5 to 12.5 |
| Transfer first | 3/20 | 3/20 | 1 | 1 | −15 to 15 |
| Transfer after correction | 3/20 | 4/20 | 1 | 0 | 0 to 15 |
| Transfer edit | 3/20 | 4/20 | 1 | 0 | 0 to 15 |

The table shows upper bounds on complete success. Every phase requires mathematics, behavior, human visual assessment and rendering. No human visual scores were supplied. A full pass cannot be certified. Rendering alone falls below the required 34 and 38 core constructions and 16 and 18 transfer constructions before and after correction. The transfer edit target is 18. An edit with an invalid parent cannot pass. The intervals use 5,000 paired bootstrap resamples of the same tasks. They do not measure rerun variance or establish model superiority.

The reference guide lacks the newer direct experiment grammar. For example, the candidate could express a logarithm with continuation and a movable tangent for a general expression. Omission does not establish that no equivalent program exists. No unsupported task was dropped from the denominator. The trial is a test of the packaged language, guide and author together. The authors were instructed to stay within their interface. Shared filesystem permissions do not prove physical isolation. Evaluation was independent of authorship but was not blinded to the arm.

### Independent review after correction

Each column counts passes over the full cohort. The checks are independent dimensions. A machine visual pass still needs human review.

| Cohort | Rendered | Mathematics | Behavior | Machine visual |
| --- | ---: | ---: | ---: | ---: |
| Core reference | 20/40 | 18/40 | 14/40 | 1/40 |
| Core candidate | 21/40 | 19/40 | 17/40 | 5/40 |
| Transfer reference | 3/20 | 2/20 | 3/20 | 0/20 |
| Transfer candidate | 4/20 | 2/20 | 2/20 | 0/20 |

Independent reviewers examined all 95 compiled phases across both packages, including edits. Several standalone planar exports retained a 640 px width in a 365 px viewport. Other failures included missing annotations, inaccurate velocity vectors, approximations outside geometric tolerances and inconsistent handling of excluded values. Test responsive sizing in standalone files as well as embedded images before the next qualification.

## Cost and scope

Recorded traffic is an o200k_base estimate of guide reads, command text including submitted sources, returned instructions, error messages and retries. The reference totals 21,939 tokens and the candidate 38,683. Shell quoting, outer tool wrappers, model reasoning, provider billing and cached tokens are outside the measurement. The measured candidate guide reads alone consumed 21,705 tokens. This is a material obstacle to the low-token goal.

On the 16 core and three transfer items with matched rendered edits, the median candidate change spanned 51.7% and 98.6% of the edited source respectively. The estimate counts removed and inserted tokens between the shared prefix and suffix. It can overestimate multiple separated changes. It excludes invalid parents and compares rendered edits only. It does not establish the target of 25% on fully successful edits.

The [performance report](performance-c.md) records six paired trials. Cold startup for a static cube rose from 77.56 ms to 87.65 ms, exceeding a 10% slowdown in five pairs. One section animation became about 89% smaller while the interactive version added 3,183 bytes for navigation. Measured drag frame intervals at the 95th percentile stayed between 16.7 and 16.8 ms.

## Verification and rollback

The local run passed 208 root tests, the SDK regression, geometry, drawing, infrastructure, isolated package and Studio tests. Offline Studio verified 600 round trips. The frozen package recovered all 258 SVGs from the previous review. The earlier studies passed 64 gesture checks at two viewport and theme combinations. The optional MCP route returned the same sampled observations and recovered source for a signed rose and measured section. The four displayed section styles retained the same geometry. Their measurement baselines stayed fixed through the sign change.

Seven GIFs decoded successfully. The largest sampled mean absolute RGB channel error was 0.509 or less on a 0–255 scale across the measured camera motions, signed section, two proofs, cycloid and envelope. Tested times included the approach to tangency and both ends of a full turn. This aggregate image error is separate from task-specific positional tolerance. A duplicate width and height in the comparison tool initially prevented rasterization of some reference frames. The comparator was corrected and the affected arms replayed without changing their submissions or packages.

The companion archive carries the frozen SDK, original 2.0 rollback archive and offline Studio. Unzip the original into a separate directory and point the client at its sdk folder to roll back. Keep the experimental SDK alongside sources that use its grammar. Existing project paths and installed tools were left intact.

## Next decision

Do not tune against these reserved prompts. Retire the set. A future candidate needs much smaller on-demand guidance, reusable relationships between independently defined objects, and a fresh independent comparison. Until then keep the experimental build opt-in.
