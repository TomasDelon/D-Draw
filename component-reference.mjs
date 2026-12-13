// A concise discoverable API reference. Ordinary JavaScript, no second language.
const definitions=[
 ['Between','2D','Between(f,h,[a,b],project,attrs,segments=160)','In Plot2D use g.between(f,h,[a,b]) then add curves. g.mark([x,y],tex?) adds a dot and a label, placed around plotted strokes.'],
 ['DirectedGraph','2D','DirectedGraph({formula},({state,edge,loop,note})=>{...})','state(tex,[x,y],{r,initial,final}) returns a handle. edge(a,b,tex,{bend,offset}) routes reciprocal arrows. loop(a,tex,{side,size}) labels a self-loop. note(tex,[x,y],size) is centered.'],
 ['GraphFigure','2D','GraphFigure({id,title,nodes,edges,notes},{profile,theme})','Static scientific graphs; circle or rounded-box nodes with stable IDs, semantic roles, directed/undirected edges, self-loops and labels. Circular routing preserves the original Bézier paths. Palette colors use inherited CSS variables, so one SVG can switch themes without regeneration. Edges support explicit bend, width and dash. Pass a resolved SDK profile; render with svg(scene,{theme:"inherit"}).'],
 ['layerPositions','2D','layerPositions(layers,{direction:"right"|"up"|"down",box:[left,top,right,bottom]})','Ordered arrays of node IDs; returns deterministic SVG-coordinate positions in the 520x300 frame. Preserves the supplied order.'],
 ['SurfacePlot','3D','SurfacePlot({u,v,axes,formula,mesh},(u,v)=>[x,y,z],({trace,at,scene})=>{...})','trace(t=>[u,v],domain,{attrs,segments,bias}) follows the surface. axes is triad, xyz, or false. Angles in radians.'],
 ['checkLabels','QA','checkLabels(scene)','Returns checked, skipped and issues for untransformed MathJax label boxes. Inspect the rendered image too.'],
 ['Figure2D','2D','Figure2D({id,title,formula}, marker => SVGNodes)','Use for synthetic geometry in a 520×300 screen-coordinate viewport. Labels have a baseline y; use the provided marker.'],
 ['Plot2D','2D','Plot2D({id,title,formula,x,y,step}, g => SVGNodes)','Math coordinates. g.curve, g.area, g.between, g.parametric(t=>[x,y],domain,attrs,segments,closed), g.mark, g.point, g.vector, g.guide, g.label, g.p. Split curves at poles.'],
 ['Axes','2D','Axes({marker,x,y,step,origin,units})','Returns projection p, nodes and bound drawing helpers. Use equal units for metric geometry.'],
 ['MathLabel','2D','MathLabel(tex,x,y,fontSize=17,attrs={})','Real MathJax. Use String.raw for TeX. Coordinates are SVG pixels.'],
 ['AngleMark','2D','AngleMark(vertex,a,b,{radius=22,attrs})','Interior circular arc; the three points are in SVG coordinates.'],
 ['RightAngle','2D','RightAngle(vertex,a,b,{size=10,attrs})','Perpendicular screen-coordinate directions; rejects a false right angle.'],
 ['SegmentMark','2D','SegmentMark(a,b,{size=6,count=1,attrs})','One to three equality ticks on a nonzero segment.'],
 ['TriangleStudy','2D','TriangleStudy({A,B,C,construction:"medians"|"altitudes"|"angles"})','Arbitrary triangle in math coordinates. Or use apexX and apexY.'],
 ['RiemannRectangles','2D','RiemannRectangles(g,f,[a,b],n,method="midpoint")','Returns rectangle nodes for use inside Plot2D; includes signed heights.'],
 ['RiemannStudy','2D','RiemannStudy({n,method,f,domain,formula,x,y})','f is a normal JS function; use left, right or midpoint. Supply matching TeX.'],
 ['SecantStudy','2D','SecantStudy({a,h,f,derivative,formula})','Compare a secant with the derivative. The function and derivative must agree. h is nonzero.'],
 ['VectorProjectionStudy','2D','VectorProjectionStudy({v,u,angle})','v and u are 2D math vectors; u nonzero. Or use angle in radians.'],
 ['BinomialStudy','2D','BinomialStudy({n,probability,highlight})','n is integer 1..40, probability in [0,1], highlighted integer in [0,n].'],
 ['LinearMapStudy','2D','LinearMapStudy({matrix,layout:"row"|"stack"})','Two panels share the same scale; matrix is a 2 by 2 numeric array.'],
 ['SpatialFigure','3D','SpatialFigure(scene,{id,title,formula,azimuth,elevation,material,overlay})','Render one shared Scene3D. Angles in radians. Original camera and material presets.'],
 ['Surface','3D','Surface((u,v)=>[x,y,z],{u:[min,max],v:[min,max],palette},scene?)','Return a Scene3D; use the same scene for all intersecting objects.'],
 ['Curve3D','3D','Curve3D(t=>[x,y,z],{domain,segments,attrs},scene?)','Parametric spatial curve, optionally added to the same scene as a surface.'],
 ['ParaboloidSectionStudy','3D','ParaboloidSectionStudy({a,b,c,layout,azimuth,elevation})','Intersect z=x²+y² with z=ax+by+c; projected circle has center (a/2,b/2), radius²=c+(a²+b²)/4>0.'],
 ['SphereStudy','3D','SphereStudy({height,layout:"row"|"stack"})','Unit sphere and linked disk, height in [-0.95,0.95].'],
 ['Row / Stack','layout','Row([scene1,scene2],{gap,title,crops}) / Stack(...)','Compose complete figures. Preserves their own projections, and scopes IDs. Keep connected geometry in a single scene.'],
 ['CardFigure','card','CardFigure(title,height,nodes)','Use the exact original compact flashcard style with a 320-unit wide viewport.'],
 ['svg / png / animate','export','svg(scene,{theme,background,prefix}); await png(svg, width); await animate(t=>scene,{format,seconds,fps,width,theme})','SVG is the vector master; PNG for chat. Media functions use local FFmpeg.']
];
export const componentReference=Object.freeze(definitions.map(([name,dimension,signature,usage])=>Object.freeze({name,dimension,signature,usage})));
export function describeComponent(name){if(name===undefined)return componentReference;if(typeof name!=='string')throw Error('Expected component name');const result=componentReference.find(c=>c.name.toLowerCase()===name.toLowerCase());if(!result)throw Error('Unknown component. Call get_component with no arguments to list components.');return result;}
