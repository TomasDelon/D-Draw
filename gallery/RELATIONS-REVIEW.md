# Four linked constructions

Use [Relations.html](../output/gallery/Relations.html) after building with `node gallery/publish.cjs --relations`. These are author checks. The page contains no explanatory captions. Before revealing the source, ask a reader to identify what moves, predict one change and describe the boundary case. Keep their response separate from these expectations.

## [Eigenvectors](studies/relations/eigen.dd)

Drag the teal image of the first basis vector to the right. Can the gold image reverse direction while remaining on the same axis?

- Follow the tips of v₁, v₂ and their images. The dashed grid is the input. The blue grid and both images use the same diagonal map with entries 1+u and 1−u. Opposite directions on a line are still collinear.
- At u=0 the grids agree. At u=1 the image is a line and the second vector maps to zero. A zero vector has no direction. The gold arrow vanishes, and its symbol stays anchored to the origin. Past this position the gold arrow points down and the orientation reverses.
- A temporary overlap during the crossing is acceptable. A residual arrowhead or a control that stops short of the crossing is a failure.

## [Uniform continuity](studies/relations/uniform.dd)

Hold one abscissa fixed and move the other. Does a single input tolerance work throughout the displayed domain?

- The independent controls are x and y. Vertical projections locate their graph points. Horizontal projections locate f(x) and f(y). The marks x−δ, x+δ and f(x)−ε, f(x)+ε belong on the axes.
- Here f(x)=0.4+x²/8 on [0,4], with ε=δ=1. The absolute difference of the function values is |x−y|(x+y)/8, bounded by |x−y|. The open input condition is sufficient throughout that domain. At equality the antecedent is false. Do not infer the output must lie outside the band.
- Test coincidence, the two domain ends, and separations just below, equal to and just above one. The example illustrates one tolerance pair. It does not by itself prove the universal statement.

## [Volume over a disk](studies/relations/volume.dd)

Change the radius on the left. What happens to the footprint and the boundary height on the right?

- The radius r drives the plane region D and the base of the solid. The surface z=2.5−0.32(x²+y²) determines the wall height h. The rim height decreases as the radius grows. The enclosed volume increases throughout the offered range because the newly included heights are positive.
- Test r=0.35 and r=2. The wall must meet both rims. Turning the camera cannot rotate the flat domain or change the radius. The sampled mesh approximates the analytic volume πr²(2.5−0.16r²). See [the numerical checks](test-relations.cjs) for the tolerance.

## [Gaussian convolution](studies/relations/product.dd)

Slide the center of the shifted Gaussian. Which horizontal coordinate selects the convolution value and which variable is integrated?

- x is the shift. Both functions in the upper row and the filled product in the middle use t. The lower point is at abscissa x and ordinate h(x) relative to its own baseline. The product peak occurs at 2x/3, generally distinct from x.
- Compare x=0 and equal positive and negative shifts. The filled area is largest at zero and is even in x. Check that the fill meets the curve on both sides. The displayed integration window truncates tiny tails. The lower curve uses the full-line integral.
