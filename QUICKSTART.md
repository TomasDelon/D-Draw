# Math Diagrams 0.4 · Compose a figure

For the portable SDK and CLI, start with the [current quickstart](sdk/README.md). The examples below use the historical JavaScript API.

Write a JavaScript module. Import only what you use from './Math-Diagrams.mjs'.
One scene is 520 × 300. Use a short MathJax formula at the top. Give each scene a title.
Use String.raw for TeX without delimiters. The renderer supplies the palette, markers and fonts.

```js
import { Plot2D, palette2D as ink } from './Math-Diagrams.mjs'
const f = x => Math.sin(x)
export default Plot2D({title:'Sine', formula:String.raw`y=\sin x`, x:[-4,4], y:[-1.6,1.6]}, g => [
  g.curve(f), g.mark([Math.PI/2,1], String.raw`(\pi/2,1)`),
  g.guide([0,1],[Math.PI/2,1])
])
```

## Cartesian plots
Plot2D({title,formula,x:[min,max],y:[min,max],step:1}, g => [...]) uses math coordinates.
- g.curve(f,domain,attrs) defaults to the full x interval in blue. Split at poles.
- g.between(f,h,[a,b]) shades between two continuous functions. Draw this first.
- g.area(f,[a,b]) shades to zero. g.vector(from,to,attrs) takes two points.
- g.mark([x,y]) adds a dot and its coordinates with automatic label placement.
  g.mark(at,tex) chooses a location around nearby geometry.
  g.mark(at,tex,{dx,dy}) overrides offsets in pixels. g.point(at) adds only a dot.
- g.label(tex,at,{dx,dy,fontSize}) centers text horizontally with pixel offsets, positive dy down.
  To color a label, include attrs:{color:ink.blue.stroke} in its options.
- g.parametric(t=>[x,y],[a,b],attrs,segments=180,closed=false) plots a planar path.
  RightAngle(g.p(P),g.p(A),g.p(B),{size:11}) marks the angle APB in pixels.
  polyline(points,closed,attrs) takes already projected [px,py] pairs.
- For metric geometry set units:[s,s] in pixels per unit and origin:[px,py].
- Use palette2D.blue, .orange, .green, .purple as attrs. Use .shade for fills.

## Directed networks
DirectedGraph({title,formula}, ({state,edge,loop,note}) => { ... }) uses pixels.
Call these functions inside the callback. They add their own nodes.
- const a = state('q_0',[x,y],{initial:true,final:false,r:27}) returns a handle. Options are optional. Initial arrow comes from the left by default.
- edge(a,b,tex) uses two handles. Opposite directions bend automatically.
  Optional fourth argument {bend:35,offset:19,attrs,fontSize:19}. Positive bend goes above a left-to-right edge. Offset moves the label away.
  The default fit reduces excessive bends to keep labels inside the frame when possible. Set fit:false for a fixed bend.
- loop(a,tex,{side:'top'}) accepts left, right, top or bottom. Allow 95 px from state center to frame edge on that side. Optional size defaults to 56.
- note(tex,[x,y],size) centers a label.

## Parametric geometry
SurfacePlot({title,formula,u:[a,b],v:[c,d],axes:'xyz'}, (u,v)=>[x,y,z], ({trace,at,scene})=>{ ... })
- trace(t=>[u,v],[start,end]) draws an orange curve on the same translucent surface. Return parameter pairs inside the domain. Repeat for additional curves. Optional third argument {attrs,segments:240,bias:0.014}.
- at(u,v) gives a 3D point. scene is the shared Scene3D for extra geometry.
- axes:'xyz' draws projected axes through a visible origin. The default 'triad' gives a corner orientation key. Use false to omit both. azimuth and elevation are radians. Optional mesh:{nu:60,nv:32}. No plane or end caps are added.
- To attach labels, pass an overlay method in the first argument. For example,
  overlay({project}) { const [x,y]=project([0,0,0]); return [MathLabel('O',x+12,y+17)] }.
  Use the same parametrization and project it once. Do not move the mesh to fake a point.
  The optional viewport:[x,y,width,height] controls framing independently of geometry.

## Free geometry and export
Figure2D({title,formula}, marker => [...]) takes SVG nodes in pixels. Use line(x1,y1,x2,y2,attrs), circle(x,y,r,attrs), Point([x,y]), Vector(from,to,marker,attrs), MathLabel(tex,x,y,fontSize). Text y is its baseline. Keep the top 55 px free for the formula.
describeComponent() lists more helpers. checkLabels(scene) flags overlapping or cropped math boxes. Review the image at final size for line crossings, placement and math.
For local use with Node 20+, svg(scene,{theme:'dark'}) gives the master SVG and await png(xml,1040) gives a PNG buffer via FFmpeg with librsvg. Follow the provided runner when available.
