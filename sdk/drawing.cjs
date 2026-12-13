// The authoring surface is deliberately smaller than the validated SDK data model.
// Parse flat commands only. No evaluation, identifiers as property paths, or implicit code.
const {mark}=require('./source-line.cjs');
const {motions,prepareTracks}=require('./trajectory.cjs');
const {reserved}=require('./canonical.cjs');
const math=require('./source/construction-model.js');
const roles=['primary','secondary','tertiary','quaternary','ink','muted','grid','warning'];
const sides=['above','below','left','right'];
const fail=message=>{throw new TypeError(message)};
const check=(condition,message)=>{if(!condition)fail(message)};
const trig=t=>+t.toFixed(13);
const numeric=/^-?(?:\d+(?:\.\d+)?|\.\d+)$/;
const identifier=/^[A-Za-z][A-Za-z0-9_]{0,29}$/;
function number(raw){
 check(numeric.test(raw)&&Number.isFinite(+raw),'Expected a finite decimal number, got '+raw);
 return +raw;
}
function arity({op,args},min,max=min){
 check(args.length>=min&&args.length<=max,op+' expects '+(min===max?min:min+'–'+max)+' arguments');
}
function parseStatement(text){
 const match=/^(?:([A-Za-z]\w*)\s*=\s*)?([A-Za-z]*)\(([^()]*)\)((?:\.[a-z]+)*)$/.exec(text);
 check(match,'Expected A=(x,y), A=operation(...) or operation(...)');
 const [,id,name,values,suffix]=match;
 const op=name||'point';
 const args=[];
 // The only bracketed argument is the polynomial coefficient list.
 let start=0,bracket=false;
 for(let i=0;i<values.length;i++){
  const c=values[i];
  if(c==='['){check(!bracket,'Unexpected nested list');bracket=true}
  if(c===']'){check(bracket,'Unexpected ]');bracket=false}
  if(c===','&&!bracket){args.push(values.slice(start,i).trim());start=i+1}
 }
 check(!bracket,'Missing ]');
 if(values.trim())args.push(values.slice(start).trim());
 check(args.every(a=>a.length>0),'Empty argument');
 const mods=suffix.split('.').slice(1);
 check(new Set(mods).size===mods.length,'Duplicate modifier');
 return {id,op,args,mods};
}
function style(mods,point){
 const attrs={};
 for(const m of mods){
  if(roles.includes(m)){check(!attrs.color,'Choose one color');attrs.color=m}
  else if(point&&sides.includes(m)){check(!attrs.labelSide,'Choose one label side');attrs.labelSide=m}
  else if(point&&m==='hide')attrs.visible=false;
  else if(!point&&m==='dash')attrs.dashed=true;
  else if(!point&&m==='fill')attrs.fill=true;
  else fail('Unknown modifier .'+m);
 }
 return attrs;
}
function study(command){
 const {op,args}=command;
 if(op==='project'){
  arity(command,4);
  return {kind:'projection',vector:args.slice(0,2).map(number),onto:args.slice(2).map(number)};
 }
 arity(command,op==='secant'?3:2);
 const fn=args[0];
 const curve=['sin','cos'].includes(fn)?fn:
  /^\[[^\[\]]+\]$/.test(fn)?fn.slice(1,-1).split(',').map(s=>number(s.trim())):fail('Expected sin, cos or [constant,linear,...]');
 return {kind:'curve',curve,at:op==='secant'?args.slice(1).map(number):number(args[1]),...(op==='normal'?{normal:true}:{})};
}

function expandDrawing(source){
 check(typeof source==='string'&&source.length<=8192,'Drawing source must be at most 8192 characters');
 const points=[],shapes=[],readouts=[],tracks=[],traces=[],by=new Map();
 const names=new Set();
 let locked=false,fit=false,spec,viewport,seconds=6,coordinates='geometry',count=0,internal=0;
 const ref=id=>{check(by.has(id),'Unknown point '+id+' (define it first)');return id};
 function fixed(id){
  const n=by.get(ref(id));
  check(n.type==='fixed',id+' must be a fixed center');
  return n.at;
 }
 function add(id,data,attrs={}){
  check(identifier.test(id)&&!reserved.has(id)&&!['none','reveal','toString'].includes(id),'Invalid point name '+id);
  check(!by.has(id),'Duplicate point '+id);
  const point={id,...data,label:null,...attrs};
  by.set(id,point);points.push(point);
 }
 function helper(data){
  const id='aux-'+(++internal);
  points.push({id,...data,visible:false,label:null});
  return id;
 }
 // Express weighted sums through the existing affine and midpoint graph.
 function combine(a,b,u,v){
  const scale=(point,k)=>k===1?point:helper({type:'affine',point,matrix:[[k,0],[0,k]],offset:[0,0]});
  return {type:'midpoint',points:[scale(a,2*u),scale(b,2*v)]};
 }
 function point(c){
  const {op,args}=c;
  const [a,b,d]=args;
  switch(op){
   case 'point':arity(c,2);return {type:'fixed',at:args.map(number)};
   case 'drag':{
    check([2,6].includes(args.length),'drag expects x,y and optional xmin,xmax,ymin,ymax');
    const [x,y,x0=x-1.5,x1=x+1.5,y0=y-1.5,y1=y+1.5]=args.map(number);
    return {type:'free',initial:[x,y],domain:{type:'box',x:[x0,x1],y:[y0,y1]}};
   }
   case 'on':case 'ring':{
    const circle=op==='on';arity(c,circle?3:5);
    const center=fixed(a),r=number(b),t=number(d)*Math.PI/180;
    check(r>0,'Expected positive radius');
    const initial=math.add(center,[r*trig(Math.cos(t)),r*trig(Math.sin(t))]);
    return {type:'free',initial,domain:circle?{type:'circle',center,radius:r}:{type:'annulus',center,min:number(args[3]),max:number(args[4])}};
   }
   case 'mid':arity(c,2);return {type:'midpoint',points:args.map(ref)};
   case 'foot':arity(c,3);return {type:'projection',point:ref(a),line:[ref(b),ref(d)]};
   case 'inverse':arity(c,3);return {type:'inversion',point:ref(a),center:ref(b),radius:number(d),draggable:by.get(a).type==='free'};
   case 'mix':arity(c,3);return combine(ref(a),ref(b),1-number(d),number(d));
   case 'sum':case 'diff':arity(c,2);return combine(ref(a),ref(b),1,op==='sum'?1:-1);
   case 'centroid':arity(c,3);return combine(helper({type:'midpoint',points:[ref(a),ref(b)]}),ref(d),2/3,1/3);
   case 'reflect':{
    arity(c,3);
    const foot=helper({type:'projection',point:ref(a),line:[ref(b),ref(d)]});
    return combine(foot,a,2,-1);
   }
   case 'rotate':case 'scale':{
    arity(c,2,3);
    const k=number(b),t=k*Math.PI/180,center=d?fixed(d):[0,0];
    const matrix=op==='scale'?[[k,0],[0,k]]:[[trig(Math.cos(t)),-trig(Math.sin(t))],[trig(Math.sin(t)),trig(Math.cos(t))]];
    return {type:'affine',point:ref(a),matrix,offset:math.sub(center,matrix.map(row=>math.dot(row,center)))};
   }
   case 'translate':{
    arity(c,3);
    return combine(ref(a),helper(combine(ref(d),ref(b),1,-1)),1,1);
   }
   case 'shift':arity(c,3);return {type:'affine',point:ref(a),matrix:[[1,0],[0,1]],offset:[number(b),number(d)]};
   case 'map':{
    check([5,7].includes(args.length),'map expects a point, four matrix entries and optional offset');
    const [xx,xy,yx,yy,x=0,y=0]=args.slice(1).map(number);
    return {type:'affine',point:ref(a),matrix:[[xx,xy],[yx,yy]],offset:[x,y]};
   }
   default:fail('Unknown point operation '+op);
  }
 }
 function shape(c){
  const {op,args,mods}=c,attrs=style(mods,false);
  const type=op==='right'?'right-angle':op;
  if(attrs.fill){check(['polygon','circle'].includes(type),'Only polygons and circles support fill');attrs.fill=attrs.color||'primary'}
  const base={id:'shape-'+(shapes.length+1),type,color:['vector','polygon','circle'].includes(type)?'primary':'ink',...attrs};
  if(type==='circle'){arity(c,2);shapes.push({...base,center:ref(args[0]),radius:number(args[1])})}
  else{
   if(type==='polygon')arity(c,3,12);
   else arity(c,type==='right-angle'?3:2);
   shapes.push({...base,points:args.map(ref)});
  }
 }
 function command(c){
  const {op,args,mods,id}=c;
  const [a,b]=args;
  if(!id&&['tangent','normal','secant','project'].includes(op)){
   check(count===1&&!mods.length,'Start a separate drawing for '+op);
   spec=study(c);return;
  }
  if(!id&&Object.hasOwn(motions,op)){
   check(!mods.length,'Motion has no style modifiers');
   const target=spec?null:by.get(ref(a));
   if(spec)check(spec.kind==='curve'?(a==='P'||a==='Q'&&Array.isArray(spec.at)):a==='direction','Unknown study control '+a);
   else check(target.type==='free',a+' must be a free point');
   check(!tracks.some(t=>t.id===a),'Duplicate motion for '+a);
   check(tracks.length<8,'At most 8 simultaneous tracks');
   const values=args.slice(1).map(number);
   if(spec){check(op==='move','Use move for a study');arity(c,2)}
   else{
    const {domain,arity:expected}=motions[op];
    check(target.domain.type===domain,domain==='circle'?'Use on(center,radius,degrees) for angular motion':'Use drag for Cartesian motion');
    arity(c,expected);
   }
   tracks.push({id:a,op,values});return;
  }
  if(!id&&op==='lock'){
   arity(c,0);
   check(!locked&&!mods.length,'Use lock() once without modifiers');
   check(tracks.length&&spec?.kind!=='projection','Put lock() after construction or curve motion');
   locked=true;return;
  }
  if(!id&&op==='time'){
   arity(c,1);seconds=number(a);check(!mods.length&&seconds>=.5&&seconds<=30,'Use time(seconds) from 0.5 to 30');return;
  }
  if(spec){
   check(!id&&!mods.length,'No point declarations or styles on a study');
   if(op==='domain'&&spec.kind==='curve'){arity(c,2);spec.domain=args.map(number)}
   else if(op==='equation'&&spec.kind==='curve'){arity(c,0);spec.showFunction=true}
   else if(op==='read'){arity(c,1,4);spec.readouts=args}
   else fail('Unsupported study option '+op);
   return;
  }
  if(id){add(id,point(c),style(mods,true));return}
  if(op==='trace'){
   arity(c,1);
   const attrs=style(mods,false);
   check(!attrs.fill,'Traces do not support fill');
   check(traces.length<4,'At most four traces');
   traces.push({point:ref(a),color:attrs.color||'muted',dashed:!!attrs.dashed});return;
  }
  if(op==='path'||op==='vectors'){
   arity(c,2,32);
   for(let i=1;i<args.length;i++)shape({op:op==='path'?'segment':'vector',args:args.slice(i-1,i+1),mods});
   return;
  }
  if(['segment','vector','line','polygon','circle','right'].includes(op)){shape(c);return}
  check(!mods.length,'Unexpected modifier on '+op);
  switch(op){
   case 'fit':arity(c,0);check(!viewport,'Choose fit or view');fit=true;break;
   case 'names':for(const name of args.length?args:by.keys()){
    const point=by.get(ref(name));
    if(point.visible!==false){point.label=name;names.add(name)}
   }break;
   case 'view':check(!fit,'Choose fit or view');arity(c,4);viewport={x:args.slice(0,2).map(number),y:args.slice(2).map(number)};break;
   case 'axes':arity(c,0);coordinates='cartesian';break;
   case 'labels':for(const name of args.length?args:by.keys())by.get(ref(name)).label=name;break;
   case 'product':case 'distance':case 'angle':case 'area':case 'dot':case 'x':case 'y':{
    const ids=args.map(ref);
    if(op==='x'||op==='y')arity(c,1);
    readouts.push({kind:op==='product'?'distanceProduct':op,...(['x','y'].includes(op)?{point:a}:{points:ids}),label:op+'('+args.join(',')+')',link:a});
    break;
   }
   default:fail('Unknown drawing command '+op);
  }
 }
 for(const [index,line] of source.split(/\r?\n/).entries()){
  for(const raw of line.split('#')[0].split(';')){
   if(!raw.trim())continue;
   try{
    check(++count<=128,'Too many statements');
    const lists=[points,shapes,tracks,traces,readouts],start=lists.map(list=>list.length);
    command(parseStatement(raw.trim()));
    lists.forEach((list,k)=>{for(let i=start[k];i<list.length;i++)mark(list[i],index+1)});
   }
   catch(e){throw TypeError('Drawing line '+(index+1)+': '+e.message)}
  }
 }
 if(!spec){
  check(points.length>0,'Define a point first, for example A=drag(1,2)');
  spec={kind:'construction',id:'drawing',title:'Geometric construction',coordinates,points,shapes,readouts,
   viewport:viewport||autoView(points,shapes,coordinates)};
 }
 if(locked&&spec.kind==='construction'){
  const tracked=new Set(tracks.map(t=>t.id));
  check(points.some(p=>p.visible!==false&&(tracked.has(p.id)||p.draggable&&tracked.has(p.point))),
   'lock() requires a visible tracked handle');
 }
 const drawing={spec,tracks,seconds,...(locked?{locked:true}:{})};
 prepareTracks(drawing,traces);
 if(fit||names.size)require('./layout-drawing.cjs').layout(drawing,names,fit,autoView);
 return drawing;
}

// Fit actual initial geometry, declared drag domains and circles. Keep equal scale.
function autoView(points,shapes,coordinates){
 const locations=math.evaluate({points},math.initial({points,groups:[]}));
 const samples=points.filter(p=>!p.id.startsWith('aux-')).map(p=>locations[p.id]);
 if(coordinates==='cartesian')samples.push([0,0]);
 function include(center,r){
  samples.push(center.map(x=>x-r),center.map(x=>x+r));
 }
 for(const {domain:d} of points)if(d){
  if(d.type==='box')samples.push([d.x[0],d.y[0]],[d.x[1],d.y[1]]);
  else include(d.center,d.radius??d.max);
 }
 for(const s of shapes)if(s.type==='circle')include(locations[s.center],s.radius);
 for(const p of points)if(p.bounds){
  const radii=shapes.filter(s=>s.type==='circle'&&s.center===p.id).map(s=>s.radius);
  const endpoint=shapes.some(s=>s.type!=='line'&&s.points?.includes(p.id));
  if(!p.visible&&!radii.length&&!endpoint)continue;
  for(const i of [0,1])include(p.bounds.map(range=>range[i]),Math.max(0,...radii));
 }
 const axis=i=>{
  const v=samples.map(p=>p[i]),lo=Math.min(...v),hi=Math.max(...v),gap=Math.max(.4,(hi-lo)*.1);
  return [Math.max(-100,lo-gap),Math.min(100,hi+gap)];
 };
 return {x:axis(0),y:axis(1)};
}
module.exports={expandDrawing};
