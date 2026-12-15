# Two independent controls

```text
model()
a=parameter(0,-pi/2,pi/2)
r=parameter(2,1,3)
O=dot(0,0)
P=polarPoint(O,r,a)
Q=polarPoint(O,4,a)
V=vector(O,P)
L=segment(P,Q)
show(L,V,O,P,Q)
handle(Q,a)
handle(P,r)
```

Drag Q around the outer arc to change the angle. Drag P along the current direction to change the radius. Use left and right for the first parameter, down and up for the second, Shift for smaller changes and Home for the authored state. Each gesture edits only the bound parameter. All dependent coordinates are evaluated from the same expressions.

Use exactly two leading parameter declarations and bind a different visible point to each. Choose names distinct from expression functions. Use one planar view. Combine dot, polarPoint, segment and vector with a fixed plot, block, push, interval and tag. Use named points as anchors. A plot must be independent of both drivers. Use four arguments for each tag. The live compiler keeps fixed curve samples and projects moving anchors with both controls. The portable evaluator supports arithmetic with finite results throughout the rectangle of parameter values. It cannot certify continuity. Fitting samples a 25 by 25 grid. Extremely oscillatory tracks can leave that box. Pointer inversion searches the current one-dimensional track and refines the nearest sample. Avoid folded tracks with ambiguous projections and coincident handles.

The static file uses both initial values. Script-free playback runs both ranges in sync and returns. Its duration comes from the first parameter. A single video timeline cannot preserve independently chosen drag histories.

In flat views with an explicit handle, dragging a dependent mark leaves the driver unchanged. A drag on the handle follows its bound track. With two controls, hovering the figure reveals both targets and pressing a target isolates that control until release. In a timeline without a handle, horizontal scrubbing remains available.


## Independent input and image points

```text
model()
a=parameter(1,0,4)
b=parameter(1.7,0,4)
F=plot(.4+x^2/8,0,4)
X=dot(a,0)
Y=dot(b,0)
P=dot(a,.4+a^2/8)
Q=dot(b,.4+b^2/8)
show(F,segment(X,P),segment(Y,Q),P,Q,X,Y,tag(X,x,0,-.18),tag(Y,y,0,-.18))
handle(X,a)
handle(Y,b)
```

For uniform continuity, compare a fixed output tolerance with the same input tolerance everywhere. On the interval [0,4], the slope of this function lies between 0 and 1, so delta may equal epsilon. Test pairs on either side of the strict bound. A sample animation that moves both inputs together cannot establish this property.

Use `interval(L,R,.075)` for a French open interval with outward brackets. The third argument is the bracket half-height in model coordinates. An optional fourth argument selects outward brackets (fr) or parentheses (us), as in `interval(L,R,.075,us)`. Both exclude the endpoints. A coincident pair gives the empty interval. Use `tag(U,f(x),-.35,0)` next to the projection on the vertical axis.

## Distinguish the quantities before adding symbols

An area can look like the intersection of two sets even when its height is
a product. If the outlines suggest a different operation, separate factors,
pointwise product and accumulated value into aligned plots. Check a crossing
with both heights strictly between zero and one. Verify the filled boundary
against the product and its integral against the linked point.

Use short local MathJax tags such as `ell_1`, `x-delta`, `f(x)+epsilon`,
`g(x-t)`, `f(t)g(x-t)` and `d_1^2`. A squared deviation belongs inside
its square. The distance itself belongs on the side. Use a single-letter
base with an optional one-character index and a single digit for powers.

Choose bounds that include the change of regime. Examples include a
moving observation crossing the median, a force reaching either support,
a point entering a hull and a source coming to rest. Check both endpoints
and at least one value on each side of the change. Compare against an
independent property such as sorted rank, torque balance or shared flux.
A change of topology may be abrupt. A label offset must remain continuous.
