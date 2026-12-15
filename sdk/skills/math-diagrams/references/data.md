# Data and statistics

Start with `data()`, then declare one chart. Separate calls with semicolons or newlines. A blank
line or a line beginning with `#` is ignored. Arguments use JSON numbers and
double-quoted strings. Use `null` for a missing reading. A missing reading is
never plotted as zero. Keep the .dd source to edit individual readings.

```text
data()
histogram()
title("Cooldown time")
x("Cooldown", "min", 10, 40)
bins(10, 20, 30, 40)
values(12, 16, 20, 21, 28, 32, 40, null)
```

- `title("Title")` sets the SVG title.
- `x("Label", "unit", min, max)` and `y("Label", "unit", min, max)`
  declare linear scales. Use a short unit string such as `"s"`, `"°C"`, or
  `""` for dimensionless axes. Values outside the declared range produce an error.
- `histogram()` takes an x scale, `bins(edge, ...)`, and `values(value, ...)`.
  Supply edges from the x minimum to its maximum. Each bin includes its lower
  edge. Only the last bin includes its upper edge. Height is the integer
  frequency count, including with unequal-width bins.
- `paired()` takes a y scale and one `row("Subject", before, after)` per
  subject. Both columns use the same scale. Incomplete pairs keep the observed
  marker, identify missing readings, and contribute no difference.
- `scatter()` takes both scales and one `row(x, y)` per observation.
  `fit("least-squares")` adds a line and vertical residuals. The fit uses
  complete pairs and requires two distinct x values. The plot clips the line
  and residuals to the declared scales.
- `box()` takes an x scale and one
  `row("Group", minimum, q1, median, q3, maximum)` per supplied
  five-number summary. Values must be complete and ordered.
- `dots()` takes an x scale and `values(value, ...)`. Repeated values stack.
  The mean and median have separate tracks.
- `cdf()` takes an x scale and `values(value, ...)` with at least one numeric
  value. Each closed marker includes all observations at that x. The open
  marker shows the previous probability. Add `sweep(3, 1)` to move the probe
  across the domain for three seconds, hold for one second, and repeat in
  animated SVG. Movement uses SVG animation without JavaScript and the
  probability coordinate jumps discretely at observed values.

All charts support static SVG. A CDF with a sweep also supports animated SVG.
The compact module accepts up to 512 observations, 40 bins, or 12 named rows,
depending on the chart. The overall source limit is 8,192 characters. See the editable `cycle-data-*.dd` studies for complete examples.

For normalized histograms, add `density()`. Each bar has height `count / (n *
bin width)`, where `n` excludes missing observations; its total area is one,
including for unequal widths. At least one numeric observation is required.
Add `normal(mean, standardDeviation)` in density mode to overlay a normal
probability density with the supplied parameters (it is a reference, not a
fit). The standard deviation must be positive. For example:

```text
data(); histogram(); x("x", "", -3, 3); bins(-3, -1, 0, 1, 3)
values(-2, -0.5, 0, 0.4, 2, null); density(); normal(0, 1)
```

For a scatter plot with `fit("least-squares")`, add `equation()` to display
its fitted intercept and slope rounded to two decimal places. The underlying
fit and residuals retain full precision.

### Visible annotations

By default the drawing retains authored axis captions and row names. Use
`title("Sample")` for a visible title, `ticks()` for numerical scales, or
`details()` for scales and the full chart-specific annotations, including
missing counts, the fit legend or dot-plot summaries where applicable.
These choices leave the sampled observations unchanged. Use `equation()`
with a fitted scatter plot to request the fitted equation.
