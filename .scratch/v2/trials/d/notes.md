# Independent compact drawing trial D

All 17 final sources compiled. The first draw succeeded for 16. Checked CLI sample at phase zero for all, quarter cycles for 08, 15 and 16, and alternate initial coordinates at control limits for 07, 09 and 10. Checked SVG label text. Browser rendering, actual dragging and playback were untested under the CLI-only restriction.

| Task | First draw | Correction | Observations and caveats |
|---|---|---|---|
| 01 | Yes | None | X = (−0.5, 1.5). |
| 02 | Yes | None | O = (2, 1). |
| 03 | Yes | None | Chose a 4 by 3 right triangle and supplied its incenter and radius directly. Feet are (1, 0), (1.6, 1.8), (0, 1). |
| 04 | Yes | None | Horizontal tangent through (1, 3) with a right angle marker. |
| 05 | Yes | None | Chord endpoints (0, ±√5). |
| 06 | No | 06.fix.dd | CLI reported “M must be a fixed center” for rotation around mid(A,B). Used shift(M,1,-1) for this particular perpendicular. M = (−0.5, 0.5). |
| 07 | Yes | None | x axis shown as a horizontal line. H = (−2, 0) and (3, 0) at limits. P can coincide with endpoints or H. |
| 08 | Yes | None | Swing provides the semicircle trace. P and H coincide at the starting endpoint and separate during motion. At quarter phase P = (0, 3), H = (0, 0) within rounding. |
| 09 | Yes | None | At the limits G = (±1, 2/3). |
| 10 | Yes | None | Chose x in [0.25, 2.75], y in [1, 3] to stay above base. H starts at (1, 1) and changes at control corners. It can coincide with C in right triangles. |
| 11 | Yes | None | Midpoint of equal-length radial segments gives 30° bisector. All three are full lines. |
| 12 | Yes | None | Explicit exterior vertices. Color fills illustrate squares without numeric areas. |
| 13 | Yes | None | Only G labeled. G = (−1/3, 4/3). |
| 14 | Yes | None | Used 60° rotations and filled triangle ACE. |
| 15 | Yes | None | One turn per repeating loop. Single-play stopping is undocumented. Reflected coordinates swap, with two coincidences per loop. |
| 16 | Yes | None | Entire path shown as a fixed dashed segment. Four-second cycle reaches B halfway, crosses M = (0, 0.5) twice and returns to A. |
| 17 | Yes | None | Chose centers (0, 0), (3, 0) and T = (1, 0). |
