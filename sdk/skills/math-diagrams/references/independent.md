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

Use exactly two leading parameter declarations and bind a different visible point to each. Choose names distinct from expression functions. Use one view with planar dot, polarPoint, segment and vector objects. The portable evaluator supports arithmetic with finite results throughout the rectangle of parameter values. It cannot certify continuity. Fitting samples a 25 by 25 grid. Extremely oscillatory tracks can leave that box. Pointer inversion searches the current one-dimensional track and refines the nearest sample. Avoid folded tracks with ambiguous projections and coincident handles.

The static file uses both initial values. Script-free playback runs both ranges in sync and returns. Its duration comes from the first parameter. A single video timeline cannot preserve independently chosen drag histories.

In flat views with an explicit handle, dragging a dependent mark leaves the driver unchanged. A drag on the handle follows its bound track. With two controls, hovering the figure reveals both targets and pressing a target isolates that control until release. In a timeline without a handle, horizontal scrubbing remains available.
