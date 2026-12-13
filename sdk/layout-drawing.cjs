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
function layout(drawing,names,fit,autoView){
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
 const visible=spec.points.filter(p=>p.visible!==false);
 const fixed=visible.filter(p=>p.label&&(!names.has(p.id)||p.labelSide));
 const offset=([x,y],side,label)=>{
  const [dx,dy]=directions[side||'above'];
  return [x+Math.max(15,9+6*label.length)*dx/scale,y+15*dy/scale];
 };
 for(const p of visible){
  if(!names.has(p.id)||p.labelSide)continue;
  let best=Infinity;
  for(const side of Object.keys(directions)){
   let score=0;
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
function legacyProgram(source,spec){
 if(!spec.points.some(math.conditional))source=stripConditional(source).replace('if(!n.visible||!q)return;','if(!n.visible)return;');
 if(spec.stableLabels)return source;
 return source.replace(/^  if\(s\.stableLabels\).*\n/m,'');
}
// Older editable files verify their exact embedded model, including whitespace.
function modelProgram(source,spec){
 if(!spec.points.some(math.conditional))source=stripConditional(source).replace(',conditional,intersection};','};');
 if(spec.points.some(p=>p.type==='orthocenter'||['arc','segment'].includes(p.domain?.type)))return source;
 return source.replace(/^ +\/\/ BEGIN extended geometry[\s\S]*? +\/\/ END extended geometry\n/gm,'');
}
module.exports={layout,legacyProgram,modelProgram};
