# RC2 correction — constrained dragging

[Updated editor](../../output/constraint/extracted/index.html) and [offline collection](../../output/constraint/D-Draw-Scientific-1.0-rc2.zip). The original candidate remains available for rollback.

## Reproduction

In RC1, dragging the orbit point 60 pixels left and 85 pixels up at 720 by 540 made (x/2.5)² + (y/1.5)² equal 1.04877. The required result is 1. The animation followed an ellipse but the interactive handle used its bounding rectangle. The original drag test confirmed movement only.

## Correction

The optional `lock()` command makes interactive control positions follow the same parameterization as playback. On each gesture a coarse search selects nearby branches and numerical refinement chooses a point on the analytic path. A single phase drives all tracks. The host API rejects states off the path. Ordinary drag boxes, circular domains and unmarked demonstration motions retain their earlier semantics. A plotted trace alone still expresses a visual reference.

Applied to 25 studies including wave paths, orbital motion, projectiles, bounded arcs, line motion, inverse dragging, synchronous chords and fixed references. Two reference points on secants lost their drag handles intentionally. At a self-intersection more than one phase can describe the same point. The closest branch can change when a pointer crosses between lobes.

## Verification

- [Browser regression](../../sdk/test-lock-browser.cjs) tests all 25 studies plus a freely movable triangle control. It checks geometric relationships after off-path drags, requires actual motion, checks both inverse handles and linked controls, and tests keyboard and host edits on the ellipse. The direct RC1 reproduction fails as expected. Run `node sdk/test-lock-browser.cjs output/constraint/extracted` with STUDIO_BROWSER set to chromium, firefox or webkit.
- Chromium Studio checks matched and reopened 600 SVGs and played all 100 animations. All 109 active drag controls moved. The current SDK and Studio also recovered the 600 earlier RC1 revisions. Across all formats and themes, the only changed rendered artifacts were the 50 interactive SVGs in the 25 selected studies. Metadata includes the new source even when rendered output stays unchanged.
- The extracted package passed the 21 semantic edits, the 100-study equation checks passed 42,210 comparisons, and the six sample GIFs were rebuilt and decoded. This is a focused verification pass. The full legacy SDK certification in the [previous report](report.md) applies to RC1.
- The RC2 archive SHA-256 is `c127fdeee07d6b1aa0ebc2d7fd620ff3cbf957ba55bd461ae2522c7a02738c84`. Old exports keep their original interaction until explicitly upgraded. Reopen an editable construction or curve, append `lock()` after defining motion and export a new copy.
