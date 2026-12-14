# Independent viewport audit at 1faa603

Run from the repository root:

```sh
source ../.ddraw-import/env.sh
source ../.ddraw-import/browser-libs/env.sh
PLAYWRIGHT_BROWSERS_PATH=$PWD/../.ddraw-import/pw node checks/viewport-audit.cjs
```

The check generates fresh interactive SVGs with the local SDK, opens them offline in Chromium at 720 × 420, and uses mouse, keyboard and Chromium touch input. The original check exited nonzero for the finding below. The sampled cases are registered classic `sphere`, lab `tangentPlane((x^2-y^2)/2,-2,2,-2,2,1,1,45,2)`, spatial `sphere(1)`, and a shaded trefoil tube. No qualification trial inputs are used.

## Finding: fit by background can become unavailable

1. Open a freshly generated interactive `sphere(1)` SVG at 720 × 420.
2. Put the pointer at (360, 210) and wheel up repeatedly to the 4× limit.
3. Try to double-click empty background to fit. A 5-pixel grid over the visible viewport finds no background target: the enlarged sphere's paths cover the sampled points. At (20, 40), for example, the hit is a sphere path, and double-click correctly retains the current zoom.
4. Press minus to zoom out until background is accessible; background double-click can then fit the view.

This is a usability limitation in the background-only fit gesture, not a claim that clicking the sphere should reset. The grid sampling does not prove that no sub-pixel or narrow background gap exists. A separately discoverable fit gesture would avoid depending on an exposed background.

## Observed checks

- Classic, lab and tube reached both 0.5× and 4×, remained bounded after keyboard zoom at 4×, and fit from a sampled background point. The spatial case reached 4× and stayed bounded but stops that check at the missing background; the existing `sdk/test-viewport.cjs` separately passes both limits for spatial with a different zoom anchor.
- A visible shape double-click preserved zoom in all four cases. A two-finger pinch followed by keyboard zoom changed zoom in all four; the check uses actual Chromium touch dispatch, not synthetic DOM pointer events.
- A representative center drag changed the scene or its state without changing zoom in all four. Path count while held equalled the count after release, and no held scene reported preview quality. This is a coarse resolution check, not pixel or vertex equivalence, and it does not cover every editable object or drag position.
- No page errors were reported. The existing SDK viewport check also passed in this environment. Firefox, WebKit and physical touch devices were not tested.

## Resolution

Press 0 to restore the opening framing when the entire viewport is covered. The new check first looks for visible background and double-clicks it when available. It exercises the keyboard fallback at maximum magnification when no background is exposed. All 16 checks passed in offline Chromium, including pinch and shape double-click.
