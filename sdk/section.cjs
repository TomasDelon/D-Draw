// The same normalized plane and bounded offset drive both projections.
function parse(source){
 const env=new Map(),parts=source.trim().split(/[;\n]+/).map(x=>x.trim()).filter(Boolean);
 let line=0;
 function fail(message){throw TypeError('Section statement '+line+': '+message)}
 function value(raw){
  const t=raw.trim();
  if(env.has(t))return env.get(t);
  if(/^-?(?:\d+(?:\.\d+)?|\.\d+)$/.test(t)&&Math.abs(+t)<=1000)return +t;
  const m=/^(sphere|torus|helicoid|plane)\(([^()]*)\)$/.exec(t);
  if(!m)fail('Expected decimal, solid, plane or earlier name. Check '+t.slice(0,40));
  const args=m[2].split(',').map(value);
  if(!args.every(Number.isFinite))fail('Use numbers for dimensions and plane coefficients');
  if(m[1]==='plane'){
   if(args.length!==4)fail('Use plane(a,b,c,d) for ax+by+cz=d');
   const length=Math.hypot(...args.slice(0,3));
   if(length<1e-10)fail('Plane normal must be nonzero');
   return {normal:args.slice(0,3).map(x=>x/length),h:args[3]/length};
  }
  const [R,r,turns]=args;
  if(!(R>=.001))fail('Expected positive radius of at least .001');
  if(m[1]==='sphere'&&args.length===1)return {kind:'sphere',R,limit:R,size:R};
  if(m[1]==='torus'&&args.length===2&&R>r&&r>=.001)return {kind:'torus',R,r,limit:r,size:R+r};
  if(m[1]==='helicoid'&&args.length===3&&r>=.001&&Number.isInteger(turns)&&turns>=1&&turns<=3)
   return {kind:'helicoid',R,pitch:r,turns,limit:r*turns/2,size:Math.hypot(R,r*turns/2)};
  fail('Use sphere(R), torus(R,r) with R>r>0 or helicoid(radius,pitch,turns) with 1–3 turns');
 }
 for(const def of parts.slice(0,-1)){
  line++;
  const pair=/^([A-Za-z]\w*)\s*=\s*(.+)$/.exec(def);
  if(!pair||env.has(pair[1]))fail('Define each name once before use');
  env.set(pair[1],value(pair[2]));
 }
 line++;
 const match=/^cut\(\s*([a-zA-Z]\w*(?:\([^()]*\))?)\s*,\s*(?:z\s*=\s*)?([^()]*(?:\([^()]*\))?)\s*\)(.*)$/.exec(parts.at(-1));
 if(!match)fail('Use cut(solid,plane) or cut(solid,height)');
 const solid=value(match[1]),plane=value(match[2]);
 if(!solid.kind)fail('First argument must be a solid');
 if(!Number.isFinite(plane)&&!plane.normal)fail('Second argument must be a height or plane');
 const normal=plane.normal||[0,0,1];
 const distance=plane.h??plane;
 const h=Math.abs(Math.abs(distance)-solid.limit)<=16*Number.EPSILON*solid.limit?
  Math.sign(distance)*solid.limit:distance;
 if(solid.kind!=='sphere'&&(normal[0]||normal[1]||normal[2]!==1))fail('Use a horizontal height for a torus or helicoid');
 const limit=solid.limit;
 const rawAxis=Math.abs(normal[2])>.99?[normal[2],0,-normal[0]]:[-normal[1],normal[0],0];
 const axis=rawAxis.map(x=>x/Math.hypot(...rawAxis));
 const spec={axis,kind:'section',solid,normal,h,lo:-limit,hi:limit,az:-.92,el:.42,linked:false,inverse:false};
 const steps=[],flags=new Set(),suffix=/\.(linked|symbols|marker|inverse|radius|range|view|detail|measure|orbit|sweep|hold|once|loop)(?:\(([^()]*)\))?/y;
 for(let pos=0;pos<match[3].length;){
  suffix.lastIndex=pos;
  const option=suffix.exec(match[3]);
  if(!option||flags.has(option[1]))fail('Use .linked, .inverse, .radius, .range(min,max) or .view(azimuth,elevation) once each');
  const [,key,raw]=option;
  pos=suffix.lastIndex;
  if(['orbit','sweep','hold'].includes(key)){
   const args=raw?.split(',').map(value);
   if(args?.length!==({orbit:3,sweep:2,hold:1})[key]||!args.every(Number.isFinite))
    fail('Use .orbit(azimuthDelta,elevationDelta,seconds), .sweep(height,seconds) or .hold(seconds)');
   steps.push({kind:key,args});continue;
  }
  flags.add(key);
  if(key==='symbols'){if(raw!=='')fail('Use .symbols()');spec.symbols=true;continue;}
  if(key==='marker'){
   const angle=value(raw??'');
   if(solid.kind!=='sphere'||!Number.isFinite(angle))fail('Use .marker(degrees) on a sphere');
   spec.bearing=angle*Math.PI/180;continue;
  }
  if(key==='detail'||key==='measure'){
   if(solid.kind!=='sphere')fail('A rim detail or measurement requires a sphere');
   if(key==='measure'){
    if(raw===undefined)spec.measure=true;
    else{
     const unit=/^(mm|cm|m|km|μm|nm)(?:,\s*([0-4]))?$/.exec(raw.trim());
     if(!unit)fail('Use .measure or .measure(cm,2) with a length unit and 0–4 decimal places');
     spec.units={name:unit[1],digits:Number(unit[2]??2)};
    }
   }else{
    const factor=raw===undefined?3:value(raw);
    if(!(factor>=1.5&&factor<=12))fail('Choose detail magnification between 1.5 and 12');
    spec.detail=factor;
   }
   continue;
  }
  if(key==='loop'||key==='once'){
   if(raw!==undefined||pos!==match[3].length)fail('End the motion with .loop');
   continue;
  }
  if(key==='linked'||key==='inverse'||key==='radius'){
   if(raw!==undefined)fail(key+' takes no arguments');
   spec[key]=true;
  }else{
   const args=raw?.split(',').map(value);
   if(args?.length!==2||!args.every(Number.isFinite))fail(key+' needs two numbers');
   if(key==='range')[spec.lo,spec.hi]=args;
   else [spec.az,spec.el]=args.map(x=>x*Math.PI/180);
  }
 }
 if(!(spec.lo<spec.hi&&spec.lo<=h&&h<=spec.hi&&Math.max(Math.abs(spec.lo),Math.abs(spec.hi))<=3*solid.size))
  fail('Initial offset must lie in an increasing range within three object radii. Use .range(min,max) to allow empty sections');
 if(spec.radius&&solid.kind!=='sphere')fail('A single radius requires a sphere');
 if(spec.inverse&&(!spec.linked||solid.kind!=='sphere'))fail('Inverse radius drag requires a linked sphere');
 // A view in the plane perpendicular to the chosen radius separates the
 // projected height and radius. Retain the reader's explicit starting view.
 if(spec.radius&&!flags.has('view')){
  const tangent=[normal[1]*axis[2]-normal[2]*axis[1],normal[2]*axis[0]-normal[0]*axis[2],normal[0]*axis[1]-normal[1]*axis[0]];
  const eye=normal.map((x,i)=>.55*x+Math.sqrt(1-.55*.55)*tangent[i]);
  spec.az=Math.atan2(eye[1],eye[0]);
  spec.el=Math.asin(eye[2]);
 }
 if(spec.symbols&&(!spec.linked||solid.kind==='sphere'))fail('Use .symbols() with a linked torus or helicoid');
 if(flags.has('marker')&&!spec.linked)fail('Use .linked with .marker(degrees)');
 if(spec.measure||spec.detail||spec.units){
  if(!spec.linked)fail('Add .linked to show the true section beside the sphere');
  if(!spec.radius&&!flags.has('view'))require('./section-detail.cjs').choose(spec);
 }
 if(flags.has('once')&&!steps.length)fail('Use .once after a motion step');
 if(steps.length||flags.has('loop'))spec.motion=require('./section-motion.cjs').plan(spec,steps,flags.has('loop'),fail);
 if(flags.has('once'))spec.motion.once=true;
 return {spec,seconds:spec.motion?.seconds??6};
}

function solve(spec,h){
 const {solid:{kind,R,limit,pitch},normal}=spec;
 if(Math.abs(Math.abs(h)-limit)<=16*Number.EPSILON*limit)h=Math.sign(h)*limit;
 const center=normal.map(x=>x*h);
 const result={height:h,normal,center,type:'empty',radii:[]};
 if(Math.abs(h)>limit)return result;
 if(kind==='helicoid'){
  const angle=h*2*Math.PI/pitch;
  const end=[R*Math.cos(angle),R*Math.sin(angle)];
  return {...result,type:'segment',angle,endpoints:[[-end[0],-end[1],h],[...end,h]]};
 }
 const r=Math.sqrt(Math.max(0,(limit-h)*(limit+h)));
 if(kind==='sphere')return {...result,type:r?'circle':'point',radius:r,radii:[r],area:Math.PI*r*r,rim:center.map((x,i)=>x+r*spec.axis[i])};
 return {...result,type:r?'annulus':'circle',radii:r?[R-r,R+r]:[R],area:4*Math.PI*R*r};
}
function renderer(spec,theme,zoom,priorPlayback){
 return require('./section-view.cjs')(spec,theme,zoom,solve,priorPlayback);
}
module.exports={parse,renderer,solve};
