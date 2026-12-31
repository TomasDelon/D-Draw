# Composing illustrated objects

Use `scene(width,height,seconds)` for artwork that depends on a clock and local attachment points. Use `model()` for numerical models and world-space constructions. A scene has its own screen coordinates with y increasing downwards. Rotations use degrees and trigonometry uses radians. The scene interpreter accepts a bounded expression language. It does not run authored scripts.

From the SDK directory, inspect `node generate-cli.cjs assets` or `node generate-cli.cjs assets candle flame`. The same descriptions, signatures, placement advice and anchor names are available through `listAssets()`. Load only the objects needed. Keep the palette, timing and relationships in the editable drawing.

```text
scene(320,300,5)
load(candle,flame)
wind=drag(0,-50,50)
C=candle(160,218,.8,#ffb255,#ffda91,#fff1d2,0)
handle(wind,x)
F=flame(C.wick.x,C.wick.y,.8,wind,t,.8,#ff8c35,#ffb448,#ffcf63,#fff2a1,0)
end()
wick(C.wick.x,C.wick.y,.8)
```

- Write one statement per line. End every block with `end()`. An `asset(name,x,y,k)` block defines a reusable constructor with explicit parameters. Bind a named instance and use its exported points as anchors. Apply the same transform to an anchor and its artwork when composing local coordinates. A group transforms its artwork only.
- Draw in paint order. Use `group(x,y,angle,scale,opacity)` to fade overlapping parts together. A sixth argument accepts a named `mask()`. Wrap clipped artwork in `crop(clipName)` after defining a `clip()` block. Use `S=symbol()` for repeated identical shapes and `stamp(S,x,y,angle,scale,opacity)` for individual instances.
- Use `circle(x,y,r,fill)`, `rect(x,y,w,h,fill)` or `ellipse(x,y,rx,ry,fill)`. Append stroke, width and opacity in order. Paths take paint first, as in `path(none,#90a5bb,1.4,1,M(0,0),L(12,8))`. Commands include M, L, Q, C and Z. Define arrowheads with `marker(w,h,refX,refY)` and apply with `stroke(round,miter,head)`. Use `label(A,x,y,size,color)` for local MathJax marks. The prebuilt upright formulas are listed in [formulas.json](../../../examples/assets/formulas.json).
- Use RGB hex colors, `none`, or a gradient such as `radial(.5,.5,.5,stop(0,#fffacd,1),stop(1,#fe9020,0))`. Linear gradients take four endpoint coordinates followed by stops. Paint a glow behind a source. To tint a receiver instead, use `L=light(P,80,#ffdd88,energy)` and `lit(#83919b,Q,L)`. Falloff is a smooth illustration, without shadow casting or physical radiometry.
- Drive geometry, color and opacity from the same clock `t` in seconds. Use `ease(start,end,t)`, `mix(a,b,u)`, `tint(a,b,u)`, `fade(t,inStart,inEnd,outStart,outEnd)` and `loopSin(frequency,t)`. Playback loops unless `once()` is present. Set `poster(seconds)` for the still and reduced-motion pose and `start(seconds)` for live playback. Animated SVG samples at approximately 24 Hz, with at most 900 frames and a separate computation budget.
- Put a visible object inside `handle(variable,x)` or `handle(variable,y)` for direct manipulation. Drag uses root coordinates. Home restores inputs. Use `observe(name,value)` for checks without adding visible readouts.
- In `items=each(i,12)`, i starts at zero. Compute an arrival per instance with `hit=inside(P,disk(Q,16))` or `bounds(Q,width,height)`. Use `sum(items.hit)` or `item(items.hit,0)` downstream. These are current values, with no remembered collision history. Test before, during and after contact, seek backwards, then edit the receiver. Repeat blocks allow up to 256 copies within the scene expansion budget.

See [fire](../../../examples/scenes/fire.dd), [salts](../../../examples/scenes/salts.dd), [network delivery](../../../examples/scenes/relay.dd) and [optical focus](../../../examples/scenes/focus.dd). For a new asset, author its D Draw source and catalog entry in [assets](../../../examples/assets/), run `node sdk/scripts/scene-library.mjs` from the repository root and rebuild Studio. Keep scene-specific logic out of the compiler.

## Use the active palette

Bind `P=palette()` at scene level to read `P.paper`, `P.ink`, `P.primary`,
`P.secondary`, `P.tertiary`, `P.quaternary`, `P.muted`, `P.grid` or `P.warning`.
Each field is a color constant from the selected theme and profile. It can
drive a stroke, a gradient stop, a label, an asset argument or a tint.
Literal RGB colors stay fixed. Use them for materials whose color is part of
the subject. Choose roles for annotations that need to follow the page.

```text
scene(320,180,4)
P=palette()
x=drag(160,40,280)
handle(x,x)
  circle(x,90,35,tint(P.paper,P.primary,.22),P.primary,2)
  label(A,x,90,22,P.ink)
end()
```

## Liquid materials and containment

Use `load(water,level)` and `W=water()`. Apply `W.body` to an occupied path, `W.surface` to a free surface and `W.bead` to a drop. The material contains no vessel, motion or physics. Draw no decorative vertical glass streaks.

For a horizontal fill, define a clip from the vessel interior. With screen y increasing downwards, keep the top at or above the bottom. The upper edge may be `none`. For example:

```text
scene(240,180,4)
load(water,level)
W=water()
R=clip()
ellipse(120,90,80,65,#ffffff)
end()
level(R,W.body,W.surface,40,200,76,155)
ellipse(120,90,80,65,none,#b7cbd4,2)
```

See the [flask](../../../examples/scenes/flask.dd) for direct manipulation and the [channel](../../../examples/scenes/island.dd) for an excluded obstacle. In a full pipe or a sealed press, paint the occupied path directly and omit the interface stroke. A prescribed level does not conserve volume in an arbitrary vessel.

## Sampled outlines, weighted motion and direct time control

- `P=samples(i,101)` runs a block of named expressions with i from 0 to 100. Close with `end()`. Keep drawing statements outside the block. Each column holds one value per index. The limits are 1,024 entries per series and 8,192 sample statements after expansion, independent of the 256-copy artwork limit.
- In a path, `trace(P.x,P.y)` starts at the first pair and joins successive pairs. If a path is already open it continues the path. Use `reverse(P.x,P.y)` to traverse the other boundary of a strip backwards. Share columns with the stroke, fill and clip. The path command `l(dx,dy)` takes relative coordinates.
- `M=measure(P.weight)` accumulates strictly positive finite constant cell weights once. `locate(M,fraction)` maps a fraction in [0,1] to a fractional cell index from zero to the cell count. Scale it by the cell width and add the origin. See [flow](../../../examples/scenes/flow.dd). A flat duct uses gap, while a circular pipe uses cross-sectional area.
- Wrap a moving object in `scrub(y,travel)` when its position equals the initial position plus signed travel times `(1-cos(2*pi*t/duration))/2`. Supply the full signed displacement over the first half-period in root units. Dragging pauses playback and inverts that motion on the active half-cycle. Release resumes from that phase. This mode requires a looping scene without independent drag variables. See [press](../../../examples/scenes/press.dd) for two linked targets. Use ordinary handles for user-selected conditions.
- `mark(key,x,y,size,color)` places an exact prebuilt MathJax outline from [marks.json](../../../examples/assets/marks.json). Add typesetting data there and rebuild the asset library when a new exact mark is needed. Use `dash(on,off)` around construction strokes. `roundRect(x,y,width,height,radius,fill)` uses the same optional stroke and opacity arguments as a rectangle.

## Measured paths and projected layers

Keep the law, initial values and choice of highlighted objects in the source. Start with one free coordinate and an independent invariant. Use a scene when direct screen placement or compositing matters. Use a model for general intersections or named solids.

```text
scene(400,300,6.28318530718)
camera(.3,.2,90,0,0,0)
T=solve(z,0,-x,0,0,1,0,2*pi,400)
P=project(at(T,t))
path(none,#83dacc,2,1,slice(T,t-.6,t))
circle(P.x,P.y,5,#edfcff)
```

- The camera takes yaw and pitch in radians, positive scale and a world center. Projection is orthographic. Drag the background to orbit. Press Home to restore the pose. Use Space to pause. The pinned initial conditions travel with the SVG. Changing a camera leaves the solution unchanged.
- `solve(dx,dy,dz,x0,y0,z0,start,end,steps)` uses the SDK's three-variable integrator at compile time. The three expressions use x, y, z and t. Other arguments are constant expressions. Each solution has at most 10,000 intervals. A stopped integration fails compilation. `at(T,time)` returns interpolated world x, y, z. Both ends clamp. `project(P)` and `project(x,y,z)` yield screen x, y and camera depth z. A path command `slice(T,from,to)` follows the sample order. A reversed slice or a window longer than 256 sample intervals fails. Use `solve(1,0,2*x,0,0,0,0,2,200)` to check a parabola with nonuniform speed.
- [Two trajectories](../../../examples/scenes/lorenz.dd) use `series(T,first,last,stride,width,low,high,hue,span,alpha,slope,min,max,saturation,lightness)`. Indices are inclusive. Height maps linearly from low to high into a hue span. Depth changes alpha, clamped to min and max. Ordering uses the midpoint of each chunk. Reduce stride near crossings.
- [Sampled surface](../../../examples/scenes/membrane.dd) uses `mesh(X,Y,Z,U,V,gain,lx,ly,lz,range,hue,shift,saturation,ambient,diffuse,bias,thin,bold,alpha,wire,accent)`. The first three constant columns hold row-major vertices. The lengths of U and V define the column and row counts. Repeat the first column to close a seam. U controls the edge leading to the next row and V the edge ending a strip. Style 0 hides the edge, 1 draws wire and 2 emphasizes it. Only gain changes with time and multiplies Z. A two-sided directional light uses the deformed normal in camera space. Height divided by range changes hue and lightness. Depth sorting is local to the layer, by mean face depth. Intersecting surfaces can require a different renderer.
- For a planar handle use `handle(x,y,cx,cy,radius,gap)` around geometry and finish with `end()`. Declare x and y as separate drag coordinates with bounds covering the disk. The optional minimum separation applies to other paired handles. Use [the disk](../../../examples/scenes/disk.dd) for angle and arc construction. `A(rx,ry,rotation,large,sweep,x,y)` is an SVG elliptical arc. Use 0 or 1 for the flags and zero radius for a straight segment.
- `trace(X,Y,valid)` starts a fresh stroke after every false sample. Guard every division before testing validity. Masking a result cannot repair a division by zero. See [the mirror](../../../examples/scenes/caustic.dd). `when(constant)` includes a block only for a nonzero constant. Always supply a terminating condition for recursive assets. Factorials accept constant integers 0 through 100.
- Spatial scenes and top-level paired handles allow up to 4,096 entries per column and 40,000 sample statements. The additional capacity supports constant mesh data. Interactive playback reevaluates time-dependent registers and keeps static layers. Script-free playback caps projected surfaces at 32 poses per period and other extended scenes at 900 frames. For high temporal resolution use the interactive export. Portable script-free scene animations have a 6 MiB limit.

## Mathematical anchors

Use `tex("expression",P,size,ink)` for a point or `tex("expression",x,y,size,ink)` for coordinates. Use raw TeX inside quotes, including commas and semicolons. The centered MathJax outline follows the anchor. Use a constant expression and move the point or group for animation.

```text
scene(540,346,1)
load(notation,drafting)
ink=#e6ebef
D=drafting(ink)
A=twoEnds(328,173,182,108,ink)
tex("I",A.L,28,ink)
tex("F",A.R,28,ink)
S=roundSite(70,173,24,0,ink)
tex("s",S.center,26,ink)
joinSites(point(8,173),S.center,0,26,ink,D.arrow)
E=joinSites(S.right,A.left,0,2,ink,D.arrow)
tex("\varepsilon",E.mid.x,E.mid.y-22,24,ink)
```

The two ends denote disjoint sets. The outer ellipse closes both sections. Draw a single dividing chord at the initial end and one inset contour at the accepting end. Attach incoming tips just outside the ellipse. Use insetEnds only to reproduce older drawings. Use explicit states for overlapping sets. A round site has center, left, right, top and bottom points. Its fourth argument enables the inner ring. The connector shortens the segment at both ends along its direction, with negative trims extending it. Use distinct endpoints and a positive remaining span. The returned start, finish and mid points can anchor other geometry. Use `wavy(P,Q,ink,D.arrow)` independently wherever a word path is appropriate.

## Shorter, transferable constructions

Write the relation before styling it. Use [functions, vectors, scans and numerical queries](programs.md) for physics, computations and linked views. Start from the smallest example that shows the intended dependency. A mechanical part can be an asset. An entire experiment belongs in the source.

```text
scene(500,340,6)
load(vectors,rig)
O=point(238,162)
a=drag(.75,-3.14,3.14)
P=O+polar(112,a)
V=perp(P-O)*.6
circle(O,112,none,#859db3,1.8)
path(none,#859db3,2,1,M(O),L(P))
arrow=vectorAt(P,V.x,V.y,#84ebd4)
tex("\vec v",arrow.tip+point(-12,22),24,#84ebd4)
circle(O,4,#eeeeee)
handle(a,angle,O)
 circle(P,24,#ffffff,none,0,0)
 circle(P,7,#ffcb81)
end()
observe(tangency,dot(V,P-O))
```

- Coordinates increase right and down. Handle angles are clockwise radians around a fixed origin. `handle(a,angle,O,-1)` reverses the sense. `handle(x,x,.01)` changes an input by 0.01 units per scene unit. Give a small visible point a larger invisible hit area. Arrow keys move the selected input. Shift makes a finer step. Home restores the poster. Use space to pause an animated scene.
- `P+Q`, `P-Q`, `P*s` and `mix(P,Q,u)` let geometry follow named anchors. `circle(P,r,fill)`, `M(P)`, `L(P)`, `Q(A,B)`, `C(A,B,C)` and `tex("P",P,size,ink)` accept point positions. Do not equate group rotation in degrees with the radian argument of `polar`.
- Use `texCase(index,P,size,ink,"<","=",">")` for a changing comparison. The index must be an integer from zero through the last case. Give the reader both operands and a visible consequence. Pass quoted TeX directly into a user-defined asset and use the parameter as the first argument of `tex`.
- Use `crop(clipName)` for a geometric cut. Use the optional sixth argument of `group` for a mask. Use the third argument of `stroke` for a marker. These resources have distinct meanings.
- `ddraw assets rig bench vectors integrate` describes the four reusable libraries. Inspect the installed sources in `examples/assets`. A force starts at its application point. A length uses `dimension` with witnesses all the way to its anchors. For a curve use a fine trace and check both ends. Test the direction of a velocity against a centered position difference.

For a first edit, try `ddraw start lab-pendulum-portrait release.svg A=1.6` or `ddraw start lab-critical-angle interface.dd`. Verify that the new release changes the physical period or that the transmitted power vanishes at total reflection. Keep assumptions with the source.

## Direct gestures and components

Bind a physical point, tip, body or arc. Put a visible mark inside the handle group and use a transparent hit area only when the mark is hard to acquire. Do not add a separate slider for a quantity already visible in the drawing.

- `handle(a,angle,O)` measures angular displacement about O in radians. Positive angles turn clockwise in screen coordinates. An optional gain scales the change. Use `handle(a,x,2)` for a signed linear gain.
- `handle(a,between,P,Q)` maps the projected pointer position along the segment to the input's full interval. `handle(j,steps,P,Q)` snaps to integer positions, including keyboard movement. Make the row long enough to acquire each step.
- `handle(a,along,P,Q)` measures displacement relative to the starting grip. Moving one projected copy of Q−P adds one unit. Use projected basis points for camera-dependent motion. An end-on axis has no measurable displacement, so orbit first.
- Put the matching `end()` after the shapes that own the gesture. Keep text offsets continuous through sign changes. Compare a static export against the dragged drawing at the same parameters.

Use `load(rig,vectors,projection)` to draw a force, then `F=footGuide(P,G,T,color)` to drop a perpendicular from G onto the line through P parallel to T. Use `F.foot` for the label anchor and `F.component` for the projection vector. The construction also works for a purely geometric decomposition. The rig, bench, electro and projection libraries are ordinary editable [asset sources](../../../examples/assets/). See [programs](programs.md) for user-defined functions, integrators, machine histories, computed paths and CSV.

See [spatial scenes and scientific studies](worlds.md) for particle layers, world lighting and physical assumptions.

## Scaling local axes

Use a number for uniform scale or `point(sx,sy)` for independent local axes
in `group` and `stamp`. Scaling precedes rotation and translation. For
example, project a circular feature to an ellipse as it turns away.

```text
scene(480,320,8)
a=2*pi*t/duration
group(240,160,20,point(.2+.8*abs(cos(a)),1),1)
 circle(0,0,100,#80c8e7)
end()
```

This also scales strokes and type. Put a label outside the group if it
should keep its original proportions. For a stable texture that moves,
place the cache inside the moving group and keep controls outside the cache.

### Live acceleration

Put `accelerate()` on its own line after `scene(...)` for a busy clock-driven
figure. The compiler shares repeated scalar calculations. Sampled trajectories
can read just the requested component. Large moving height meshes (at least
256 vertices) can draw their sorted faces to a device-resolution canvas inside
the interactive SVG. This preserves the grid, light and camera and avoids
rewriting thousands of SVG attributes every frame. The first poster, static
export and script-free animation remain vector geometry. Restricted browsers
and surfaces above eight million backing pixels use the ordinary SVG renderer.
Omit the directive when individual vector faces must remain inspectable during
playback. Check the effect with `node checks/scene-speed.cjs` from the repository
root. It reports timings on the current host, not a guaranteed frame rate.

Choose `accelerate(worker)` instead for a dense oscillating height mesh next
to other live illustrations. A standalone interactive SVG may use up to two
local workers to paint frames with OffscreenCanvas. The browser receives the
same geometry, lighting, depth ordering and pixel dimensions. Only the latest
waiting pose is kept. Camera and viewport changes draw immediately and cancel
the display of older results. Worker frames can arrive a refresh or two behind
other layers. Prefer `accelerate()` when a separate moving overlay needs exact
frame synchronization. Blocked workers fall back to local painting. Older
`accelerate()` sources retain their original player for revision recovery.

### Network devices and documents

Use the [network library](../../../examples/assets/network.dd) when the endpoint type matters. Choose a center, positive scale, outline and fill. The server takes an extra indicator color. Each device and sheet exposes left, right, top and bottom points in scene coordinates. Attach lines to these points so they track resizing. Use a plain document for files. Add a seal separately for a certificate.

```text
scene(480,180,1)
load(network)
ink=#e5ebee
fill=#152029
C=computer(point(50,90),1,ink,fill)
R=router(point(175,90),1,ink,fill)
S=server(point(300,90),1,ink,fill,#70dec4)
D=document(point(425,90),1,ink,fill)
seal(D.seal,1,#ffc077,fill)
path(none,ink,1.5,1,M(C.right),L(R.left),M(R.right),L(S.left))
```

### Identity and notation

User-supplied symbols take precedence over defaults. Before drawing, map identities, message, public and private keys, signature, shared secret and session key to the user's TeX. Keep role names internal. Apply the same mapping in every panel and its displayed source. For long expressions, expand the available space or use an agreed short symbol.

Use `load(network,credentials)`. Place the subject's public key on the document and the issuer's signature on its seal. Use a separate verification mark. Keep signature validity and time validity independent. Use an envelope with a padlock for encrypted content. Keep identity colors stable and put the identity in the symbol as well.

```text
scene(320,180,1)
load(network,credentials)
D=document(point(94,85),2,#edece3,#152029)
badge(D.seal,1,#ffc079,#152029,"\sigma_A",19)
key(point(225,74),1,#ffc079)
tex("\mathrm{PK}_A",225,113,24,#ffc079)
```

## Moving measurements

Keep the calculation, its visible mark and its observation in the same source. Give the reader an object to move. A visible position that ignores the input is a broken control. Check a lower bound, a midpoint, an upper bound and one edit. Use `scan` when the next sample depends on earlier state. Declare data before indexing it. Compare the sample with an independent calculation.

```text
scene(320,170,1)
shareGlyphs()
load(readout,links)
rect(0,0,320,170,#101214)
x=drag(186,30,290)
P=point(x,90)
link(point(30,90),P,#91ceff)
handle(x,x)
 circle(P,6,#91ceff)
end()
v=(x-160)/20
R=reading(v,1,2,point(160,134),22,#91ceff)
observe(value,v)
```

- `shareGlyphs()` once near the top shares repeated MathJax outlines in SVG definitions and discards constant unselected TeX cases. Existing sources retain the old emission. Measure size before enabling it in a large collection.
- `reading(value,whole,places,point,size,color)` centers a rounded number. Reserve one or more whole digits and zero or more fractional digits, up to nine combined. Overflow displays an ellipsis and sets `R.overflow` to 1. Keep the unrounded value for calculations. Leave space for a minus sign. Use `texCase` for a vocabulary of distinct expressions.
- `link(P,Q,color)` connects two sites. `openArrow(P,Q,color,length,halfWidth)` chooses a different head size. For an applied physical vector use `vectorAt` from `rig` at its actual application point. Measure a distance with `dimension` and two witness lines. Keep labels on the same side as the system moves.

## Discrete choices and temporary emphasis

Use a choice for a bounded set of states and a drag for continuous movement. Wrap the visible object itself in an action. Supply a short accessible name.

```text
scene(300,160,1)
n=choice(1,0,2)
onClick(n,(n+1)%3,"Next position")
 circle(90,80,30,#ffc078)
end()
circle(175+n*30,80,9,#9affcc)
observe(current,n)
```

Click, Enter or Space applies one integer update. The new value must stay within the inclusive bounds. Invalid transitions are ignored. Ctrl/Cmd+Z undoes up to 64 discrete updates. Home resets the scene. The wrappers `onClick(undo,"Undo")` and `onClick(reset,"Reset")` expose these operations on authored artwork. History lives only in the open document. Static and animated exports omit the interactive bindings.

Inside a `hot=onHover()` block, hot becomes 1 during pointer hover or focus within the group. Inside a `held=onDrag()` block around a handle, held becomes 1 after the pointer moves and returns to 0 on release or cancellation. Close each block with `end()`. Keep these signals local to the block and use them for subtle visual feedback. Use planar scalar controls with these interactions. Avoid mixing them with camera controls, region handles, follow or scrub.

Assets accept positional arguments followed by named arguments. A default may depend on earlier arguments. For example, declare `asset(gauge,P,length=45,offset=length/2)` and call `gauge(P=point(10,30),offset=8)`. Pass an unmodified choice variable to an asset that updates it.

### Spatial networks

Use a camera and constant columns for positions, radii in drawing units,
palette indices and edge endpoints. All indices start at zero. Pass the line
width, line color and one to 32 solid colors or gradients after the columns.

```text
scene(480,360,1)
camera(.3,.55,76,0,0,0)
X=list(-1,1,0)
Y=list(0,0,1)
Z=list(0,0,1)
links3(X,Y,Z,list(12,12,16),list(0,0,1),list(0,1,2),list(1,2,0),4,#94abc0,#87cfff,#ffd181)
```

Each connection has twelve independently ordered segments. The sites are
round projections ordered by their front depth. Intersections of very thick
links and grazing overlaps are approximate. The limit is 512 sites and
40,000 layer units including twelve per edge. A camera drag keeps the same
geometry. For a field over the sites, project sample vectors and use their
signed components to control radial fill opacity. See the editable examples
in `examples/verification/recovered`.
