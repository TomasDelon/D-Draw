---
name: math-diagrams
description: Author, edit, verify and deliver mathematical SVG or browser-ready HTML using registered recipes, data-only specs, revisions/components, hybrid insets or direct authoring.
---

# Math Diagrams

Deliver one figure unless asked for a collection. Identify variables, allowed movements, domains and invariants. Retain editable source/settings with the artifact.

## Choose the route first

Use Node 20+. Commands run from the SDK root, two levels above this skill in the package/source. If copied separately, locate `math-diagrams-single` or its CLI. Inspect once; never guess IDs or schemas:

```sh
node generate-cli.cjs capabilities --brief
```

Use the full `capabilities` for profile coverage, revision modes and format limits. Run `--help` for command syntax when needed.

| Need | Route and reference |
| --- | --- |
| Existing recipe fits | Generate its registered ID |
| New supported mathematics | Compile data-only JSON: [curves](references/curve-studies.md), [constructions/spheres](references/constructions.md), [projection](references/projection.json) |
| Edit compiled/hybrid output | Patch its [revision manifest](references/revisions.md) |
| Reuse linked geometry/shared points | Extract and compose [components](../../COMPONENTS.md) |
| Live compiled base + independent static insets | Version 1 `composition`: [hybrid contract](../../HYBRID.md) |
| Unsupported intent, custom live drawing, or explicit direct request | [Author and accept SVG](references/direct-authoring.md) |

Hybrid insets stay static; components share dependencies. Original recipes preserve their composition; use `variant:"configured"` for available alternatives on registered IDs. Inspect `profileCoverage` and warnings.

## Generate and deliver HTML when requested

Separate appearance settings from mathematics. Save `{"theme":"light","format":"interactive-svg"}` as `settings.json`:

```sh
node generate-cli.cjs generate vector figure.svg
node generate-cli.cjs generate examples/projection.json projection.svg settings.json
node generate-cli.cjs check-profile examples/profile-technical.json
```

See [profile layering](../../CONFIGURATION.md). Auto-mode exit 3 / `needs-direct-authoring` requires authoring, not delivery of an unfinished request. Fix invalid known inputs.

**For browser-ready output, deliver an actual `.html` file.** Save `{"theme":"light","format":"html"}` as `html-settings.json`:

```sh
node generate-cli.cjs generate examples/projection.json figure.html html-settings.json
```

Extensions: `interactive-svg`/`static-svg` → `.svg`; `inline-svg` → `.mjs`; `html` → `.html`. Direct/hybrid generation accepts SVG formats only: package accepted SVG separately in a compatible HTML host. Keep assets local. Read [embedding](references/integration.md) or [inline integration](references/inline-integration.md) for CSP/host restrictions; test the delivered file offline.

## Edit and reuse

Use new output names; revisions refuse overwrites. Inspect manifest source before patching. For the affine example, `patch.json` can be `[{"op":"replace","path":"/input/points/1/initial","value":[1,0.5]}]`:

```sh
node generate-cli.cjs revision-create examples/construction-affine.json a.svg a.json
node generate-cli.cjs revision-edit a.json patch.json b.svg b.json
node generate-cli.cjs revision-verify b.json b.svg
node generate-cli.cjs revision-rebuild b.json rebuilt.svg
```

[Revisions/components](references/revisions.md) gives exact `component-extract`, `component-compose`, selection, binding and hybrid examples. Preserve dependency closure and integrity hashes; never hand-edit component digests. Check duplicate labels and viewport after joining.

For successive edits use `revision-series old.json patches.json final.svg final.json` (array of patch arrays), or `createBuildSession()` with revision APIs for bounded in-process reuse. Save separate edits for intermediate artifacts. [Incremental evaluation](../../INCREMENTAL.md) and cache counts do not establish correctness.

## Direct authoring trust contract

```sh
node generate-cli.cjs context settings.json
node generate-cli.cjs accept authored.svg author-manifest.json accepted.svg settings.json
node generate-cli.cjs static-subset inset.svg
```

Read the resolved profile first. The manifest needs `kind:"direct-svg"`, `id`, and matching context `profileHash`, resolved `theme`, SVG `format`. The hash attests configuration, not conformance/authorship. Python 3 is required; acceptance preserves bytes. Follow the [full contract](references/direct-authoring.md).

Use a finite positive viewBox, accessible title, literal initial artwork, stable IDs and local resources. Review executable code before running: XML/resource and script syntax checks do not execute or sanitize it, or prove safety/mathematics. Never fabricate hashes or validation results. If the SDK is unavailable, state which checks remain unrun.

## Verify and deliver

- Test invariants, boundaries and degeneracies. Projection: parallel, perpendicular, zero vectors; reconstruction and residual orthogonality. Use `verifySnapshot` or `verify-state snapshot.json checks.json` for data-only assertions; see [verification](../../VALIDATION.md).
- Rebuild/compare bytes; inspect coverage, geometry/layer/review warnings when present.
- Open the actual file in an authorized compatible browser. Test drag, keyboard, supported zoom, narrow viewport, no-script initial artwork and script-free export. Record browser/version and skipped checks; skipped means unverified.
- Deliver artifact links plus source/settings/manifest, verification results and limitations. Syntax checks cannot establish visual quality.

For a thrown error, use `diagnoseError(error)` or `--json-errors`; unknown errors stay unknown. Follow the next step only after checking its reference. See [diagnostic codes](../../DIAGNOSTICS.md).

For reviewed scripts only, `auditSVG(svg,{reviewed:true,checks:[...],visual:{selectors:['[data-label-id]']}})` samples label overlap and viewport overflow across initial/preset/gesture states. It executes reviewed code in an offline browser; requires Python Playwright. This is a geometry heuristic, not a pixel review or proof. `not-run` and `not-applicable` are not passes. See [visual audit limits](../../VISUAL-VALIDATION.md).

Keep equal coordinate scales, labels attached to anchors, fixed labels stable, and readouts sized for maximum precision. Reveal cues near real targets/focus/touch; keep geometry readable during drag. Update once per frame, commit the final pointer position on release, respect reduced motion and avoid lagging smoothing. Keep navigation/settings outside the illustration. For independent batches use `generateBatch` sequentially with one shared profile by default.
