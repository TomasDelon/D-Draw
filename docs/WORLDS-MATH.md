# Mathematical worlds

The ten editable files under `sdk/examples/worlds` use the existing scene language. Each drawing uses a geometric object as the control. The compiler typesets its mathematical labels from TeX. The hero poses use a dark stage. No new runtime or external asset is required.

## Topology and convexity

- [Disk boundary](../sdk/examples/worlds/topology/disk-boundary.dd). Rotate the marked point on either circle. The dashed boundary of the open disk excludes the point, while the closed disk includes it. Drag the short upper arc mark on the right to resize both neighborhoods. Each always contains an example strictly inside and one strictly outside.
- [Compactness](../sdk/examples/worlds/topology/compactness.dd). Move the highlighted term along either interval. The same sequence converges to zero in the ambient real line. Every subsequence has that same limit, so the half-open interval has no convergent subsequence in the set for this sequence. The closed interval is compact by Heine–Borel. One sequence by itself cannot certify compactness. The half-open interval is neither open nor closed in the real line. Only indices 1 through 25 are plotted.
- [Convex chord](../sdk/examples/worlds/topology/convex-chord.dd). Move either chord vertically. The disk contains every chord. For the closed annulus, the open part in the missing disk has length twice the square root of the positive part of the inner radius squared minus the offset squared. Tangency keeps the whole chord in the annulus. One missing segment disproves convexity.
- [Addition](../sdk/examples/worlds/topology/addition.dd). Move the gold vector in either panel. The quadrant consists of all pairs of nonnegative coordinates. The triangle T restricts their sum to at most one. Both vectors remain in T, while their sum crosses its diagonal edge. A tolerance of one trillionth keeps equality on the included boundary.

## Analysis

- [Lipschitz cone](../sdk/examples/worlds/analysis/lipschitz-cone.dd). Move either endpoint on the sine curve. Equal scales on the two axes make the green rays slopes +1 and −1. The horizontal and vertical legs of the secant triangle compare the input and output distances. The mean-value theorem gives the bound including points outside the viewport.
- [Uniform envelope](../sdk/examples/worlds/analysis/uniform-envelope.dd). Move the first crest vertically to choose an integer frequency from 1 through 10, or drag an epsilon mark on the vertical axis. The function is sin(nx)/n on [0,2π]. Its exact uniform distance from zero is 1/n. Equality with epsilon fails the strict test.
- [Moving peak](../sdk/examples/worlds/analysis/moving-peak.dd). Move the tip of a triangular function horizontally. The positive support is (0,2/n), the peak is at 1/n and the height stays one. Each fixed point eventually has value zero. Uniform convergence fails because the maximum never shrinks. The animation-free control selects indices from 2 through 20.

## Statistics

- [Variance](../sdk/examples/worlds/statistics/variance-squares.dd). Drag the last observation vertically. Every deviation is the side of the corresponding green square. The gold square has their mean area. The divisor is the population size, five.
- [Signed covariance](../sdk/examples/worlds/statistics/covariance-tilt.dd). Move an outer observation. Its antipode moves with it to keep both means fixed at zero. Rectangles sharing the origin represent products, with opposite signs in opposite-color quadrants. The lower five bars isolate the products and the dashed line is their population mean.
- [Regression](../sdk/examples/worlds/statistics/residual-projection.dd). Move the middle response. The least-squares line keeps its slope and moves with the mean. The lower right triangle represents lengths in centered response space. Its squared legs are the explained sum of squares (ESS) and residual sum of squares (RSS). Its squared hypotenuse is the total sum of squares (TSS). At exact collinearity the residual leg vanishes. The lower picture shows lengths, so crossing that point preserves the orientation of the triangle.

## Checks

Run `node checks/worlds-math.cjs` to compile and recover 30 exports and compare sampled observations with independent calculations. Use `node checks/worlds-math.cjs --browser` with the SDK Playwright Chromium environment for real pointer drags on the first control of each drawing at widths of 365 and 720 pixels. The three export formats retain editable source. The controls are user-driven, so script-free playback keeps the initial pose. The browser check samples gestures and does not guarantee label clearance in every configuration. Discrete controls snap to integer choices.
