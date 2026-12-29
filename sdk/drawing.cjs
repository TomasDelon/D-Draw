// The authoring surface is deliberately smaller than the validated SDK data model.
// Only bounded point expressions may nest. No evaluation, identifiers as property paths, or implicit code.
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
function parseStatement(text,depth=0){
 check(depth<=8,'Use at most eight nested point expressions');
 const match=/^(?:([A-Za-z]\w*)\s*=\s*)?([A-Za-z]*)\((.*)\)((?:\.[a-z]+)*)$/.exec(text);
 check(match,'Expected A=(x,y), A=operation(...) or operation(...)');
 const [,id,name,values,suffix]=match;
 const op=name||'point';
 const args=[];
 // The only bracketed argument is the polynomial coefficient list.
 let start=0,bracket=false,level=0;
 for(let i=0;i<values.length;i++){
  const c=values[i];
  if(c==='(')level++;
  if(c===')')check(--level>=0,'Unexpected )');
  if(c==='['){check(!bracket,'Unexpected nested list');bracket=true}
  if(c===']'){check(bracket,'Unexpected ]');bracket=false}
  if(c===','&&!bracket&&!level){args.push(values.slice(start,i).trim());start=i+1}
 }
 check(!level,'Missing )');
 check(!bracket,'Missing ]');
 if(values.trim())args.push(values.slice(start).trim());
 check(args.every(a=>a.length>0),'Empty argument');
 if(!['point','plot','field','slopes'].includes(op)&&values.includes('('))for(let i=0;i<args.length;i++){
  if(args[i].includes('('))args[i]=parseStatement(args[i],depth+1);
 }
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

function expandDefinitions(source,origins){return require('./definitions.cjs')(source,parseStatement,origins)}
function expandDrawing(source,classic=false,sampled=false,legacySelection=false){
 const authored=source;
 if(typeof source==='string'&&/^\s*(style|paint|math|describe|liveMath)\(/.test(source))source=require('./paint.cjs')(source).source;
 const original=source;
 source=require('./model-short.cjs')(source,legacySelection);
 const shortened=source!==original;
 source=require('./formulas.cjs')(source);
 if(typeof source==='string'){
  source=source.replace(/;\s*$/,'').replace(/^(waves\([^,]+,\s*)staged(?=\s*,)/,(_,prefix)=>prefix+'1');
 }
 const figure=require('./figure.cjs').parseFigure(source,sampled);
 if(shortened&&figure?.spec.kind==='model')figure.spec.short=true;
 if(figure)return classic?{...figure,classic}:figure;
 if(typeof source==='string'&&source.startsWith('space()'))return require('./space-model.cjs').spatialModel(source,{parseStatement,number,arity,style,identifier,reserved});
 check(typeof source==='string'&&source.length<=8192,'Drawing source must be at most 8192 characters');
 const points=[],shapes=[],readouts=[],tracks=[],traces=[],by=new Map();
 const fixedSlides=new Map(),symbols=[],plots=[],names=new Set(),objects=new Map(),arcStarts=new Map();
 let once=false,locked=false,fit=false,spec,viewport,seconds=6,coordinates='geometry',count=0,internal=0;
 const ref=id=>{check(by.has(id),'Unknown point '+id+' (define it first)');return id};
 function movingPoints(){
  const moving=new Set();
  for(const p of points){
   const refs=[p.point,p.center,...p.points||[],...p.line||[]];
   if(p.type==='free'||p.type==='slider'||math.conditional(p)||refs.some(k=>moving.has(k)))moving.add(p.id);
  }
  return moving;
 }
 function fixed(id){
  const n=by.get(ref(id));
  if(n.type==='fixed')return n.at;
  check(!movingPoints().has(id),id+' must be a fixed center');
  return math.evaluate({points},math.initial({points,groups:[]}))[id];
 }
 function add(id,data,attrs={}){
  check(identifier.test(id)&&!reserved.has(id)&&!['none','reveal','toString'].includes(id),'Invalid point name '+id);
  check(!by.has(id)&&!objects.has(id),'Duplicate point '+id);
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
 function transform(a,centerId,matrix){
  if(centerId&&movingPoints().has(centerId)){
   const point=ref(a),center=ref(centerId);
   check(![point,center].some(id=>math.conditional(by.get(id))),'A conditional intersection cannot define another point');
   // R(P - C) + C = R(P) + (I - R)C. The midpoint averages the doubled terms.
   const term=(point,matrix)=>helper({type:'affine',point,matrix:matrix.map(row=>math.mul(row,2)),offset:[0,0]});
   const complement=matrix.map((row,i)=>row.map((v,j)=>Number(i===j)-v));
   return {type:'midpoint',points:[term(point,matrix),term(center,complement)]};
  }
  const center=centerId?fixed(centerId):[0,0];
  return {type:'affine',point:ref(a),matrix,offset:math.sub(center,matrix.map(row=>math.dot(row,center)))};
 }
 function order(raw){
  const n=number(raw);
  check(Number.isInteger(n)&&n>=3&&n<=12,'Use an integer polygon order from 3 to 12');
  return n;
 }
 function point(c){
  const {op,args}=c;
  const [a,b,d]=args;
  switch(op){
   case 'point':arity(c,2);return {type:'fixed',at:args.map(raw=>{
    if(numeric.test(raw)||/^(?:NaN|[-+]?Infinity)$/.test(raw))return number(raw);
    const v=require('./lab-api.cjs')('light').expr(raw,[])();
    check(Number.isFinite(v),'Expected a finite coordinate');
    return v;
   })};
   case 'meetSegments':arity(c,4);return {type:'meet',points:args.map(ref),finite:true};
   case 'meet':{
    arity(c,4);const ids=args.map(ref),moving=movingPoints();
    if(ids.some(id=>moving.has(id)))return {type:'meet',points:ids};
    return {type:'fixed',at:require('./euclid.cjs').meet(...ids.map(fixed))};
   }
   case 'incenter':arity(c,3);return {type:'incenter',points:args.map(ref)};
   case 'circum':{
    arity(c,3);
    const moving=movingPoints();
    if(!args.some(id=>moving.has(id)))return {type:'fixed',at:require('./euclid.cjs').circum(...args.map(fixed))};
    const bisect=(x,y)=>[helper(point({op:'mid',args:[x,y]})),helper(point({op:'local',args:[x,y,'.5','.5']}))];
    return {type:'meet',points:[...bisect(a,b),...bisect(a,d)]};
   }
   case 'intersect':{
    arity(c,5);
    const centers=[ref(a),ref(d)],radii=[number(b),number(args[3])],side=number(args[4]);
    const moving=movingPoints();
    if(centers.some(id=>moving.has(id)))return {type:'circle-intersection',points:centers,radii,side};
    return {type:'fixed',at:require('./euclid.cjs').intersect(fixed(a),radii[0],fixed(d),radii[1],side)};
   }
   case 'contact':{
    arity(c,4);
    return {type:'contact',points:[ref(b),ref(a)],radii:[number(d)],side:number(args[3])};
   }
   case 'intersectLine':{
    arity(c,5);
    return {type:'line-circle-intersection',points:[ref(a),ref(b),ref(d)],radii:[number(args[3])],side:number(args[4])};
   }
   case 'ortho':arity(c,3);fixed(a);fixed(b);return {type:'orthocenter',points:args.map(ref)};
   case 'ray':{
    arity(c,4);
    const start=number(d),limit=number(args[3]);
    check(limit>0&&start>=0&&start<=limit,'Use a positive ray limit and a start inside it');
    const end=helper(point({op:'scale',args:[b,args[3],a]}));
    return {type:'slider',points:[ref(a),end],fraction:start/limit,limits:[0,1]};
   }
   case 'slide':{
    check([2,3,5].includes(args.length),'slide expects (A,B), (A,B,start) or (A,B,start,min,max)');
    const moving=movingPoints(),ids=[ref(a),ref(b)],t=d===undefined?.5:number(d);
    if(ids.some(id=>moving.has(id))){
     check(a!==b,'Use distinct segment endpoints');
     const [lo,hi]=args.length===5?args.slice(3).map(number):[0,1];
     check(0<=lo&&lo<hi&&hi<=1,'Use increasing slide bounds in [0,1]');
     check(lo<=t&&t<=hi,'Use a start fraction within the slide bounds');
     return {type:'slider',points:ids,fraction:t,limits:[lo,hi]};
    }
    const start=fixed(a),end=fixed(b);
    const along=f=>math.add(start,math.mul(math.sub(end,start),f));
    fixedSlides.set(c.id,{along,limits:args.length===5?args.slice(3).map(number):[0,1]});
    if(args.length===5){
     const [lo,hi]=fixedSlides.get(c.id).limits;
     check(0<=lo&&lo<hi&&hi<=1,'Use increasing slide bounds in [0,1]');
     check(lo<=t&&t<=hi,'Use a start fraction within the slide bounds');
     const from=along(lo),to=along(hi);
     check(math.norm(math.sub(from,to))>.0001,'Slide bounds must define a nondegenerate segment');
     return {type:'free',initial:along(t),domain:{type:'segment',start:from,end:to}};
    }
    check(t>=0&&t<=1&&math.norm(math.sub(start,end))>.0001,'Use distinct endpoints and a fraction in [0,1]');
    return {type:'free',initial:along(t),domain:{type:'segment',start,end}};
   }
   case 'arc':{
    arity(c,4,5);
    const center=fixed(a),radius=number(b),start=number(d),end=number(args[3]);
    check(radius>=.001&&end>start&&end-start<=360&&Math.abs(start)<=360,'Use a positive radius and an increasing arc up to 360 degrees');
    const initialAngle=args.length===5?number(args[4]):start;
    check(initialAngle>=start&&initialAngle<=end,'Use an initial angle within the arc');
    arcStarts.set(c.id,initialAngle);
    const t=initialAngle*Math.PI/180;
    return {type:'free',initial:math.add(center,[radius*trig(Math.cos(t)),radius*trig(Math.sin(t))]),domain:{type:'arc',center,radius,start,end}};
   }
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
   case 'nearest':arity(c,3);return {type:'nearest',points:args.map(ref)};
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
   case 'local':{
    arity(c,4);
    const x=number(d),y=number(args[3]);
    // The basis is AB and its counterclockwise quarter-turn.
    const result=transform(b,a,[[x,-y],[y,x]]);
    if(result.type==='affine'&&by.get(b).domain?.type==='circle')result.radialBounds=true;
    return result;
   }
   case 'vertex':{
    arity(c,4);
    const n=order(d),i=number(args[3]);
    check(Number.isInteger(i)&&i>=0&&i<n,'Vertex index must be an integer from 0 to '+(n-1));
    const angle=2*Math.PI*i/n;
    return point({op:'local',args:[a,b,String(trig(Math.cos(angle))),String(trig(Math.sin(angle)))]});
   }
   case 'rotate':case 'scale':{
    arity(c,2,3);
    const k=number(b),t=k*Math.PI/180;
    const matrix=op==='scale'?[[k,0],[0,k]]:[[trig(Math.cos(t)),-trig(Math.sin(t))],[trig(Math.sin(t)),trig(Math.cos(t))]];
    return transform(a,d,matrix);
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
  const {op,args,mods}=c,attrs=style(mods.filter(m=>m!=='rounded'),false);
  if(mods.includes('rounded')){
   check(op==='polygon'||op==='triangle','Only polygons support rounded outlines');
   attrs.rounded=true;
  }
  const type=op==='right'?'right-angle':op==='triangle'?'polygon':op;
  if(op==='triangle')arity(c,3);
  if(attrs.fill){check(['polygon','circle'].includes(type),'Only polygons and circles support fill');attrs.fill=attrs.color||'primary'}
  const base={id:'shape-'+(shapes.length+1),type,color:['vector','polygon','circle'].includes(type)?'primary':'ink',...attrs};
  if(type==='circle'){
   arity(c,2);
   const center=ref(args[0]),rim=args[1];
   const moving=by.has(rim)&&movingPoints();
   if(moving&&(moving.has(center)||moving.has(rim)))shapes.push({...base,center,through:rim});
   else shapes.push({...base,center,radius:moving?math.norm(math.sub(fixed(center),fixed(rim))):number(rim)});
  }
  else{
   if(type==='polygon')arity(c,3,12);
   else arity(c,type==='right-angle'?3:2);
   shapes.push({...base,points:args.map(ref)});
  }
 }
 // Lower point expressions once. The existing model handles dependency
 // tracking, motion, and all three SVG modes without a runtime interpreter.
 let expressions,guides=false,rangeLabels=false;
 function lower(node){
  if(typeof node==='string')return node;
  const {id,op,args,mods}=node;
  check(!id&&!mods.length,'Name a point separately to style it');
  check(['point','mid','foot','nearest','meet','meetSegments','incenter','circum','contact','intersect','intersectLine','ortho','mix','sum','diff',
   'centroid','reflect','local','vertex','rotate','scale','translate','shift','map'].includes(op),
   'Expected a point expression, got '+op+' (name draggable points separately)');
  const inputs=args.map(lower);
  const key=op+'('+inputs.join(',')+')';
  if(expressions.has(key))return expressions.get(key).id;
  check(!inputs.some(v=>by.has(v)&&math.conditional(by.get(v))),'A conditional intersection cannot define another point');
  const data=point({op,args:inputs});
  check(points.length<48,'Too many points after expansion');
  const p={id:'inline-'+(expressions.size+1),...data,visible:false,label:null};
  points.push(p);by.set(p.id,p);expressions.set(key,p);
  return p.id;
 }
 function compose(c){
  if(c.op==='angleBisector'||c.op==='externalBisector'){
   arity(c,3);
   check(!c.id&&c.args.every(v=>typeof v==='string'),'Use three named points, vertex first');
   const [a,b,d]=c.args.map(ref);
   const center={op:'incenter',args:[a,b,d],mods:[]};
   const tip=c.op==='angleBisector'?center:{op:'local',args:[a,center,'0','1'],mods:[]};
   return compose({op:'line',args:[a,tip],mods:c.mods});
  }
  if(c.op==='bisector'){
   arity(c,2);
   check(!c.id&&c.args.every(v=>typeof v==='string'),'Use bisector(A,B) with named points');
   const [a,b]=c.args.map(ref);
   check(a!==b,'Use distinct segment endpoints');
   // The midpoint and a quarter-turn of the half-segment define the line.
   // Lower to existing operators so motion and export use the same graph.
   return compose({op:'line',args:[
    {op:'mid',args:[a,b],mods:[]},
    {op:'local',args:[a,b,'.5','.5'],mods:[]}
   ],mods:c.mods});
  }
  if(c.op==='square'){
   arity(c,2);
   check(!c.id&&c.args.every(v=>typeof v==='string'),'Use square(A,B) with named points');
   const [a,b]=c.args.map(ref);
   check(a!==b,'Use distinct segment endpoints');
   // The right side of a directed edge is exterior on a counterclockwise boundary.
   const corner=x=>({op:'local',args:[a,b,x,'-1'],mods:[]});
   return compose({op:'polygon',args:[a,b,corner('1'),corner('0')],mods:c.mods});
  }
  if(c.op==='regular'){
   arity(c,3,4);
   const [center,rim,raw,stride='1']=c.args;
   check(!c.id&&c.args.every(v=>typeof v==='string'),'Use regular(center,rim,order[,step]) with named points');
   check(ref(center)!==ref(rim),'Use distinct center and rim points');
   const n=order(raw),step=number(stride);
   check(Number.isInteger(step)&&step>0&&2*step<n,'Use a positive integer step smaller than half the order');
   // Each orbit closes independently, e.g. a six-point star is two triangles.
   const seen=new Set();
   for(let start=0;start<n;start++){
    if(seen.has(start))continue;
    const args=[];
    for(let i=start;!seen.has(i);i=(i+step)%n){
     seen.add(i);
     args.push(i===0?rim:{op:'vertex',args:[center,rim,raw,String(i)],mods:[]});
    }
    compose({op:'polygon',args,mods:c.mods});
   }
   return;
  }
  if(c.op==='median'||c.op==='altitude'){
   guides=true;
   arity(c,3);
   const [vertex,a,b]=c.args;
   check(c.args.every(v=>typeof v==='string'),'Use three named points for '+c.op);
   c.args.forEach(ref);
   const height=c.op==='altitude';
   const end={op:height?'foot':'mid',args:height?[vertex,a,b]:[a,b],mods:[]};
   const pointOnly=m=>sides.includes(m)||m==='hide';
   const placement=c.mods.filter(pointOnly);
   check(c.id||!placement.length,'Name the guide endpoint before styling it');
   const extend=c.mods.includes('extend');
   check(!extend||height,'Use .extend on an altitude');
   const attrs=style(c.mods.filter(m=>!pointOnly(m)&&m!=='extend'),false);
   check(!attrs.fill,'A guide cannot be filled');
   const color=attrs.color||(height?'tertiary':'secondary');
   if(c.id)command({...end,id:c.id,mods:[color,...placement]});
   const target=c.id||end;
   compose({op:'segment',args:[vertex,target],mods:[color,...(attrs.dashed?['dash']:[])]});
   if(height){
    // Use the side vector rather than an endpoint. H can pass through A or B.
    const foot=shapes.at(-1).points[1];
    if(extend){
     const nearest=helper({type:'nearest',points:[foot,a,b]});
     shapes.push({id:'shape-'+(shapes.length+1),type:'segment',points:[foot,nearest],color:'muted',dashed:true});
    }
    const direction=helper(combine(foot,helper(combine(b,a,1,-1)),1,1));
    shapes.push({id:'shape-'+(shapes.length+1),type:'right-angle',points:[direction,foot,vertex],color});
   }
   return;
  }
  if(!c.args.some(a=>typeof a!=='string'))return command(c);
  check(!['ray','slide','drag','ring','on','arc','inverse'].includes(c.op),'Name control inputs separately');
  check(c.id||['segment','line','vector','circle','polygon','triangle','right'].includes(c.op),
   'Use inline points in a shape or point definition');
  expressions??=new Map();
  for(const p of expressions.values())by.set(p.id,p);
  command({...c,args:c.args.map(lower)});
  for(const p of expressions.values())by.delete(p.id);
 }
 function command(c){
  const {op,args,mods,id}=c;
  const [a,b]=args;
  if(!id&&['tangent','normal','secant','project'].includes(op)){
   check(count===1&&!mods.length,'Start a separate drawing for '+op);
   spec=study(c);return;
  }
  if(!id&&op==='drive'){
   arity(c,1,2);
   const target=by.get(ref(a));
   check(!mods.length&&!target.driver,'Use drive once on an unstyled derived point');
   const parents=target.type==='midpoint'?target.points:target.type==='affine'?[target.point]:[];
   check(parents.length&&new Set(parents).size===parents.length&&parents.every(k=>['free','fixed'].includes(by.get(k)?.type)),
    'Use drive on a midpoint or an invertible transform of direct controls');
   const free=parents.filter(k=>by.get(k).type==='free');
   check(b?free.includes(b):free.length===1,'Specify drive(target,freePoint) for an ambiguous inverse');
   if(target.matrix){
    const [[a,b],[c,d]]=target.matrix;
    check(Math.abs(a*d-b*c)>1e-12,'Cannot drive a singular transform');
   }
   target.driver=b||free[0];return;
  }
  if(!id&&['inside','outside','halfplane','distanceBand'].includes(op)){
   arity(c,op==='inside'||op==='outside'?3:4);
   const target=by.get(ref(a));
   check(!mods.length&&target.domain?.type==='box','Apply constraints to a named drag point');
   const rules=target.domain.rules??=[];
   check(rules.length<8,'At most eight constraints per control');
   if(op==='halfplane'){
    const [x,y,k]=args.slice(1).map(number);
    check(Math.hypot(x,y)>1e-8,'Half-plane normal must be nonzero');
    rules.push({normal:[x,y],offset:k});
   }else{
    const center=fixed(b),r=number(args[2]);
    const min=op==='inside'?0:r,max=op==='outside'?null:op==='distanceBand'?number(args[3]):r;
    check(r>0&&(max===null||max>min),'Expected positive constraint radii in increasing order');
    rules.push({center,min,max});
   }
   check(math.norm(math.sub(math.constrain(target.initial,target.domain,target.initial),target.initial))<1e-8,'Initial point violates constraint');
   return;
  }
  if(!id&&Object.hasOwn(motions,op)){
   check(!mods.length,'Motion has no style modifiers');
   const target=spec?null:by.get(ref(a));
   if(spec)check(spec.kind==='curve'?(a==='P'||a==='Q'&&Array.isArray(spec.at)):a==='direction','Unknown study control '+a);
   else check(target.type==='free'||target.type==='slider',a+' must be a free point');
   check(!tracks.some(t=>t.id===a),'Duplicate motion for '+a);
   check(tracks.length<8,'At most 8 simultaneous tracks');
   const values=args.slice(1).map(number);
   if(target?.type==='slider'||op==='move'&&fixedSlides.has(a)&&args.length===2){
    check(op==='move'&&args.length===2,'Use move('+a+',fraction) for a moving segment');
    const [lo,hi]=target.limits||fixedSlides.get(a).limits;
    check(values[0]>=lo&&values[0]<=hi,'Motion fraction outside slide bounds');
    if(target.type==='slider')tracks.push({id:a,op:'fraction',values});
    else tracks.push({id:a,op,values:fixedSlides.get(a).along(values[0])});
    return;
   }
   if(spec){check(op==='move','Use move for a study');arity(c,2)}
   else{
    const {domain,arity:expected}=motions[op];
    check(target.domain.type===domain||op==='move'&&target.domain.type==='segment'||op==='swing'&&target.domain.type==='arc',domain==='circle'?'Use on(center,radius,degrees) for angular motion':'Use drag for Cartesian motion');
    if(op==='spin'&&args.length===2)check(Number.isInteger(values[0])&&Math.abs(values[0])>=1&&Math.abs(values[0])<=8,'Use 1 to 8 signed turns');
    else arity(c,expected);
   }
   tracks.push({id:a,op,values});return;
  }
  if(!id&&op==='lock'){
   arity(c,0);
   check(!locked&&!mods.length,'Use lock() once without modifiers');
   check(tracks.length&&spec?.kind!=='projection','Put lock() after construction or curve motion');
   locked=true;return;
  }
  if(!id&&op==='once'){
   check(!args.length&&!mods.length&&!once,'Use once() once per animation');
   once=true;return;
  }
  if(!id&&op==='during'){
   arity(c,3,4);
   const track=tracks.find(t=>t.id===a);
   check(track&&!track.timing&&!mods.length,'Place during after its motion, once per control');
   const start=number(b),end=number(args[2]),ease=args[3]||'smooth';
   check(start>=0&&start<end&&end<=1,'Expected an increasing interval within [0,1]');
   check(['smooth','linear'].includes(ease),'Use smooth or linear easing');
   track.timing={start,end,ease};return;
  }
  if(!id&&op==='time'){
   arity(c,1);seconds=number(a);check(!mods.length&&seconds>=.5&&seconds<=30,'Use time(seconds) from 0.5 to 30');return;
  }
  if(spec){
   check(!id&&!mods.length,'No point declarations or styles on a study');
   if(op==='domain'&&spec.kind==='curve'){arity(c,2);spec.domain=args.map(number)}
   else if(op==='equation'&&spec.kind==='curve'){arity(c,0);spec.showFunction=true}
   else if(op==='axes'&&spec.kind==='curve')arity(c,0);
   else if(op==='read'){
    arity(c,1,4);
    if(spec.kind==='curve'&&args.some(v=>Number.isFinite(Number(v))))fail('Use quantity names in read(x,slope). Set the initial coordinate in tangent or secant.');
    spec.readouts=args;
   }
   else fail('Unsupported study option '+op);
   return;
  }
  if(['segment','vector','line','polygon','triangle','circle','right'].includes(op)){
   if(id)check(identifier.test(id)&&!reserved.has(id)&&!by.has(id)&&!objects.has(id),'Invalid or duplicate shape name '+id);
   shape(c);
   if(id)objects.set(id,shapes.at(-1));
   return;
  }
  if(id){
   const optional=mods.includes('optional');
   const missing=args.some(value=>by.has(value)&&(math.conditional(by.get(value))||by.get(value).optional));
   check(!missing||optional,'A conditional intersection requires .optional on a dependent point');
   check(!optional||missing&&['mid','shift','foot'].includes(op),'Use .optional on mid, foot or shift with a conditional input');
   const data=point(c),attrs=style(mods.filter(m=>m!=='optional'),true);
   if(optional)data.optional=true;
   if(data.side!==undefined&&!attrs.labelSide){
    attrs.labelSide=!classic&&data.type==='line-circle-intersection'?'chord':data.side===1?'above':'below';
   }
   add(id,data,attrs);return;
  }
  if(op==='copies'){
   arity(c,5,10);
   const depth=number(a),ratio=number(b),vertices=args.slice(2).map(fixed),attrs=style(mods,false);
   check(Number.isInteger(depth)&&depth>=0&&ratio>0&&ratio<1,'Use a nonnegative depth and a contraction in (0,1)');
   const count=vertices.length**depth;
   check(count+plots.length<=256&&count*vertices.length<=1280,'Copy expansion exceeds the path budget');
   function visit(poly,n){
    if(n===0){
     plots.push({samples:poly,color:attrs.color||'primary',dashed:!!attrs.dashed,closed:true,filled:!!attrs.fill});
     return;
    }
    for(const p of poly)visit(poly.map(q=>q.map((v,i)=>p[i]+ratio*(v-p[i]))),n-1);
   }
   visit(vertices,depth);
   return;
  }
  if(op==='field'||op==='slopes'){
   const slopes=op==='slopes',api=require('./lab-api.cjs')('light');
   arity(c,slopes?7:8);
   const attrs=style(mods,false);
   check(!attrs.fill&&!attrs.dashed,'Use a color for field elements');
   const [x0,x1,y0,y1,n,m]=args.slice(-6).map(number);
   check(x0<x1&&y0<y1&&[n,m].every(i=>Number.isInteger(i)&&i>=2)&&n*m<=256,'Use increasing bounds and a grid with 2–256 samples per axis and at most 256 total');
   const U=slopes?()=>1:api.expr(a,['x','y']),V=api.expr(slopes?a:b,['x','y']);
   const dx=(x1-x0)/(n-1),dy=(y1-y0)/(m-1),r=Math.min(dx,dy)*.23;
   for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const x=x0+i*dx,y=y0+j*dy,u=U(x,y),v=V(x,y),length=Math.hypot(u,v);
    if(!length||!Number.isFinite(length))continue;
    const at=(along,side=0)=>[x+r*(along*u-side*v)/length,y+r*(along*v+side*u)/length].map(trig);
    const samples=[at(-1),at(1)];
    if(!slopes)samples.push(at(.32,.33),at(1),at(.32,-.33));
    plots.push({samples,color:attrs.color||'muted',dashed:false});
   }
   check(plots.length<=260,'Field expansion exceeds the path budget');
   return;
  }
  if(op==='plot'||op==='bezier'){
   arity(c,3,op==='plot'?4:3);
   const attrs=style(mods,false);
   check(!attrs.fill&&plots.filter(p=>!p.closed&&p.samples.length>5).length<4,'Use up to four unfilled paths');
   let sample;
   if(op==='plot'&&(args.length===4||!['sin','cos','decay'].includes(a))){
    const api=require('./lab-api.cjs')('light'),watch=[];
    const curve=args.length===4,variable=curve?'t':'x';
    const lo=api.expr(args.at(-2),[])(),hi=api.expr(args.at(-1),[])();
    check(Number.isFinite(hi-lo)&&hi>lo,'Use increasing finite plot bounds');
    const X=curve?api.expr(a,[variable],watch):x=>x,Y=api.expr(curve?b:a,[variable],watch);
    for(let i=0;i<256;i++)for(const f of watch){
     const x=lo+(hi-lo)*i/256,y=lo+(hi-lo)*(i+1)/256;
     check(api.zeroBetween(f,x,y)===null,'Detected plot discontinuity. Split the interval.');
    }
    sample=t=>{const x=lo+t*(hi-lo);return [X(x),Y(x)]};
   }else if(op==='plot'){
    const lo=number(b),hi=number(args[2]);
    check(['sin','cos','decay'].includes(a)&&hi>lo,'Use plot(sin|cos|decay,min,max)');
    sample=t=>{
     const x=lo+t*(hi-lo);
     return [x,a==='decay'?Math.exp(-x):Math[a](x)];
    };
   }else{
    const [p,q,r]=args.map(fixed);
    sample=t=>p.map((x,i)=>(1-t)**2*x+2*t*(1-t)*q[i]+t*t*r[i]);
   }
   const samples=Array.from({length:257},(_,i)=>sample(i/256).map(trig));
   check(samples.every(p=>p.every(v=>Number.isFinite(v)&&Math.abs(v)<=100)),'Plot outside coordinate limits');
   plots.push({samples,color:attrs.color||'primary',dashed:!!attrs.dashed});
   return;
  }
  if(op==='trace'){
   arity(c,1);
   const attrs=style(mods,false);
   check(!attrs.fill,'Traces do not support fill');
   check(traces.length<4,'At most four traces');
   check(!math.conditional(by.get(ref(a)))&&!by.get(a).optional,'A conditional intersection cannot define a trace');
   traces.push({point:ref(a),color:attrs.color||'muted',dashed:!!attrs.dashed});return;
  }
  if(op==='path'||op==='vectors'){
   arity(c,2,32);
   for(let i=1;i<args.length;i++)shape({op:op==='path'?'segment':'vector',args:args.slice(i-1,i+1),mods});
   return;
  }
  if(op==='names'&&mods.length===1&&['range','joint'].includes(mods[0]))rangeLabels=mods[0];
  else check(!mods.length,'Unexpected modifier on '+op);
  switch(op){
   case 'style':{
    arity(c,2);
    const object=by.get(a)||objects.get(a);
    check(object&&roles.includes(b),'Choose a named object and a semantic color');
    object.color=b;if(object.fill)object.fill=b;break;
   }
   case 'note':case 'symbol':{
    arity(c,2,3);
    const target=by.get(a)||objects.get(a);
    check(target&&(by.has(a)||['line','segment','vector','circle'].includes(target.type)),'Expected a named point, line, segment, vector or circle');
    const side=args[2]||(sides.includes(target.labelSide)?target.labelSide:undefined);
    check(!side||sides.includes(side),'Expected above, below, left or right');
    check(!symbols.some(label=>label.target===target.id),'Use one symbol per object');
    if(op==='note')check(by.has(a),'Use a named point for a note');
    symbols.push({id:a,target:target.id,...(op==='note'?{note:true}:{}),text:require('./smart-labels.cjs').readSymbol(b),...(side?{side}:{})});
    break;
   }
   case 'label':{
    arity(c,2);check(identifier.test(b)&&b.length<=24,'Expected a short label identifier');
    by.get(ref(a)).label=b;names.add(a);break;
   }
   case 'hide':case 'show':{
    arity(c,1);
    const object=objects.get(a);
    if(object)object.hidden=op==='hide';
    else by.get(ref(a)).visible=op==='show';
    break;
   }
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
 const origins=[];
 const prefix=typeof authored==='string'&&original!==authored?authored.trimEnd().length-original.length:0;
 let ordinal=0;
 let expanded;
 try{expanded=expandDefinitions(source,origins)}
 catch(error){if(prefix)error.prefix=prefix;throw error}
 for(const [index,line] of expanded.split(/\r?\n/).entries()){
  for(const raw of line.split('#')[0].split(';')){
   if(!raw.trim())continue;
   try{
    check(++count<=128,'Too many statements');
    const lists=[points,shapes,tracks,traces,readouts],start=lists.map(list=>list.length);
    check(!raw.includes('inline-'),'Name intermediate points explicitly to reference them');
    compose(parseStatement(raw.trim().replace(/^([A-Za-z_]\w*)\.(hide|show)$/,'$2($1)')));
    lists.forEach((list,k)=>{for(let i=start[k];i<list.length;i++)mark(list[i],index+1)});
   }
   catch(e){
    const location=origins[ordinal]||{ordinal};
    if(prefix)location.prefix=prefix;
    throw Object.assign(TypeError('Drawing line '+(index+1)+': '+e.message),location);
   }
   ordinal++;
  }
 }
 if(!spec){
  if(plots.length&&!points.length)helper({type:'fixed',at:plots[0].samples[0]});
  check(points.length>0,'Define a point first, for example A=drag(1,2)');
  for(let i=shapes.length-1;i>=0;i--){
   if(shapes[i].hidden)shapes.splice(i,1);
   else delete shapes[i].hidden;
  }
  const visibleSymbols=symbols.filter(label=>by.has(label.target)||shapes.some(shape=>shape.id===label.target));
  spec={kind:'construction',id:'drawing',title:'Geometric construction',coordinates,points,shapes,readouts,
   viewport:viewport||autoView(points,shapes,coordinates,plots),...(visibleSymbols.length?{symbols:visibleSymbols}:{})};
 }
 if(locked&&spec.kind==='construction'){
  const tracked=new Set(tracks.map(t=>t.id));
  check(points.some(p=>p.visible!==false&&(tracked.has(p.id)||p.draggable&&tracked.has(p.point))),
   'lock() requires a visible tracked handle');
 }
 for(const t of tracks)check(!by.get(t.id)?.domain?.rules,'Automatic motion on a restricted point requires a feasible path');
 if(once||tracks.some(t=>t.timing)){
  check(once&&tracks.length&&spec.kind==='construction','Use once() with planar motion for scheduled tracks');
 }
 const drawing={spec,tracks,seconds,...(once?{once:true}:{}),...(locked?{locked:true}:{})};
 prepareTracks(drawing,traces,arcStarts);
 if(plots.length){
  check(plots.filter(p=>!p.closed&&p.samples.length>5).length+traces.length<=4,'At most four plots and traces');
  spec.traces=[...plots,...(spec.traces||[])];
 }
 if(fit||names.size)require('./layout-drawing.cjs').layout(drawing,names,fit,(p,s,c)=>autoView(p,s,c,plots),classic,guides||!!expressions,rangeLabels);
 return drawing;
}

// Fit actual initial geometry, declared drag domains and circles. Keep equal scale.
function autoView(points,shapes,coordinates,plots=[]){
 const locations=math.evaluate({points},math.initial({points,groups:[]}));
 const samples=points.filter(p=>!p.id.startsWith('aux-')&&p.type!=='meet').map(p=>locations[p.id]).filter(Boolean);
 for(const plot of plots)samples.push(...plot.samples);
 if(coordinates==='cartesian')samples.push([0,0]);
 function include(center,r){
  samples.push(center.map(x=>x-r),center.map(x=>x+r));
 }
 for(const {domain:d} of points)if(d){
  if(d.type==='segment')samples.push(d.start,d.end);
  else if(d.type==='box')samples.push([d.x[0],d.y[0]],[d.x[1],d.y[1]]);
  else include(d.center,d.radius??d.max);
 }
 // The extrema of center ± distance on a pair of boxes occur at corners.
 function corners(id){
  const d=points.find(p=>p.id===id)?.domain;
  return d?.type==='box'?d.x.flatMap(x=>d.y.map(y=>[x,y])):[locations[id]];
 }
 for(const s of shapes)if(s.type==='circle'&&locations[s.center]){
  if(!s.through)include(locations[s.center],s.radius);
  else for(const center of corners(s.center))for(const rim of corners(s.through)){
   if(rim)include(center,math.norm(math.sub(center,rim)));
  }
 }
 for(const p of points)if(p.bounds){
  const radii=shapes.filter(s=>s.type==='circle'&&s.center===p.id).map(s=>s.radius||0);
  const endpoint=shapes.some(s=>s.type!=='line'&&!(s.type==='right-angle'&&p.id.startsWith('aux-'))&&s.points?.includes(p.id));
  if(!p.visible&&!radii.length&&!endpoint)continue;
  for(const i of [0,1])include(p.bounds.map(range=>range[i]),Math.max(0,...radii));
 }
 const axis=i=>{
  const v=samples.map(p=>p[i]),lo=Math.min(...v),hi=Math.max(...v),gap=Math.max(.4,(hi-lo)*.1);
  return [Math.max(-100,lo-gap),Math.min(100,hi+gap)];
 };
 return {x:axis(0),y:axis(1)};
}
module.exports={expandDrawing,expandDefinitions,parseStatement};
