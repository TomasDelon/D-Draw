# Independent review

Two independent reviewers examined `git diff 7761d9c...8df9369` against the [plan](spec.md) and repository standards. They reviewed the implementation before packaging. The fixes are in 46438fc. The subsequent release checks cover that version.

## Standards

No hard violations. Three judgment calls.

1. The scorer assumed a 560 by 280 plot. The renderer uses 520 by 248. At a boundary, a second placement rule could flip the chosen side. A flight ending near the right edge reproduced this. The scorer now uses the renderer's dimensions. The new placement policy retains its offset in the rendered program. Original documents keep the previous program for byte verification.
2. Assigning labels to hidden points could cause a hidden 25-character name to fail validation. Default naming now skips hidden points.
3. At height 0.999 on a unit horn, a positive radius of 0.00000025 became zero in the displayed coordinates. The horn now uses the same rounded value to decide on its marker and its scale. Numeric samples retain the analytic radius.

## Spec

Three partial behaviors, with no material expansion of scope.

1. A point explicitly labeled on the left changed sides at the left boundary. This shared the first standards finding's underlying cause. Explicit placement is tested independently from automatic placement.
2. Fit omitted a hidden point that determined the end of a visible arrow. The bounds now include endpoints of finite shapes even if the point itself is hidden.
3. A long horizontal label could cover its own point. Horizontal offsets now include an allowance for name length. The review case with “Center” has at least 18 CSS pixels of clearance in the test browser.

## Reproduction and limits

Run [drawing tests](../../sdk/test-drawing.cjs), [browser label checks](../../checks/studio-labels.cjs) and [upgrade checks](../../checks/studio-upgrade.cjs). Both boundary cases retained their offsets within 0.000031 SVG units at 601 playback positions each. These checks cover compact `names()` placement. Legacy `labels()` retains its earlier edge behavior. Long names and nonstandard type sizes can still need manual placement.
