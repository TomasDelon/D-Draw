# Composing scientific figures

Use ASCII powers such as `x^2`, explicit multiplication and earlier definitions. Write paint declarations first, followed by numeric parameters, then functions, then the drawing. Parameters substitute a number at compile time. Function arguments are parenthesized before the plot or surface parser evaluates them. Functions are nonrecursive and accept one or two single-letter variables.

```text
param(a,2);f(x)=a*x^2;fn(f(x)).tangent(1)
f(x,y)=(x^2-y^2)/2;tangentPlane(f(x,y),-2,2,-2,2,1,1,45)
f(x)=2*cos(x);g(x)=2*sin(x);frenet(f(t),g(t),t,0,2*pi,0)
```

## Directed edges and feasible controls

Use the slider itself as the vertex in every dependent object. The three following squares face outwards because the vertices are counterclockwise.

```text
A=(0,0);B=(3,0);L=(0,1).hide;H=(0,6).hide
C=slide(L,H,.6)
triangle(A,B,C)
square(A,B).fill
square(B,C).secondary.fill
square(C,A).tertiary.fill
```

For a 5-unit vertical leg, change .6 to .8. When a point can only move within a region, start it at a feasible position. The example below keeps P in the upper half of an annulus. Replace the first two restrictions with `distanceBand(P,O,2,5)` for the same bounds. The half-plane uses ax+by ≥ k. Centers are fixed. Restricted controls support direct manipulation. Scheduling their travel requires a separate feasible path.

```text
O=(0,0);P=drag(3,1,-6,6,-6,6)
outside(P,O,2);inside(P,O,5);halfplane(P,0,1,0)
circle(O,2);segment(O,P)
```

## Paint

Apply named styles to a palette role. Child styles inherit earlier assignments. A paint declaration overrides individual properties. Assign distinct roles to objects with different finishes. Fill applies to polygons, circles and ellipses. Opacity controls the interior. Use gradients to suggest depth, and use an explicit quantity scale for data. Do not encode measurements by decorative gradients.

```text
style(glass,fill=linear(blue,gold),opacity=.32,width=2,join=round)
style(warm,glass,fill=radial(gold,red),dash=4:2)
paint(primary,glass);paint(secondary,warm,width=3,cap=square)
A=(0,0);B=(3,0);C=drag(1,3)
triangle(A,B,C);circle(A,1).secondary;move(C,2,2)
```

Color values accept palette names and six-digit hex. Use stroke, fill, opacity, width, dash, cap or join. Round joins change painted corners while preserving vertices. Geometry, hit tests and label anchors stay in the original coordinates.

## Scheduled motion

Normalized intervals can overlap. Use linear or smooth easing and once() to hold the conclusion. Omit both during and once for traditional looping motion. A delay or gap between intervals holds the current position.

```text
A=(0,0);B=(4,0);P=slide(A,B,0);Q=on(A,2,0)
segment(A,P);vector(A,Q)
move(P,1);swing(Q,90)
during(P,0,.5,linear);during(Q,.25,.75,smooth);once();time(4)
```

Use `triangle(A,B,C).fill.rounded` or `polygon(A,B,C,D).rounded` for visibly trimmed corners. The outline uses six chords per quadratic bend and trims at most eight SVG units or one quarter of each adjacent edge. The vertex coordinates and handles stay exact. Use a round stroke join alone for a precise corner.

For a slope display write `tangent([0,0,.5],1);domain(-2,2);axes();read(x,slope)`. Keep the letter x in the readout when changing the initial coordinate. Curve studies already include axes. To hide a marker use `hide(B)` or `B.hide`. A final semicolon is optional.

Use `paint(primary,fill=scale(50,0,100,blue,gold),opacity=.6)` for a measured value on a fixed domain. It produces one solid color by interpolating the two sRGB endpoints channel by channel. Out-of-range values are rejected. The mapping is computed when compiling. Supply a legend separately when readers need the numeric scale. Linear and radial gradients vary across the shape for illustration.

Use `symbol(P,x_1^2/y^-3,above)` to stack a fraction with an index and signed powers. This small label grammar supports one index and one power per term. The expression parser evaluates `-2^2` as −4, `(-2)^2` as 4 and `2^-2` as 0.25.

## Overlay curves and fields

```text
slopes(x-y,-3,3,-2.4,2.4,13,9)
plot(x-1+exp(-x),-1,3)
plot(x-1+2*exp(-x),-.5,3).secondary
axes()
```

Use `plot(f(x),lo,hi)` or `plot(X(t),Y(t),lo,hi)`. For example, `plot(cos(t),sin(t)/2,0,2*pi)` traces an ellipse. Write `sinc(x)` for the continuous function sin(x)/x extended to 1 at zero. A literal quotient still has a hole. Each plot uses 257 samples. Split paths at singularities. The sampler rejects detected poles and undefined coordinates and can miss fine structure.

`field(y,-x,-4,4,-2,2,9,5)` draws normalized arrows. `slopes(x-y,-3,3,-2,2,13,9)` draws unoriented slope elements. Bounds come first, followed by the two sample counts. Use up to 256 grid positions and four longer paths per drawing. Zero vectors and undefined samples are omitted.

Fixed coordinates accept arithmetic. Use `P=(sqrt(2),0).hide;note(P,√2,left)` for an annotation without a dot. A note remains visible on a hidden anchor. Use `symbol(P,x_0)` when hiding P should also hide its symbol. Short equations such as `x=a` and individual Greek letters are supported.

## Style precedence

`style(base,fill=blue,opacity=.25,width=2);style(accent,base,fill=gold,width=3);paint(primary,base);paint(secondary,accent,width=4)` defines two roles. With `T=triangle(A,B,C);circle(A,1);style(T,secondary)`, only the triangle takes the secondary paint. It inherits opacity, replaces the fill and uses the final width of four. Roles select by palette stroke, so give the two roles distinct colors.

## Mathematical annotations

Prefix a drawing with `math(.5,.08,"A=[[2,0],[0,1/2]]")`. The two coordinates are fractions of the viewport. This caption stays fixed. Use `symbol(P,x_1)` to follow a point. Use `^` for powers and braces for compound operands as in `{x^2+1}/{x+1}`. The renderer handles 2 by 2 matrices, fractions, and scripts. It does not evaluate formulas or check them against the drawing.

For a normal density with numbered horizontal ticks use `gaussian(0,1).ticks().details()`. The horizontal spacing is one standard deviation.

## Motion with shared parameters

```text
sweep3(.5,2,3)
P=(0,1/sqrt(t),0)
mark(P)
path(cos(u),sin(u)/sqrt(t),0,0,2*pi)
field(2*x,2*t*y,-1,1,-1,1,7,7)
```

Here t changes with time or dragging. Each path uses u as its own parameter. The ellipse and vector field use the same coefficient. Use `band(u^2,t,0,1)` to shade between functions, `guide(A,B)` for a dashed segment and `tag(P,x=a)` with a final `.details()` for an equation label. Use up to six layers. Each curve uses 128 segments. Split at poles and keep each branch in its domain. The checks are numerical and may miss a singularity between samples.

For editable sources see `examples/verification/scientific150.json`. Every entry contains a first source and at least one change. The compiler does not need the file to draw a figure.

## Nearest sites and centroid updates

```
model()
u=parameter(.2,-1,1)
S=sites(-1,0,0,1,1,0,0,-1)
P=dot(u,.2)
K=neighbors(S,P,2)
show(S.ink,K.construction,tag(P,q,0,-.22).focus,P.focus)
handle(P)
```

`neighbors(S,P,k)` orders sites by Euclidean distance, retaining source order at ties. Its radius is the distance to the kth point. More than k points may lie on or inside the circle when distances tie.

`cluster(S,n,j,A,B,...)` shows center j and spokes to its assigned sites after n Lloyd updates from 2–16 planar seeds. Indices start at zero. Ties use the first center. Empty clusters retain their center. Use at most 32 updates. The product of sites, seeds and assignment passes must fit 131072. To compare clusters, use the same seeds and iteration for each index.

`circle(O,H)` uses the distance from the planar center O to a separate rim point H. A numeric radius remains valid.

## Labels that follow the camera

Use `N=screenTag(P,n,18,-16)` and include `N` in `show(...)` to keep a short MathJax symbol 18 SVG units right and 16 above the projected point P. This works for spatial and planar points. Positive offsets go right and down. Both offsets must stay within ±100. The offset stays fixed during orbit, so check the label against other objects at several camera angles. Use `tag(P,n,dx,dy)` for offsets in planar model coordinates.

## Derived values and finite states

Use lowercase names for numeric bindings and uppercase names for geometry. Put the driver first. Derive values before drawing. Only the compiled geometric states enter interactive SVG.

```
model()
n=steps(2,0,4)
data=list(2,4,1,3)
s=calc(0)
idx=calc(0)
advance(n,set(s,s+item(data,idx)),set(idx,idx+1))
each(i,data,v_i=calc(item(data,i)),Cell_i=dot(i+.5,0))
Mid=dot(n/2,0)
P=dot(n,-.38)
swatch(tint,teal,1.6,.15,solid)
show(each(i,data,block(Cell_i,1,.48).auxiliary),block(Mid,n,.48).tint,each(i,data,integerTag(Cell_i,v_i,0,0).ink),
 P.focus,screenTag(P,S,-13,22).focus,integerTag(P,s,.09,-.13).ink)
handle(P)
```

All updates in a round read the previous state. Use swap(data,i,j) for an exchange. Lists hold 1 to 128 numbers. Indices start at zero. Use size(data), total(data), floor, ceil, least(a,b), greatest(a,b), equal(a,b), less(a,b) and lazy choose(condition,yes,no) inside calc or updates. Up to 256 rounds, 16 simultaneous updates and 48 bindings. Use integerTag for changing integers within ±9999 with steps. A tag names a fixed symbol.

```
model()
u=parameter(2,1,4)
a=root(x^2-u,0,3)
P=dot(a,u)
F=plot(x^2,0,2.1)
A=dot(0,u)
B=dot(a,0)
Name=screenTag(P,P,20,0)
show(F.ink,segment(A,P).auxiliary,segment(B,P).auxiliary,
 A.construction,B.focus,P.focus,Name.ink,screenTag(A,u,-20,0).construction,screenTag(B,a,0,20).focus)
handle(P)
```

Use a continuous function with one sign change. The compiler samples 32 subintervals before bisection. Multiple sampled zeros or sign changes produce ROOT_AMBIGUOUS. Narrow the interval to isolate one root. A missing bracket or excessive residual produces ROOT_BRACKET. This bounded check can miss nearby roots and tangencies between samples and cannot certify continuity. Use fan(O,U) to close a single sampled planar path U to a point O. The polygon follows the sampled vertices.

For independent discrete inputs, start with steps or choice and follow it with up to two choice(start,lo,hi) declarations. Use handle(P,n) and handle(Q,k) for distinct visible points. Keep the product of the axis sizes within 512. Playback sweeps the first axis with others at their starting values. Left and right change the first, up and down the second, Shift and arrows the third. Home restores the start.


For two independent discrete points, mark each row of legal positions. Label the points directly and leave the guides fixed while the segment moves.

```
model()
n=steps(1,0,4)
k=choice(3,0,4)
P=dot(n,0)
Q=dot(k,2)
Row=sites(0,0,1,0,2,0,3,0,4,0)
Other=sites(0,2,1,2,2,2,3,2,4,2)
show(Row.auxiliary,Other.auxiliary,segment(P,Q).ink,
 P.focus,Q.construction,screenTag(P,n,0,20).focus,screenTag(Q,k,0,-20).construction)
handle(P,n)
handle(Q,k)
```

### Check the first reading

- Keep the selected count, list index and accumulated value separate. Never use a partial sum as an index. Start an empty prefix at zero. Show its movable boundary even when the highlighted block has zero width. A custom style such as `.tint` needs its own `swatch` declaration.
- Declare lists and generated points before `show`. Inside `show`, repeat references to the declared points. Use a separate handle per control. Bind each to a point that actually moves with it.
- When changing a domain or shortening a list, check the rendered glyph bounds at both ends. A world offset of 0.2 can disappear on a tall graph or push a letter outside a short row. Use screen offsets for endpoint letters and keep enough space for the glyph itself.

- A lone running total hides the summands. In the first example the tinted prefix contains exactly the terms included in S. At zero steps the tint disappears and the list stays visible.
- A small model offset can put a letter on top of a point on a steep curve. The second example uses a fixed screen offset for P. Check the first and last positions as well as the initial view.
- Start an exchange before the first swap. In linked views, follow each item by identity. Color fixed to a slot can make extraction look like insertion. Test equal values.
- When the tolerance controls a threshold, keep the derived threshold in ordinary ink. Compare the displayed envelope with both extrema. An interval centered at zero can miss a valid asymmetric tail. Give coincident selections separate offsets without moving their mathematical points.
- Use the same time symbol at both arcs for equal durations. Sharing a color alone can mean either a common quantity or a common object type.

## Local marks and boundaries

Use `fan(O,U)` to close one planar path U to a point O. Draw U again for an outline that follows the exact same samples. Keep the path ordered and avoid self-intersections. Use `disk(O,r)` for a filled circular region and `trimEnds(A,B,r)` to stop a segment at two equal circular boundaries. The trimmed segment disappears when the disks touch or overlap.

Use `arcArrow(O,r,start,sweep)` for a directed turn in radians. A negative sweep runs clockwise. A zero sweep has no head. Use `integerTag(P,value,dx,dy,visible)` to omit a changing integer when the underlying index is undefined. The final argument is optional and zero hides the mark. Use short symbols beside the geometry. Keep derived thresholds locked and let the reader choose the tolerance.

## Repeating marks for an editable list

Use an explicit `model()` for list-driven layouts. Keep the list as the single source of positions and values. The length is known during compilation, even when elements exchange places.

```text
model()
n=steps(1,0,size(data)-1)
data=list(8,5,3,2)
order=indices(data)
pos=calc(0)
advance(n,let(next,pos+1),swap(data,pos,next),swap(order,pos,next),set(pos,next))
each(i,data,v_i=calc(item(data,i)),Cell_i=dot(i,0))
P=dot(pos,-.45)
show(each(i,data,integerTag(Cell_i,v_i,0,0).ink),P.focus)
handle(P)
```

The example moves the first item across its neighbors. `indices(data)` gives each original item a stable zero-based identity. Exchange identities with the same indices as values. Check the identity order with equal keys before claiming that a sort is stable.

- `each(i,data,...)` repeats declarations once per entry. Inside `show`, it repeats marks. `Cell_i` becomes `Cell_0`, `Cell_1` and so on. The index must be fresh. A literal symbol in `tag` stays literal.
- The expansion is flat and bounded to 192 repeated terms. The model accepts 96 objects, including at most 32 operations outside the lightweight mark set. The 8192-character expanded source, 48 value bindings and vertex limits can bind earlier.
- `size(data)` in a step or choice bound can refer to a list declared below it. Use `floor`, `ceil`, `least` and `greatest` for integer bounds. For a singleton, make sure the control still has distinct bounds or omit it.
- `let(name,expression)` at the start of an `advance` round reads the prior state and earlier local names. Its binding expires after the round. One round allows up to 16 local bindings and updates combined. Guard an absent child with `choose` before using `item`. Multiplying an invalid access by zero still evaluates it.

### Editable state and selections

Choose a quantity the reader can change. Identify what must follow it before drawing anything. For example, show how one write changes a sequence while preserving the other entries.

```text
model()
n=steps(1,0,3)
data=list(2,1,3)
k=calc(0)
advance(n,put(data,k,0),set(k,k+1))
each(i,data,v_i=calc(item(data,i)),P_i=dot(i,v_i))
H=dot(n,-.4)
show(each(i,data,P_i,integerTag(P_i,v_i,0,.2)),H.focus)
handle(H)
```

- A round reads the prior state. Write each target once. Use `put(data,index,value)` for one slot and `replace(data,old,new)` for every matching entry. Check `find(data,value)` for −1 before indexing. It returns the first matching index. `orderBy(data)` lists indices by ascending value, keeping equal entries in input order.
- Use `ensure(less(low,high))` to reject unsupported edits. Test a boundary, a tie and a change of order. An authored list of answers can conceal an incorrect rule.
- `pickPoint(k,A,B,C)` selects a zero-based point from the combined point lists. `meanPoint(K)` averages the points, useful when a supporting line meets a whole edge. A centroid need not belong to a nonconvex set.
- `interval(A,B,.08,closed)` includes both endpoints. Use `fr` or `us` for open intervals. The endpoint treatment should agree with the actual comparison.
- Define `cmp=calc(1+less(b,a)-less(a,b))` and use `symbolTag(P,cmp,0,.3,lessSign,equalSign,moreSign)` for the live comparison of a with b. Keep the two operands visible next to it.
- `symbolTag(P,k,0,.2,A,B,C)` selects a literal single letter or short integer by index. The palette has at most 32 entries. For a changing numeric value use `integerTag`.

### Discrete events and shared values

When two diagrams have the same silhouette, hide their titles and identify what would distinguish the mechanisms. If the answer depends on the title, expose the missing quantity using the existing drawing operations.

- An equality join needs row identities and key values. Draw one connection for each pair of equal keys. Two matching rows on each side give four connections. Changing one key must remove exactly its incident matches.
- For interleaved writes, derive each value from the most recent read of that worker. Put the read and write values at their events. Compare against a serial schedule with the same inputs. Drawing two parallel bars alone leaves the lost update invisible.
- On a shared time axis, direct a read from storage to a worker and a write back to storage. Moving the read across another write must change the value it sees. Use separate time lanes when two operations overlap.
- For logical clocks, advance past the greater of the send timestamp and the last local time at the receiver. The next local event follows the updated value. Derive the numbers with `greatest` and `integerTag` so editing the send time also updates the receiver. Do not equate spatial separation with elapsed physical time.

Before extending a batch, check the opening position, every discrete alternative and an edited source. Pinch near the control before dragging. On a large viewport, a discrete change may require crossing half the span to the next position. A fixed pixel displacement is an unreliable test of a discrete control.

For a reversible process, keep the tail and tip of each direction arrow on the same physical edge in both states. Check the signed quantity separately. Correct enclosed area did not catch a reversed arrow extending past a corner of the pressure–volume cycle.

### Reading a drafting diagnostic

For `show(coil(A,Missing,5,.1))`, resolve the second endpoint before changing the spring. For `show(interval(A,B,.1,bad))`, the fourth argument must be `fr`, `us` or `closed`. Choose it from the mathematical endpoint condition and the requested notation. A convention error is independent of the two anchor points. The same rules apply to named objects and inline calls. A block can take a fourth argument for rotation, while the fifth argument of `tag` or `integerTag` controls visibility.

### Neighboring indices

Use `tag(P,S_n+1,0,-.2)` for a single-letter symbol with an indexed offset. The whole suffix after the underscore is typeset as a subscript. Its form is a letter followed by plus or minus and one or two digits. This is a fixed symbol, independent of any parameter named n. The same notation works in `screenTag`.

For consecutive finite sums, keep the same scale as the steps shrink. Give the two indices distinct vertical positions and connect each label to its actual abscissa. Check the last step. A vanishingly small remainder still occupies positive area, so move the symbol outside the strip if it no longer fits. For an alternating series, indicate which partial sum precedes the other and keep the limiting value distinct.

### Framing a moving label

Add `fitMarks()` once to a planar model if a world-space label reaches beyond the geometry. The compiler includes sampled label anchors when fitting the view. It holds that view during motion. For a fixed distance in screen units, use `screenTag` instead. Check the actual glyphs at both extremes. The fit includes anchors and cannot guarantee clearance for long text, screen offsets or unsampled extrema.

Two continuous parameters normally sweep in phase during playback. When this makes two independent quantities coincide for the entire animation, add `reverse(b)` using the second parameter's name. This changes timeline sampling only. The interactive drawing keeps both authored starting values and both handles.

```
model()
a=parameter(1,0,4)
b=parameter(3,0,4)
P=dot(a,0)
Q=dot(b,1)
show(segment(P,Q).ink,P.focus,Q.construction,tag(Q,q,0,.25).construction)
handle(P,a)
handle(Q,b)
reverse(b)
fitMarks()
```
