import {sphere,torus} from './geometry3d.js';

// A bounded arithmetic grammar. Never evaluate source as JS.
const functions={sin:Math.sin,cos:Math.cos,tan:Math.tan,sinh:Math.sinh,cosh:Math.cosh,
 exp:Math.exp,log:Math.log,sqrt:Math.sqrt,abs:Math.abs};
function expression(source,variables='',resolve){
 const tokens=source.match(/\d+\.?\d*|\.\d+|[A-Za-z_]\w*|\S/g)||[];
 if(tokens.length>96)throw RangeError('Expression exceeds 96 tokens');
 let i=0;
 function atom(){
  const t=tokens[i++];
  if(t==='('||Object.hasOwn(functions,t)){
   if(t!=='('&&tokens[i++]!=='(')throw TypeError('Expected ( after '+t);
   const inner=sum();
   if(tokens[i++]!==')')throw TypeError('Expected closing parenthesis');
   return t==='('?inner:(a,b)=>functions[t](inner(a,b));
  }
  if(t==='pi')return ()=>Math.PI;
  if(t&&t.length===1&&variables.includes(t))return t===variables[0]?a=>a:(_,b)=>b;
  if(resolve&&t&&identifier.test(t)){
   const value=resolve(t);
   return ()=>value;
  }
  if(!Number.isFinite(Number(t)))throw TypeError('Unexpected term '+t);
  return ()=>Number(t);
 }
 function power(){
  if(tokens[i]==='-'){i++;const f=power();return (a,b)=>-f(a,b)}
  const f=atom();
  if(tokens[i]!=='^')return f;
  i++;const g=power();return (a,b)=>f(a,b)**g(a,b);
 }
 function binary(next,ops){
  let f=next();
  while(tokens[i]&&ops.includes(tokens[i])){
   const op=tokens[i++],left=f,right=next();
   f=(a,b)=>{
    const x=left(a,b),y=right(a,b);
    return op==='+'?x+y:op==='-'?x-y:op==='*'?x*y:x/y;
   };
  }
  return f;
 }
 function sum(){return binary(()=>binary(power,'*/'),'+-')}
 const f=sum();
 if(i!==tokens.length)throw TypeError('Unexpected token '+tokens[i]+' (use * to multiply)');
 return f;
}
const identifier=/^[A-Za-z]\w*$/;
const spatial=/^(surface|curve3|torus|sphere|ruled)\s*\(/;
const defaultCamera={azimuth:-.92,elevation:.42};

function fieldsOf(source){
 const fields=[];
 let start=0,depth=0;
 for(let i=0;i<source.length;i++){
  const char=source[i];
  if(char==='(')depth++;
  if(char===')')depth--;
  if(depth<0)throw TypeError('Remove the extra closing parenthesis');
  if(char===','&&depth===0){fields.push(source.slice(start,i).trim());start=i+1}
 }
 if(depth)throw TypeError('Add the missing closing parenthesis');
 fields.push(source.slice(start).trim());
 return fields;
}
function boundedNumber(source,resolve){
 return checkedNumber(expression(source,'',resolve)());
}
function checkedNumber(n){
 if(!Number.isFinite(n)||Math.abs(n)>1000)throw RangeError('Expected a finite value within ±1000');
 return n;
}
function parseSpatial(source,resolve,resolveObject){
 const head=spatial.exec(source);
 if(!head||source.length>1024)throw TypeError('Expected a spatial expression up to 1024 characters');
 const kind=head[1],lines=[];
 const camera={...defaultCamera};
 let material,view=false,model,projection=false,lit=false;
 const parts=source.split(/\.(?=[a-z])/);
 const args=parts.shift().slice(head[0].length);
 const number=t=>boundedNumber(t,resolve);
 const range=(a,b)=>{
  const pair=[number(a),number(b)];
  if(pair[1]-pair[0]<1e-5)throw RangeError('Expected increasing domain bounds');
  return pair;
 };
 const body=args.trimEnd().slice(0,-1);
 if(!args.trimEnd().endsWith(')'))throw TypeError('Expected closing parenthesis');
 const fields=fieldsOf(body);
 const [a,b,c,d,e,f,g]=fields;
 const n=fields.length;
 const full=[0,2*Math.PI];
 if(kind==='ruled'){
  if(n!==2||!resolveObject||!fields.every(s=>identifier.test(s)))throw TypeError('Use ruled(curveA,curveB) with two named curves');
  const curves=fields.map(resolveObject);
  if(curves.some(curve=>curve?.kind!=='curve3'))throw TypeError('Ruled surface requires two named curve3 curves');
  if(curves[0].u.some((bound,i)=>bound!==curves[1].u[i]))throw RangeError('Ruled curves must have matching parameter domains');
  model={curves,u:curves[0].u,v:[0,1]};
 }else if(kind==='surface'&&(n===1||n===3||n===5)){
  const u=n===1?[-2,2]:range(b,c);
  model={coords:['x','y',a],vars:'xy',u,v:n===5?range(d,e):u};
 }else if(kind==='surface'&&n===7)model={coords:[a,b,c],vars:'uv',u:range(d,e),v:range(f,g)};
 else if(kind==='curve3'&&(n===3||n===5))model={coords:[a,b,c],vars:'t',u:n===3?full:range(d,e)};
 else if(kind==='torus'&&n===2){
  const R=number(a),r=number(b);
  if(!(R>r&&r>0))throw RangeError('Expected major radius > minor radius > 0');
  model={radii:[R,r],u:full,v:full};
 }else if(kind==='sphere'&&n===1){
  const radius=number(a);
  if(radius<=0)throw RangeError('Expected positive radius');
  model={radii:[radius],u:full,v:[-Math.PI/2,Math.PI/2]};
 }else throw TypeError('Invalid arguments for '+kind);
 for(const s of parts){
  const m=/^([a-z]+)(?:\(([\s\S]*)\))?$/.exec(s.trim());
  if(!m)throw TypeError('Invalid modifier');
  const [,name,raw]=m;
  if(name==='view'&&!view&&raw&&fieldsOf(raw).length===2){
   const [az,el]=fieldsOf(raw).map(number);
   camera.azimuth=az*Math.PI/180;camera.elevation=el*Math.PI/180;view=true;
  }else if(model.v&&name==='mesh'&&raw&&!model.mesh){
   const counts=fieldsOf(raw).map(number);
   if(counts.length!==2||counts.some(n=>!Number.isInteger(n)||n<2||n>128)||counts[0]*counts[1]>8192)
    throw RangeError('Expected mesh dimensions from 2 to 128 and at most 8192 cells');
   model.mesh=counts;
  }else if(model.v&&name==='triangles'&&raw===undefined&&!model.triangles){
   model.triangles=true;
  }else if(model.v&&name==='adaptive'&&raw&&!model.adaptive){
   const tolerance=number(raw);
   if(tolerance<=0)throw RangeError('Expected positive adaptive tolerance');
   model.adaptive={tolerance,maxFaces:8192};
  }else if(name==='perspective'&&!projection&&raw&&fieldsOf(raw).length===2){
   const [distance,near]=fieldsOf(raw).map(number);
   if(!(distance>0&&near>0&&near<distance))throw RangeError('Expected camera distance > near > 0');
   camera.projection='perspective';camera.distance=distance;camera.near=near;projection=true;
  }else if(name==='light'&&!lit&&raw&&fieldsOf(raw).length===5){
   const [x,y,z,ambient,diffuse]=fieldsOf(raw).map(number);
   if(Math.hypot(x,y,z)<1e-12||ambient<0||diffuse<0||ambient>1||diffuse>1)throw RangeError('Expected nonzero light direction and ambient and diffuse in [0,1]');
   camera.lighting={direction:[x,y,z],ambient,diffuse};lit=true;
  }else if(kind==='curve3'&&name==='tube'&&raw&&model.tubeRadius===undefined){
   const radii=fieldsOf(raw).map(number),[radius,minor]=radii;
   if(radii.length>2||radii.some(r=>!(r>0)))throw RangeError('Expected positive tube radius');
   if(minor!==undefined)model.minorRadius=minor;
   model.tubeRadius=radius;
  }else if(model.v&&name==='normal'&&raw){
   const fields=fieldsOf(raw).map(number);
   if(fields.length!==3||fields[2]===0||fields.slice(0,2).some((t,i)=>t<[model.u,model.v][i][0]||t>[model.u,model.v][i][1]))
    throw RangeError('Expected normal(u,v,nonzeroLength) on the surface domain');
   if((model.normals??=[]).length>=16)throw RangeError('At most 16 surface normals');
   model.normals.push(fields);
  }else if(model.v&&['u','v'].includes(name)&&raw&&lines.length<8){
   const at=number(raw),[lo,hi]=model[name];
   if(at<lo||at>hi)throw RangeError('Parameter line outside domain');
   lines.push([name,at]);
  }else if(model.v&&['wireframe','shaded','translucent'].includes(name)&&raw===undefined&&!material)material=name;
  else throw TypeError('Unsupported or duplicate modifier '+name);
 }
 if(resolve&&model.coords){
  const entries=new Map();
  for(const coord of model.coords)expression(coord,model.vars,name=>{
   const value=resolve(name);
   entries.set(name,value);
   return value;
  });
  if(entries.size)model.constants=Object.fromEntries(entries);
 }
 const state={geometry:{kind,...model,lines},camera,zoom:1,material:material||(lines.length||model.radii?'translucent':'shaded')};
 if(model.normals){
  const evaluate=parameterization(state.geometry);
  state.geometry.normals=model.normals.map(([u,v,length])=>{
   const origin=evaluate(u,v);
   const derivative=(t,[lo,hi],fn)=>{
    const h=(hi-lo)*1e-5,a=Math.max(lo,t-h),b=Math.min(hi,t+h);
    const start=fn(a),end=fn(b);
    return end.map((x,i)=>(x-start[i])/(b-a));
   };
   const [x,y,z]=derivative(u,model.u,t=>evaluate(t,v));
   const [a,b,c]=derivative(v,model.v,t=>evaluate(u,t));
   const normal=[y*c-z*b,z*a-x*c,x*b-y*a],size=Math.hypot(...normal);
   if(!(size>1e-12&&size>1e-9*Math.hypot(x,y,z)*Math.hypot(a,b,c)))throw RangeError('Undefined normal at singular parameter');
   return {origin,end:origin.map((value,i)=>value+normal[i]*length/size)};
  });
 }
 if(resolve)Object.defineProperties(state.geometry,{
  preferredCamera:{value:view||projection||lit?camera:undefined},
  preferredMaterial:{value:material}
 });
 return state;
}
export function parameterization(model){
 if(model.radii)return (model.kind==='sphere'?sphere:torus)(...model.radii);
 if(model.curves){
  const [first,second]=model.curves.map(parameterization);
  return (u,v)=>{const a=first(u),b=second(u);return a.map((x,i)=>(1-v)*x+v*b[i])};
 }
 const functions=model.coords.map(s=>expression(s,model.vars,model.constants&& (name=>model.constants[name])));
 return (a,b)=>functions.map(f=>{
  const value=f(a,b);
  if(!Number.isFinite(value)||Math.abs(value)>1e5)throw RangeError('Undefined or excessive coordinate in the selected domain');
  return value;
 });
}

function call(source){
 const match=/^(show|point|chord|repeat|at|path|polygon)\s*\(([\s\S]*)\)$/.exec(source);
 if(match)return [match[1],fieldsOf(match[2])];
}
export function located(label,evaluate){
 if(!label)return evaluate();
 try{return evaluate()}
 catch(error){
  if(error.equationLocation)throw error;
  const local=new (error instanceof RangeError?RangeError:TypeError)(label+': '+error.message);
  local.equationLocation=true;
  throw local;
 }
}
const patternBudget=256;
function patternCost(model){
 if(model.kind==='pattern')return model.cost;
 return model.points?.length??1;
}
function transform(model,map){
 if(model.kind==='pattern')return {...model,items:model.items.map(item=>transform(item,map))};
 if(model.kind==='point')return {...model,position:map(model.position)};
 return {...model,points:model.points.map(map)};
}
function visibleObjects(model){
 return model.kind==='pattern'?model.items.flatMap(visibleObjects):[model];
}
function planar(model){
 const points=model.points??(model.position&&[model.position]);
 return points?.every(([, ,z])=>z===0);
}
function parseObjects(source){
 const definitions=new Map(),values=new Map(),pending=new Set();
 const statements=source.split(';').map(s=>s.trim());
 if(statements.at(-1)==='')statements.pop();
 let output,expanded=0;
 for(const [index,statement] of statements.entries()){
  const label='Statement '+(index+1);
  const assignment=/^([A-Za-z]\w*)\s*=\s*([\s\S]+)$/.exec(statement);
  if(!assignment){
   if(index!==statements.length-1||!statement)throw TypeError(label+': write a name = expression assignment or finish with show(...)');
   output={label,source:statement};
   continue;
  }
  const [,name,body]=assignment;
  if(definitions.has(name)||name==='pi'||Object.hasOwn(functions,name))
   throw TypeError(label+': choose a new name instead of '+name);
  definitions.set(name,{label:label+' ('+name+')',source:body});
 }
 function resolve(name){
  if(values.has(name))return values.get(name);
  if(!definitions.has(name))throw TypeError('Unknown reference '+name+'; define it or check its spelling');
  if(pending.has(name))throw TypeError('Cyclic reference to '+name+'; break the dependency');
  const definition=definitions.get(name);
  pending.add(name);
  const value=located(definition.label,()=>evaluate(definition.source));
  pending.delete(name);
  if(typeof value==='object'&&!value.location)Object.defineProperty(value,'location',{value:definition.label});
  values.set(name,value);
  return value;
 }
 const scalarExpression=source=>expression(source,'',name=>{
  const value=resolve(name);
  if(typeof value!=='number')throw TypeError('Expected a number for '+name+'; use a scalar parameter');
  return value;
 });
 const scalar=source=>checkedNumber(scalarExpression(source)());
 function object(source,accept,repair){
  const value=evaluate(source);
  if(!accept(value))throw TypeError(repair);
  return value;
 }
 const point=source=>object(source,value=>value.kind==='point','Expected a point; use point(...)');
 function evaluate(source){
  if(spatial.test(source))return parseSpatial(source,name=>scalar(name),resolve).geometry;
  if(identifier.test(source)&&source!=='pi')return resolve(source);
  const [name,args]=call(source)||[];
  if(name==='point'){
   if(args.length===2){
    const first=evaluate(args[0]),t=scalar(args[1]);
    if(typeof first==='number')return {kind:'point',position:[first,t,0]};
    if(first.kind!=='curve3')throw TypeError('Expected point(x,y) or point(curve,t)');
    if(t<first.u[0]||t>first.u[1])throw RangeError('Point parameter outside the curve domain');
    return {kind:'point',position:parameterization(first)(t)};
   }
   if(args.length===3){
    const first=evaluate(args[0]);
    const uv=args.slice(1).map(scalar);
    if(typeof first==='number')return {kind:'point',position:[first,...uv]};
    if(!first.v)throw TypeError('Expected a surface in point(surface,u,v); use a surface or three scalar coordinates');
    if(uv.some((n,i)=>n<first[i?'v':'u'][0]||n>first[i?'v':'u'][1]))
     throw RangeError('Point parameters outside the surface domain; choose values within u and v bounds');
    return {kind:'point',position:parameterization(first)(...uv)};
   }
   throw TypeError('Use point(x,y), point(x,y,z), or point(surface,u,v)');
  }
  if(name==='chord'){
   if(args.length!==2)throw TypeError('Use chord(point,point)');
   return {kind:'path',points:args.map(source=>point(source).position)};
  }
  if(name==='repeat'){
   if(args.length!==3&&args.length!==4)throw TypeError('Use repeat(count,seed,angle[,scale])');
   const count=scalarExpression(args[0])();
   if(!Number.isInteger(count)||count<1||count>64)throw RangeError('Choose an integer repeat count from 1 to 64');
   const seed=object(args[1],value=>['point','path','pattern'].includes(value.kind),
    'Expected a point, path or pattern as the repeat seed');
   const angle=scalar(args[2]),scale=args.length===4?scalar(args[3]):1;
   if(scale<=0)throw RangeError('Choose a positive repeat scale');
   const cost=count*patternCost(seed);
   if(expanded+cost>patternBudget)throw RangeError('Repeat expansion exceeds 256 vertices; reduce the counts');
   expanded+=cost;
   const items=Array.from({length:count},(_,index)=>{
    if(!index)return seed;
    const c=Math.cos(index*angle),s=Math.sin(index*angle),factor=scale**index;
    return transform(seed,([x,y,z])=>{
     const position=[factor*(c*x-s*y),factor*(s*x+c*y),z];
     if(position.some(n=>!Number.isFinite(n)||Math.abs(n)>1e5))throw RangeError('Reduce the scale or seed coordinates to keep the pattern bounded');
     return position;
    });
   });
   return {kind:'pattern',items,cost};
  }
  if(name==='at'||name==='polygon'||name==='path'){
   if(args.length!==(name==='at'?2:1))throw TypeError(name==='at'?'Use at(pattern,index)':'Use '+name+'(pattern)');
   const {items}=object(args[0],value=>value.kind==='pattern','Expected a pattern; use repeat(...)');
   if(name==='at'){
    const index=scalarExpression(args[1])();
    if(!Number.isInteger(index)||index<0||index>=items.length)throw RangeError('Choose a zero-based index from 0 to '+(items.length-1));
    return items[index];
   }
   const closed=name==='polygon';
   if(items.length<(closed?3:2)||items.some(item=>item.kind!=='point'))
    throw TypeError('Use a pattern of at least '+(closed?3:2)+' points for '+name);
   const points=items.map(item=>item.position);
   const distance=(a,b)=>Math.hypot(...a.map((value,i)=>value-b[i]));
   const tolerance=64*Number.EPSILON*Math.max(...points.map(([x,y])=>Math.hypot(x,y)));
   if(points.some((p,i)=>points.slice(0,i).some(q=>distance(p,q)<=tolerance)))
    throw RangeError('Pattern contains duplicate vertices; change the count, angle or scale');
   if(closed){
    const edge=distance(points[0],points[1]);
    if(points.some((p,i)=>Math.abs(distance(p,points[(i+1)%points.length])-edge)>1e-8*edge))
     throw RangeError('Polygon does not close regularly; use an angle of 2*pi/count and scale 1');
   }
   return {kind:'path',points,closed};
  }
  return scalar(source);
 }
 // Validate every named definition, including ones omitted from show().
 for(const name of definitions.keys())resolve(name);
 if(!output)throw TypeError('Finish the construction with show(object,...)');
 const objects=located(output.label,()=>{
  const parsed=call(output.source);
  const sources=parsed?.[0]==='show'?parsed[1]:[output.source];
  if(sources.length>8)throw RangeError('Show up to 8 objects');
  const models=sources.map(source=>object(source,value=>typeof value!=='number','Expected a drawable object in show(...)'));
  if(models.reduce((sum,model)=>sum+patternCost(model),0)>patternBudget)
   throw RangeError('Show up to 256 vertices; reduce the counts or the number of copies');
  return models.flatMap(visibleObjects);
 });
 const camera=objects.find(model=>model.preferredCamera)?.preferredCamera
  ??(objects.every(planar)?{azimuth:-Math.PI/2,elevation:Math.PI/2}:{...defaultCamera});
 const material=objects.find(model=>model.preferredMaterial)?.preferredMaterial
  ??(objects.some(model=>model.radii||model.lines?.length)?'translucent':'shaded');
 return {geometry:{kind:'construction',objects},camera,zoom:1,material};
}
export function parseEquation(source){
 if(source.length>1024)throw TypeError('Expected a spatial expression up to 1024 characters');
 if(source.includes(';')||/^[A-Za-z]\w*\s*=/.test(source)||/^repeat\s*\(/.test(source))return parseObjects(source);
 const state=parseSpatial(source);
 if(state.geometry.tubeRadius!==undefined)state.geometry={kind:'construction',objects:[state.geometry]};
 return state;
}
