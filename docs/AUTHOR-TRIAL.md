# Independent authoring trial

Two fresh low-effort authors received the same six unseen briefs and the packaged Markdown guides from build 37. Each author supplied one original and one edit per brief without compiler feedback. The evaluator reran both frozen answers against the extracted build 38 SDK. No repairs were applied.

| Author | Originals passing | Edits passing | Omissions | Compile failures | Recovered | Math | Browser behavior |
|---|---:|---:|---:|---:|---:|---:|---:|
| Terra Low | 6/6 | 6/6 | 0 | 0 | 12/12 | 12/12 | 8/8 |
| Luna Low | 6/6 | 6/6 | 0 | 0 | 12/12 | 12/12 | 8/8 |

The four static outputs per author have no gesture score. The pass columns cover the executable criteria. Visual judgment is separate.

The automaton accepts yxxy and rejects yyxy. Chromium stepped through both input traces. Selecting oxygen highlighted all three molecular views. The planar slider stopped at 3 and 8 while the rotated point followed. The linked sphere sections had radii 12 and 5. The reflected angles equaled the incident angles at five phases with no transmitted ray, and a keypress changed the drawing. Each convolution had 81 values within 0.001 of the Gaussian integral on the real line. The narrow integration window makes the omitted tails negligible for these two examples.

## Appearance

An independent reviewer inspected the twelve Terra screenshots at 720 by 460 pixels against the sources and criteria. The hydrogen sites share an H label, the planar points have no printed names and the signal has no numerical scale. The drawing alone cannot establish the exact signal values or prove a drag limit.

Eight Luna captures matched those Terra images byte for byte. I inspected the other four. The compact automata keep the loops, input, transition table and trace legible. Both mirror sources opt into details, placing incidence and reflection text far from the rays and adding medium and mirror labels. For a quiet illustration omit the details modifier. I would revise these two drawings before using them as default examples.

One trial per model and six problem families give limited evidence about unseen work. Both authors used the same guides. Repeated answers and repeated screenshots are weak evidence of generality.

## Reproduction

The [briefs](../checks/author-results/transfer.md) and [criteria](../checks/author-results/criteria.md) were frozen before authoring. Their SHA-256 digests are respectively
`258ef9d4977629feff6bf28e23134648188705f97792508f803ce7ef8248aadc` and
`66855b16f63d7ffddb7cdba670542c5c8214c5f0883dac916dd3c293de413a7a`.

Run from the checkout with Playwright and Chromium available. Set DDRAW_SDK to an absolute extracted SDK directory or leave it unset to exercise the checkout. The grading script writes screenshots and a separate grade.json per author. It distinguishes omissions, compilation, recovery, mathematics and browser failures. Its assertions target the submitted representations and may need adaptation for equivalent syntax.

```sh
node checks/transfer-grade.cjs checks/author-results/transfer.json output/dd/transfer38
node checks/transfer-grade.cjs checks/author-results/luna.json output/dd/luna38
```
