# Composing mathematical drawings

Copy a line, change the expression or bounds and save as a .dd file. Use explicit products and powers such as `3*x^2`. The source stays in editable exports.

```text
f(x)=x^3-3*x;show(f,derivative(f));mark(extrema(f))
f(x)=(x+1)^2-2;show(simplify(f));mark(exactRoots(f))
t=drag(-1.6,1.6);f(x)=x^3-3*x;P=on(f,t);T=tangent(f,P);show(f,T.highlight,P);handle(P);labels(P)
```

A short function uses the interval [−2,2]. Choose another interval with `F=plot(x^2,-5,5)`. A named point on a plot uses its horizontal coordinate. For a circle the parameter is an angle in radians. A line uses its own direction parameter. See [exact polynomials](polynomial.md) for the supported algebra.

```text
h=drag(.8,-2.5,2.5);S=sphere(2);P=plane(z=h);C=intersect(S,P);A=on(C,.7);L=tangent(C,A);show(S.glass,P.faint,C.highlight,A,L)
t=drag(-2,2);O=dot(0,0);B=dot(1,0);Q=dot(t,1);R=solvePoint(Q,on(O,B),inside(O,1));show(O,B,R);handle(R)
```

A section at contact has one point and no tangent to the section circle. A miss clears both dependents. The planar solver chooses the feasible point nearest Q. In the second line the only adjustable value is t. Dragging R follows its sampled feasible path. See [simultaneous constraints](model-constraints.md).

```text
t=animate(0,2*pi,6s);O=dot(0,0);C=circle(O,1);P=on(C,t);V=vector(O,P);swatch(accent,teal,2,.2,solid);show(C.auxiliary,P.focus,V.accent);labels(P)
O=dot(0,0);A=dot(1,0);B=dot(1,1);X=segment(O,A);Y=segment(A,B);Z=segment(O,B);show(X.construction,Y.construction,Z.focus);sequence(draw(X),draw(Y),draw(Z))
```

Use one driver. Animated SVG runs animate from start to finish and loops. Pick matching endpoint geometry. The existing time driver and a sequence alone return along the same path. A sequence distributes draw and fade commands equally over the forward interval. Use reveal and fade directly to choose intervals. Interactive exports are manually controlled. Use labels only for requested symbols. The label solver limits offset changes to four SVG units per update and can overlap during motion. The style suffixes construction, auxiliary and focus are reusable. Define a swatch before its first use with a name, color, stroke width, fill opacity and material.

```text
box(-2,2,-2,2,-2,2,7);G=graph(.38*(x^2-y^2));H=graph(.22*x);show(G.glass,H.faint);orbitCamera(-50,60,28);paintOrder(split)
```

Choose a starting view that shows the relationship without requiring a first drag. For two crossing surfaces, reject an angle that turns one into a sliver. Look along the shared section direction with enough elevation to see both footprints. Give each section the color of its host surface and a stronger stroke than the mesh. Mark the crossing once. Check that the front stroke switches there as the crossing moves. At a boundary, a section can become visible again when it leaves the other footprint.

When one spatial view combines glass and shaded meshes without staged reveals, the compiler automatically partitions the facets within the limits below. A glass sphere in that view uses its sampled mesh for visibility. Rotate through the back and check a line crossing the surface. If a mixed partition exceeds its budget, wire, point and curve visibility still use the meshes, but fill order can be approximate. Use `paintOrder(split)` to require an error on overflow. Avoid placing two identical faces on top of each other.

For small intersecting meshes, paintOrder(split) cuts triangulated faces and sorts the pieces from the current viewpoint. It works on solid, glass and shaded surfaces without surface reveal stages. It limits each view to 2,048 input triangles, 8,192 fragments and bounded partition work. It uses the sampled facets. Coplanar overlaps have no unique order. Dense animated files may exceed the portable limit. The regular renderer remains available for large scenes.

Use `node generate-cli.cjs audit-drawing source.dd` for a sampled check. For loops use `sdk.auditDrawing(source,{loop:true})`. Check the [audit limits](audit-drawing.md). In Node, keep one `const session = sdk.createModelSession({theme:'dark'})` per drawing. Call `session.update(source,phase)` for a sampled SVG and a list of reused declarations. Changing a box invalidates geometry. A failed edit leaves the previous successful snapshot available. Use createRevision for portable final output.

## Style a construction at the point of use

```text
u=drag(.84,.12,1)
F=plot(x^2,-1.08,1.08)
A=at(F,-u)
B=at(F,u)
C=at(F,0)
swatch(pair,teal,2,0,solid)
show(F,segment(A,B).pair,plot(0,-.52,.52).pair,C.pair,A,B.focus)
handle(B)
```

A styled call inside show creates a private object. Use a named object for dependencies or handles. Here the right endpoint controls the left one. Their chord remains parallel to the tangent at the minimum.

Repeated seeks on exactly the same source reuse its fitted camera and sampled scene. Keep the session while scrubbing. A source change recomputes the presentation and reuses initial objects only if their declaration, sampling bounds, resolution and referenced objects still match. For example, changing a rim point invalidates a circle that uses it. Changing a point named P leaves a label that only uses the letter P on another point intact. The returned reused list describes initial declarations. A changing point still moves when sampling a different phase. A session retains a single successful scene. Discard it when closing the drawing.

For a glass sphere alone, the smooth circular silhouette controls hidden lines. In a split view containing multiple painted meshes, visibility follows the actual facets, including at the equator. Increase the mesh resolution when the intended comparison is close to the ideal sphere. Check the same view from below. A point between the inscribed polygon and the true circle is outside the painted mesh. An unrelated panel with a single glass sphere keeps its smooth silhouette.
