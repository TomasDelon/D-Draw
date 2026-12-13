# Compact D Draw trial, tasks 18–34

All 17 final sources compiled and passed CLI sample at phase zero. 13 first attempts compiled. Where a fix exists, use NN.fix.dd with NN.svg and NN.json. First attempts are intact. Checks included selected SVG markup and numerical samples. I did not render in a browser, exercise drags, test fallback viewers or review animation playback. Animated SVG interpolates between samples.

| Task | First compile | Outcome and caveats |
|---|---|---|
| 18 | Yes | Static. Chose domain [-1,3]. P=(2,-1), slope 2. Only P is labeled. |
| 19 | Yes | Static. Domain [-3,3]. Both endpoints marked by the secant preset. Sample slope 0.583589. |
| 20 | Yes | Interactive. Initial P at the origin with slope -3. |
| 21 | Yes | Animated. Orthogonal foot on the diagonal, dashed connector and projected arrow. Projected arrow vanishes at zero length. |
| 22 | Yes | Static approximation with 40 straight intervals of width 0.1. H marks (ln 2,0.5) rounded to six decimals with guides. The sampled line passes slightly above H. |
| 23 | Yes | Static. Used abs(x-1)-1. Marked zeros at 0 and 2. |
| 24 | Yes | Static. Three width-one filled rectangles on a baseline. |
| 25 | No | Lock requires a visible handle. Removed lock on hidden point for still trace. Flight spans the same quadratic Bézier with midpoint height 1.5. Dashed polygon verified in SVG. |
| 26 | No | Animated approximation. spin takes one argument. Reflection in moving radius and nested inversion attempts failed domain checks. Used four circle inversions to approximate the complex square of the first unit phasor z. Differencing inversions of z and iz centered at ±32 with radius 32, then scaling and conjugating gives z²/(1-z⁴/32⁴). Error below 0.000001 at nine sampled phases before animation interpolation. Used head-to-tail addition plus resultant. |
| 27 | Yes | Animated. Larger disk has twice the area to rounding. N=-2M maintains center at O. Sampled M=-1 and -1.7 with N=2 and 3.4. |
| 28 | Yes | Interactive. Source constrained to upper left. Mirroring across the normal fixes equal angles. Arrows are finite. |
| 29 | No | Same hidden lock failure as 25. Removed lock for static flight trace. Sampled apex (0,2). Assumed rightward travel and illustrative speed. |
| 30 | No | Invalid points at 97 and 49 points. Reduced to 33 sampled vertices over [0,4π]. Static piecewise linear approximation, 16 intervals per period. |
| 31 | Yes | Animated. Foci x=1±√5 rounded to six decimals. Top and left extremes checked. |
| 32 | Yes | Static parallelogram with opposite arrows sharing colors. |
| 33 | Yes | Animated. At quarter phase x≈0, slope≈0. Half phase x=1, slope 2. |
| 34 | Yes | Static. Shared bottom corners. Applied shear matrix to both upper corners. |
