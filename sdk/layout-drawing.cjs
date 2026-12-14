// Pick a single side for the whole motion. Repositioning on every frame can
// make labels jump, especially when two vertices pass one another.
const math=require('./source/construction-model.js');
const {parameters}=require('./trajectory.cjs');
const directions={above:[0,1],below:[0,-1],left:[-1,0],right:[1,0]};
function edges(shapes){
 const result=[];
 for(const {points,type} of shapes){
  if(!points||type==='right-angle')continue;
  if(type==='polygon')result.push([points.at(-1),points[0],false]);
  for(let i=1;i<points.length;i++)result.push([points[i-1],points[i],type==='line']);
 }
 return result;
}
function clearance(a,b,[x,y],[u,v],line){
 const dx=u-x,dy=v-y;
 const t=((a-x)*dx+(b-y)*dy)/(dx*dx+dy*dy||1);
 const k=line?t:Math.max(0,Math.min(1,t));
 return Math.hypot(a-x-k*dx,b-y-k*dy);
}
function layout(drawing,names,fit,autoView,classic){
 const {spec,tracks}=drawing;
 if(fit){
  const {kind,traces,...data}=spec;
  const {points}=require('./validate-construction.cjs').validateConstruction(data,null,true,true);
  spec.viewport=autoView(points,spec.shapes,spec.coordinates);
 }
 if(!names.size)return;
 spec.stableLabels=true;
 const initial=math.initial({...spec,groups:[]});
 const frames=Array.from({length:tracks.length?97:1},(_,i)=>
  math.evaluate({points:spec.points.map(p=>p.type==='meet'?{...p,window:[spec.viewport.x,spec.viewport.y]}:p)},parameters(drawing,initial,i/96)));

 const {x,y}=spec.viewport,scale=Math.min(520/(x[1]-x[0]),248/(y[1]-y[0]));
 const lines=edges(spec.shapes);
 const circles=classic?[]:spec.shapes.filter(s=>s.type==='circle');
 const choices=circles.length?{...directions,upperLeft:[-1,1],upperRight:[1,1],lowerLeft:[-1,-1],lowerRight:[1,-1]}:directions;
 const visible=spec.points.filter(p=>p.visible!==false);
 const fixed=visible.filter(p=>p.label&&(!names.has(p.id)||p.labelSide));
 const offset=([x,y],side,label)=>{
  const [dx,dy]=choices[side]||directions.above;
  return [x+Math.max(15,9+6*label.length)*dx/scale,y+15*dy/scale];
 };
 for(const p of visible){
  if(!names.has(p.id)||p.labelSide)continue;
  let best=Infinity;
  for(const side of Object.keys(choices)){
   // Prefer the closer cardinal position when it already clears all marks.
   let score=directions[side]?0:.25*frames.length;
   for(const frame of frames){
    if(!frame[p.id])continue;
    const [a,b]=offset(frame[p.id],side,p.label);
    const dx=Math.abs(a-(x[0]+x[1])/2)*scale;
    const dy=Math.abs(b-(y[0]+y[1])/2)*scale;
    if(dx+6*p.label.length>316||dy+12>178)score+=1e6;
    for(const [from,to,line] of lines){
     if(!frame[from]||!frame[to])continue;
     const gap=scale*clearance(a,b,frame[from],frame[to],line);
     score+=Math.max(0,10-gap);
    }
    for(const circle of circles){
     const center=frame[circle.center];
     if(!center)continue;
     const gap=scale*Math.abs(Math.hypot(a-center[0],b-center[1])-circle.radius);
     score+=Math.max(0,12-gap);
    }
    for(const q of visible)if(q!==p&&frame[q.id]){
     const [u,v]=frame[q.id],distance=scale*Math.hypot(u-a,v-b);
     score+=Math.max(0,16-distance)+1/(1+distance);
    }
    for(const q of fixed){
     if(!frame[q.id])continue;
     const [u,v]=offset(frame[q.id],q.labelSide,q.label);
     if(Math.abs(a-u)*scale<6*(p.label.length+q.label.length)+4&&Math.abs(b-v)*scale<16)score+=50;
    }
   }
   score=Math.round(score*1e6);
   if(score<best){best=score;p.labelSide=side}
  }
  fixed.push(p);
 }
}
// A portable SVG verifies the full program bytes. Keep the prior template
// when a drawing does not request the new label policy.
const stripConditional=source=>source.replace(/^ +\/\/ BEGIN conditional geometry[\s\S]*? +\/\/ END conditional geometry\n/gm,'');
function symbolProgram(source){
  const {labelGlyphs,labelLayout}=require('./smart-labels.cjs');
  const program=require('./construction-labels.cjs');
  return source.replace('function registerConstruction(',()=>[labelGlyphs,labelLayout,program,'function registerConstruction('].join('\n'))
   .replace(' function point(', ' const symbols=constructionSymbols(s,P,u,evaluate,initial);\n function point(')
   .replace('if(!n.label)return;', 'if(!n.label||symbols.replaced.has(n.id))return;')
   .replace('   // Bound numbers', '   symbols.draw(g,{points:p,shapes},params.reveal);\n   // Bound numbers');
}
// Keep byte-exact historical programs for drawings without moving sliders.
function sliderProgram(source,spec){
 if(spec.points.some(p=>p.type==='slider'))return source;
 return source.replace(/^ +\/\/ BEGIN moving slider[\s\S]*? +\/\/ END moving slider\n/gm,'')
  .replace(/\/\*slider\*\/[\s\S]*?\/\*end slider\*\//g,'');
}
function legacyProgram(source,spec){
 source=sliderProgram(source,spec);
 if(spec.symbols?.length)source=symbolProgram(source);
 if(!spec.points.some(p=>p.labelSide==='chord'))source=source
  .replace(/^  \/\/ BEGIN chord labels[\s\S]*?  \/\/ END chord labels\n/m,'')
  .replace('point(n,q,g,points)','point(n,q,g)').replace('point(n,p[n.id],g,p)','point(n,p[n.id],g)')
  .replace(',chord:[0,0]','');
 if(!spec.points.some(math.conditional))source=stripConditional(source).replace('if(!n.visible||!q)return;','if(!n.visible)return;');
 if(!spec.points.some(p=>/^(upper|lower)/.test(p.labelSide)))source=source.replace(/,upperLeft:\[.*?lowerRight:\[15,15\]/,'');
 if(spec.stableLabels)return source;
 return source.replace(/^  if\(s\.stableLabels\).*\n/m,'');
}
// Older editable files verify their exact embedded model, including whitespace.
function modelProgram(source,spec){
 source=sliderProgram(source,spec);
 if(!spec.points.some(math.conditional))source=stripConditional(source).replace(',conditional,intersection};','};');
 if(spec.points.some(p=>p.type==='orthocenter'||['arc','segment'].includes(p.domain?.type)))return source;
 return source.replace(/^ +\/\/ BEGIN extended geometry[\s\S]*? +\/\/ END extended geometry\n/gm,'');
}
module.exports={layout,legacyProgram,modelProgram,symbolProgram};

// Only used to reproduce trusted compiler output from before directed tangency.
module.exports.priorBranches=source=>source
 .replace('const tangent=Math.abs(distance-r)<=tolerance;\n   const spread=tangent?0:', 'const spread=Math.abs(distance-r)<=tolerance?0:')
 .replace("return {point:add(a,mul(axis,along)),status:tangent?'tangent':'visible'};",'return {point:add(a,mul(axis,along))};')
 .replace("n.type==='line-circle-intersection'||!points[n.id]?M.intersection(n,points).status:'visible'", "points[n.id]?'visible':M.intersection(n,points).status");

// The nested canvas only receives events over painted pixels. A transparent
// first child lets blank space participate in the same point picking and zoom.
const canvasHit="svgEl('rect',{width:640,height:360,fill:'transparent','pointer-events':'all'}),";
module.exports.canvasBackground=(program,enabled)=>enabled
 ?program.replace('svg.append(staticArt,art,fx,focus)', 'svg.append('+canvasHit+'staticArt,art,fx,focus)')
 :program.replace(canvasHit,'');
