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
  for(let i=1;i<points.length;i++)result.push([points[i-1],points[i],type==='line',type==='vector']);
 }
 return result;
}
function clearance(a,b,start,end,line,scale){
 const x=start[0],y=start[1],dx=end[0]-x,dy=end[1]-y;
 const t=((a-x)*dx+(b-y)*dy)/(dx*dx+dy*dy||1);
 const k=line?t:Math.max(0,Math.min(1,t));
 const horizontal=a-x-k*dx,vertical=b-y-k*dy;
 if(Math.abs(horizontal)*scale>10||Math.abs(vertical)*scale>10)return Infinity;
 return Math.hypot(horizontal,vertical);
}
// Probe one independent control at a time. Every derived point follows the
// ordinary solver, so layout never treats dependent points as free inputs.
function probeDomains(model,initial,frames,joint){
 const controls=[];
 for(const {id,type,domain:d,limits} of model.points){
  const probes=[];
  const sample=delta=>{
   frames.push(math.evaluate(model,{...initial,...delta}));
   if(joint)probes.push(delta);
  };
  const put=(x,y)=>sample({[id+'X']:x,[id+'Y']:y});
  if(type==='slider'){
   for(const t of limits)sample({[id+'T']:t});
  }else if(type==='free'){
   if(d.type==='box'){
    const axis=([a,b])=>[a,(a+b)/2,b];
    for(const x of axis(d.x))for(const y of axis(d.y))put(x,y);
   }else if(d.type==='segment'){
    for(const t of [0,.5,1])put(...d.start.map((v,i)=>v+t*(d.end[i]-v)));
   }else{
    const arc=d.type==='arc';
    for(let i=0;i<(arc?13:12);i++){
     const angle=(arc?d.start+i*(d.end-d.start)/12:i*30)*Math.PI/180;
     for(const r of d.radius?[d.radius]:[d.min,d.max])put(d.center[0]+r*Math.cos(angle),d.center[1]+r*Math.sin(angle));
    }
   }
  }
  if(probes.length)controls.push(probes);
 }
 // Bound joint work independently of the Cartesian product of the domains.
 if(controls.length>1)for(let i=0;i<32;i++){
  const state={...initial};
  controls.forEach((list,k)=>{
   const j=i<2?i*(list.length-1):Math.floor(((i*(.61803398875+k*.13750352375)+k*.37)%1)*list.length);
   Object.assign(state,list[j]);
  });
  frames.push(math.evaluate(model,state));
 }
}
function layout(drawing,names,fit,autoView,classic,diagonals=false,rangeLabels=false){
 const {spec,tracks}=drawing;
 if(fit){
  const {kind,traces,...data}=spec;
  const {points}=require('./validate-construction.cjs').validateConstruction(data,null,true,true);
  spec.viewport=autoView(points,spec.shapes,spec.coordinates);
 }
 if(!names.size)return;
 spec.stableLabels=true;
 const initial=math.initial({...spec,groups:[]});
 const model={points:spec.points.map(p=>p.type==='meet'?{...p,window:[spec.viewport.x,spec.viewport.y]}:p)};
 const frames=[],values=[];
 const keys=Object.keys(initial);
 for(let i=0;i<=(tracks.length?96:0);i++){
  const state=parameters(drawing,initial,i/96);
  // Reuse a return frame only when all parameters match exactly.
  const j=96-i;
  frames.push(i>48&&keys.every(k=>Object.is(state[k],values[j][k]))?frames[j]:math.evaluate(model,state));
  if(i<48)values.push(state);
 }
 if(rangeLabels)probeDomains(model,initial,frames,rangeLabels==='joint');

 const {x,y}=spec.viewport,scale=Math.min(520/(x[1]-x[0]),248/(y[1]-y[0]));
 const lines=edges(spec.shapes);
 const circles=classic?[]:spec.shapes.filter(s=>s.type==='circle');
 const choices=rangeLabels||diagonals||circles.length?{...directions,upperLeft:[-1,1],upperRight:[1,1],lowerLeft:[-1,-1],lowerRight:[1,-1]}:directions;
 const visible=spec.points.filter(p=>p.visible!==false);
 const fixed=visible.filter(p=>p.label&&(!names.has(p.id)||p.labelSide));
 // Chromium reference boxes for single italic capitals reach 14 by 21.
 // Keep the joint policy deterministic in CLI builds without a font engine.
 const joint=rangeLabels==='joint';
 const halfWidth=text=>[...text].reduce((w,c)=>w+(/[MW]/.test(c)?8:/[A-Z]/.test(c)?7:5),0);
 const place=(p,side)=>{
  const dir=choices[side]||directions.above;
  return {id:p.id,dx:Math.max(15,9+6*p.label.length)*dir[0]/scale,dy:15*dir[1]/scale,half:joint?halfWidth(p.label):6*p.label.length};
 };
 const labels=fixed.map(q=>place(q,q.labelSide));
 for(const p of visible){
  if(!names.has(p.id)||p.labelSide)continue;
  const w=joint?halfWidth(p.label):6*p.label.length,h=joint?10.5:9;
  const markerGap=(a,b,q)=>Math.hypot(Math.max(0,Math.abs(a-q[0])*scale-w),Math.max(0,Math.abs(b-q[1])*scale-h));
  let best=Infinity;
  for(const side of Object.keys(choices)){
   // Prefer the closer cardinal position when it already clears all marks.
   const candidate=place(p,side);
   let score=directions[side]?0:.25*frames.length;
   for(const frame of frames){
    // All penalties are nonnegative. A losing side can never recover.
    if(score*1e6>=best)break;
    if(!frame[p.id])continue;
    const a=frame[p.id][0]+candidate.dx,b=frame[p.id][1]+candidate.dy;
    const dx=Math.abs(a-(x[0]+x[1])/2)*scale;
    const dy=Math.abs(b-(y[0]+y[1])/2)*scale;
    if(dx+w>316||dy+12>178)score+=1e6;
    for(const edge of lines){
     const from=frame[edge[0]],to=frame[edge[1]];
     if(!from||!to)continue;
     const gap=scale*clearance(a,b,from,to,edge[2],scale);
     score+=Math.max(0,10-gap);
     if(joint){
      // Project the padded glyph box onto the segment normal.
      const ex=to[0]-from[0],ey=to[1]-from[1],length=Math.hypot(ex,ey);
      const reach=length?(Math.abs(ey)*w+Math.abs(ex)*h)/length:9;
      const d=scale*clearance(a,b,from,to,edge[2],0);
      score+=Math.max(0,reach+3-d)*3;
      if(edge[3]&&markerGap(a,b,to)<9)score+=20;
     }
    }
    for(const circle of circles){
     const center=frame[circle.center];
     if(!center)continue;
     const rim=frame[circle.through];
     if(circle.through&&!rim)continue;
     const radius=circle.radius??Math.hypot(rim[0]-center[0],rim[1]-center[1]);
     const gap=scale*Math.abs(Math.hypot(a-center[0],b-center[1])-radius);
     score+=Math.max(0,12-gap);
     if(joint){
      // A circle crosses the label when its radius lies between the
      // rectangle's nearest and farthest distances from the center.
      const far=Math.hypot(Math.abs(a-center[0])*scale+w,Math.abs(b-center[1])*scale+h);
      if(radius*scale>=markerGap(a,b,center)-2&&radius*scale<=far+2)score+=45;
     }
    }
    for(const q of visible)if(q!==p&&frame[q.id]){
     const pos=frame[q.id],distance=scale*Math.hypot(pos[0]-a,pos[1]-b);
     if(joint&&markerGap(a,b,pos)<5)score+=40;
     score+=Math.max(0,16-distance)+1/(1+distance);
    }
    for(const q of labels){
     if(!frame[q.id])continue;
     const u=frame[q.id][0]+q.dx,v=frame[q.id][1]+q.dy;
     if(Math.abs(a-u)*scale<w+q.half+4&&Math.abs(b-v)*scale<(joint?22:16))score+=50;
    }
   }
   score=Math.round(score*1e6);
   if(score<best){best=score;p.labelSide=side}
  }
  labels.push(place(p,p.labelSide));
 }
}
// A portable SVG verifies the full program bytes. Keep the prior template
// when a drawing does not request the new label policy.
const stripConditional=source=>source.replace(/^ +\/\/ BEGIN conditional geometry[\s\S]*? +\/\/ END conditional geometry\n/gm,'');
function symbolProgram(source,powers=true,liveMarks=true,notes=true){
  const {labelGlyphs,labelLayout}=require('./smart-labels.cjs');
  let program=require('./construction-labels.cjs');
  if(!liveMarks)program=program.toString().replace(/^ +\/\/ BEGIN live marks[\s\S]*? +\/\/ END live marks\n/gm,'');
  if(notes)program=program.toString().replace('if(!n.visible||!points[n.id])continue;',
   'if(!n.visible&&points[n.id]&&labels.some(l=>l.note&&l.target===n.id))anchors[n.id]=P(points[n.id]);if(!n.visible||!points[n.id])continue;');
  const glyphProgram=powers?labelGlyphs:labelGlyphs.toString().replace(/^ +\/\/ BEGIN exponents[\s\S]*? +\/\/ END exponents\n/m,'');
  return source.replace('function registerConstruction(',()=>[glyphProgram,labelLayout,program,'function registerConstruction('].join('\n'))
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
 if(!spec.points.some(p=>p.driver))source=source.replace(/^ +\/\/ BEGIN inverse handles[\s\S]*? +\/\/ END inverse handles\n/gm,'');
 if(!spec.shapes.some(s=>s.rounded))source=source.replace(/^ +\/\/ BEGIN rounded outlines[\s\S]*? +\/\/ END rounded outlines\n/gm,'');
 if(!spec.points.some(p=>p.domain?.rules))source=source.replace('q=>move(n,q,g,p[n.id])','q=>move(n,q,g)').replace('M.constrain(p,domain,arguments[3]||n.initial,true)','M.constrain(p,domain,n.initial)');
 if(!spec.points.some(p=>p.type==='contact'))source=source.replace("n.type==='contact'||n.type==='line-circle-intersection'","n.type==='line-circle-intersection'");
 if(!spec.shapes.some(s=>s.through))source=source.replace(/^ +\/\/ BEGIN moving radius[\s\S]*? +\/\/ END moving radius\n/gm,'').replace('(n.radius??seg[2])*u','n.radius*u');
 source=sliderProgram(source,spec);
 if(spec.symbols?.length)source=symbolProgram(source,spec.symbols.some(s=>s.text.includes('^')),spec.shapes.some(s=>s.through)||spec.symbols.some(s=>s.text.includes('^')),spec.symbols.some(s=>s.note));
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
 if(!spec.points.some(p=>p.optional))source=source.replace(/^   if\(n.optional&&.*\n/m,'');
 if(!spec.points.some(p=>p.finite))source=source.replace(/^ +\/\/ BEGIN finite segments[\s\S]*? +\/\/ END finite segments\n/gm,'');
 if(!spec.points.some(p=>p.domain?.rules))source=source.replace(/^ +\/\/ BEGIN restrictions[\s\S]*? +\/\/ END restrictions\n/gm,'');
 if(!spec.points.some(p=>p.type==='contact'))source=source.replace("['contact','meet',","['meet',").replace(/^ +\/\/ BEGIN circle contact[\s\S]*? +\/\/ END circle contact\n/gm,'');
 if(!spec.points.some(p=>p.type==='incenter'||p.type==='nearest'))source=source.replace(/^ +\/\/ BEGIN triangle centers[\s\S]*? +\/\/ END triangle centers\n/gm,'');
 source=sliderProgram(source,spec);
 if(!spec.points.some(math.conditional))source=stripConditional(source).replace(',conditional,intersection};','};');
 if(spec.points.some(p=>p.type==='orthocenter'||p.type==='nearest'||['arc','segment'].includes(p.domain?.type)))return source;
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

// Reproduce the former normal offset for archived interactive curve studies.
module.exports.priorAxis=program=>program.replace('registerCurveStudy(s,ranges,priorAxis)','registerCurveStudy(s,ranges)')
 .replace(/     const normalAngle=[^\n]+\n     const diagonal=[^\n]+\n     const angle=normalAngle[^\n]+/,'     const angle=Math.atan(m)-(normal?Math.PI/4:.65*nearAxis);')
