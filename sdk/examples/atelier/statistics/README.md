# Two experiments with paired data

Open each interactive SVG in a browser. Drag a gold point and press Home to restore the starting view.

## [Covariance as signed area](signed-covariance.dd)

Every rectangle joins a data point to the white diamond at the two means. Its area counts positively when both coordinates are above their means or both are below. Otherwise it counts negatively or vanishes if either coordinate equals its mean. Read the six signed areas as bars at the same horizontal positions. The gold dashed line averages all six, giving the population covariance.

Move the rightmost point down. Its own rectangle vanishes at height 5.2. Keep going to height 4 to balance the signed areas. Try changing the first height in `Y` from 3 to 4. Where do they balance now?

## [The least-squares line](least-squares.dd)

The two plots show the same eight observations. The blue squares measure squared vertical distances to the mean and sum to the total sum of squares (TSS). The gold squares measure squared vertical errors from a line through the means and sum to the residual sum of squares (RSS). Count overlapping parts once per square.

Drag the gold endpoint vertically or the point on the parabola horizontally. The two sums agree at slopes 0 and 4/3. Halfway between them, the moving line covers the dashed line and the residual sum reaches its minimum. Change the second height in `Y` from 5.5 to 5.75 and look for the new minimum.

From the D Draw root, run `node checks/atelier-statistics.cjs --browser` for the numerical checks, offline gestures and resets. Use `sdk.compileProgram(source)(0,{h:4})` for the covariance experiment or `sdk.compileProgram(source)(0,{b:2/3})` for the fit.
