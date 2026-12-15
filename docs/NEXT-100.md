# D Draw · Next 100 tasks

See [verification evidence and remaining limits](VERIFICATION-150.md). Unchecked items include partial implementations.


See [the candidate report](SCIENCE-CANDIDATE.md) for reproduction steps, scope limits and release evidence. All 100 items have been reopened for evidence review. An open item may already have working code. See [the expanded scope](APPROVED-SCOPE.md) for subsequent commitments.

Sequence after `ef17ef2`. Each checkbox names an observable result. Work in ten milestones and review at milestone boundaries. Keep the 2.0 reference frozen. Compare changes against both that reference and the preceding candidate. Recheck historical findings before changing code. If a fix already exists, preserve it with a regression test.

The goal is a short mathematical description that produces a correct, attractive, editable scientific figure. Keep the existing compiler, SVG renderer and offline tools. Live editing, MCP, galleries, business diagrams and new infrastructure are outside this cycle.

## 1. P0 · Establish what still fails

- [x] 001. Run the 69-entry scientific compatibility ledger at the current commit and record a reason for every partial or legacy result.
- [x] 002. Reproduce the ten most frequent mathematical failures from retired authoring trials and separate compiler defects from author mistakes.
- [x] 003. Recheck figures previously cropped at 365 px in standalone SVG, image embeds and Studio.
- [x] 004. Record representative sources for points, curves, sections, surfaces, tubes and animations with expected mathematical invariants.
- [x] 005. Capture approved pre-handoff visual references for those families in both themes at identical scales.
- [x] 006. Measure cold and warm compilation separately, retaining the median, p95, output bytes and environment.
- [x] 007. Measure pointer-to-paint latency during the same full-detail orbit in HTML and SVG over five runs.
- [x] 008. Inventory which figures expose real point handles, gesture regions, camera controls or no interaction.
- [x] 009. Pin representative historical revisions and verify source recovery and exact reconstruction in the packaged SDK.
- [x] 010. Publish one local baseline report linking each failure to a runnable reproduction and its acceptance criterion.

## 2. P0 · Make interaction predictable and fast

- [x] 011. Profile the slowest orbit and separate time spent projecting, sorting, updating SVG and painting.
- [x] 012. Coalesce redundant pointer moves within a frame and prove the final released position is preserved.
- [x] 013. Reuse unchanged geometry during camera motion and compare projected vertices with a fresh render.
- [x] 014. Verify that click, drag and release retain identical mesh density, strokes and labels.
- [x] 015. Check horizontal drag direction and continuous pole crossings on every 3D renderer, including views from below.
- [x] 016. Make orbit, pan and point drag mutually exclusive and test that camera gestures leave mathematical parameters unchanged.
- [x] 017. Verify wheel, pinch and keyboard zoom bounds across all interactive families, including linked views.
- [x] 018. Test background double-click fit at extreme zoom and provide a reachable fit gesture when artwork fills the viewport.
- [x] 019. Extend subtle point cues to uncovered draggable controls and suppress all inactive cues during capture, cancellation and reset.
- [x] 020. Widen unnecessarily narrow example domains and verify every declared endpoint, including drags after zoom.

## 3. P0 · Improve automatic composition

- [x] 021. Measure actual math glyph bounds for italic letters, primes, subscripts and fractions in both themes.
- [x] 022. Score label rectangles against segments, arrowheads, circles and point markers using those bounds.
- [x] 023. Check the four corners, edges and interior of independent drag domains for label collisions.
- [x] 024. Add bounded joint samples for coupled controls and compare missed overlaps against a dense reference sweep.
- [x] 025. Keep a stable label position when viable and interpolate necessary changes without jumps during drag or playback.
- [x] 026. Keep rotating radius and chord labels attached through a full revolution without text outlines.
- [x] 027. Detect coincident labels at tangencies and restore separate labels when the points split.
- [x] 028. Fit visible geometry, markers and labels at 320, 365, 720 and 1200 px while retaining equal axis scale.
- [x] 029. Verify sparse defaults for axes, ticks, values, function names and colors against approved mathematical references.
- [x] 030. Review narrow and wide exports in both themes and preserve a regression case for each corrected visual defect.

## 4. P0 · Make the language easier for AI authors

- [x] 031. Document one grammar for named points, inline expressions, shapes, modifiers, references and motion.
- [x] 032. Compare two equivalent syntaxes for ten constructions using token count, first-attempt correctness and edit cost.
- [x] 033. Report the exact source span and expected object type when a shape is used where a point is required.
- [x] 034. Distinguish missing references, forward references and circular definitions with minimal failing examples.
- [x] 035. Suggest a valid local correction for common modifier mistakes and verify the suggestion compiles.
- [x] 036. Expose authored dependencies for named shapes and nested expressions without leaking generated helper IDs.
- [x] 037. Support renaming one object and its references without changing comments or similarly named objects.
- [x] 038. Allow a local edit to one nested expression while preserving unrelated source formatting and revision ancestry.
- [x] 039. Validate expansion limits before rendering and identify the expression responsible for exceeding a limit.
- [x] 040. Update the authoring skill and topic help with the shortest verified examples and execute every example from the package.

## 5. P1 · Generalize Euclidean constructions

- [x] 041. Draw only the missing extension from an exterior altitude foot to the nearest side endpoint.
- [x] 042. Support perpendicular bisectors of moving segments and verify equal distances on both sides.
- [x] 043. Add internal and external angle bisectors with explicit behavior at straight and collapsed angles.
- [x] 044. Construct a moving triangle’s incenter and verify equal distances to all three supporting lines.
- [x] 045. Support moving circumcenters and explicitly represent the collinear case without offscreen artifacts.
- [x] 046. Derive incircles and circumcircles from those centers and test tangency and incidence during motion.
- [x] 047. Construct tangents from a moving point to a circle and preserve branch identity through contact.
- [x] 048. Support a circle through a moving point with a moving center and test the zero-radius limit.
- [x] 049. Add constrained positions on moving rays and verify projection, endpoint clamping and reversal.
- [x] 050. Build an editable Euler-line study and check collinearity, the centroid ratio and the equilateral exception.

## 6. P1 · Restore and extend 3D mathematics

- [x] 051. Compare wireframe, translucent and shaded views of one editable surface using identical camera parameters.
- [x] 052. Check front and rear sphere arcs against camera depth through a full orbit above and below the plane.
- [x] 053. Test torus self-occlusion through the central hole at shallow and oblique angles.
- [x] 054. Check tube crossing order at arbitrary angles against an independent depth calculation and rendered pixels.
- [x] 055. Preserve one camera and section state across spatial and flat views during drag, zoom and reset.
- [x] 056. Verify inclined sphere cuts at exact tangency, near tangency, empty intersection and re-entry.
- [x] 057. Classify plane cuts of a circular cone and test ellipse, parabola, hyperbola and degenerate cases.
- [x] 058. Express a Möbius strip directly and verify the reversed seam without a visible crack.
- [x] 059. Recreate torus fundamental cycles from equations and verify both paths stay on the surface.
- [x] 060. Revisit every remaining legacy 3D entry with two parameter choices and document unresolved differences.

## 7. P1 · Improve analysis and physics

- [x] 061. Detect removable holes between sampling nodes and prevent connecting strokes across them.
- [x] 062. Split filled regions at undefined intervals and check signed and unsigned area independently.
- [x] 063. Flag unresolved implicit contours when a small component could fall between grid samples.
- [x] 064. Check that flow integration stops at singular barriers even when the denominator retains its sign.
- [x] 065. Verify Taylor approximations about a movable center against analytic values and derivatives.
- [x] 066. Preserve logarithm and square-root branch conventions during inverse drag, replay and export.
- [x] 067. Derive rolling-wheel velocity from angular speed and radius and check the contact point’s zero velocity.
- [x] 068. Check pendulum energy at turning points and remove any discontinuity at the playback seam.
- [x] 069. Verify refraction, grazing incidence and total internal reflection against the declared refractive indices.
- [x] 070. Verify Fourier partial sums, harmonic coefficients and the final still across two wave families.

## 8. P1 · Make exports faithful and efficient

- [x] 071. Compare sampled geometry with actual script-free playback at regular phases and critical events.
- [x] 072. Confirm that nonperiodic animations hold their conclusion without jumping back to another branch.
- [x] 073. Keep moving annotations synchronized with their geometry in standalone SVG and image embeds.
- [x] 074. Reduce repeated coordinates in large spatial animations and measure bytes and maximum projected error.
- [x] 075. Compare compile-once sampling with independent calls across planar, spatial and laboratory studies.
- [x] 076. Check repeated and out-of-order sampling for state leakage across figures, profiles and themes.
- [x] 077. Measure memory during long frame batches and verify retained memory stabilizes after repeated runs.
- [x] 078. Decode representative GIFs and compare timing, loop seams and selected frames against SVG playback.
- [x] 079. Verify portable edits preserve theme, scale, motion settings and immediate-parent undo.
- [x] 080. Test offline artifacts in Chromium, Firefox and WebKit and list unsupported viewer features explicitly.

## 9. P1 · Qualify AI generation independently

- [x] 081. Freeze the candidate package, authoring skill, topic guides and reference hashes before testing.
- [x] 082. Reserve fresh mathematical briefs with an independent reviewer checking each expected result.
- [x] 083. Balance Terra and Luna assignments across geometry, analysis, physics and all three SVG modes.
- [ ] 084. Run blind first attempts using only the packaged interface and retain every omission and error.
- [x] 085. Permit one documented correction and measure recovery separately from first-pass success.
- [x] 086. Request a local edit for each figure and check that unrelated geometry and styling stay unchanged.
- [x] 087. Grade mathematical correctness with independent numerical or symbolic checks.
- [x] 088. Grade actual drag behavior and playback separately from successful compilation.
- [x] 089. Review anonymous renders for clarity, hierarchy, clipping and label placement at both widths.
- [x] 090. Report success per brief, tokens, elapsed time, corrections and uncertainty, including failed attempts in denominators.

## 10. P2 · Prepare the reusable release

- [x] 091. Reconcile all 69 original scientific entries and retain a working route for every unresolved replacement.
- [x] 092. Rebuild historical revisions with the final package and record any incompatibility before release.
- [x] 093. Run the complete root, SDK, browser and offline Studio suites on a clean checkout.
- [x] 094. Repeat the performance baseline on a quiet host and investigate reproducible regressions before promotion.
- [x] 095. Verify installation in a clean offline directory with no runtime npm dependencies.
- [x] 096. Test the reusable skill in a separate project using only the distributed package and documentation.
- [x] 097. Produce a short migration guide covering legacy names, supported syntax, source recovery and known limits.
- [x] 098. Assemble the SDK, skill, offline Studio, independent examples and checksums into one reproducible archive.
- [x] 099. Extract that archive and independently generate, edit and verify one 2D and one 3D figure.
- [x] 100. Present a release decision with measured results, remaining risks and a tested rollback to the frozen reference.
