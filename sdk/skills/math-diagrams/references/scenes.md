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
