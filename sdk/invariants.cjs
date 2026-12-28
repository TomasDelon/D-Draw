const {drawingSampler}=require('./motion.cjs');
const {clone}=require('./json-data.cjs');

// Read only the public mathematical observations. No expression evaluation
// or selector traversal is needed to check a numeric relationship.
function checkDrawing(source,checks,{samples=25,sweep,inputs={},time}={}){
 if(!Number.isInteger(samples)||samples<2||samples>145)throw RangeError('Choose 2 to 145 samples');
 if(!Array.isArray(checks)||!checks.length||checks.length>16)throw TypeError('Expected 1 to 16 checks');
 const rules=clone(checks).map(rule=>{
  if(!rule||typeof rule!=='object')throw TypeError('Expected a check object');
  const {tolerance=1e-7,...terms}=rule;
  if(!Number.isFinite(tolerance)||tolerance<0)throw RangeError('Expected a finite nonnegative tolerance');
  const [op]=Object.keys(terms),args=terms[op];
  if(Object.keys(terms).length!==1||!['equal','range','distance','onPlane','perpendicular','conserved','at','signedArea','onSegment'].includes(op))
   throw TypeError('Use equal, range, distance, onPlane, perpendicular, conserved, at, signedArea or onSegment');
  if(op==='conserved'?typeof args!=='string':!Array.isArray(args)||args.length!==({equal:2,range:3,distance:4,onPlane:3,perpendicular:2,at:3,signedArea:2,onSegment:5})[op])
   throw TypeError('Invalid arguments for '+op);
  if(op==='at'){
   const [id,t,value]=args;
   if(typeof id!=='string'||!Number.isFinite(t)||t<0||t>1||
      !(Number.isFinite(value)||Array.isArray(value)&&[2,3].includes(value.length)&&value.every(Number.isFinite)))
    throw TypeError('Use at: [name, phase in [0,1], expected number or point]');
  }
  if(op==='onSegment'){
   const [,,,lo,hi]=args;
   if(!Number.isFinite(lo)||!Number.isFinite(hi)||lo<0||lo>hi||hi>1)
    throw RangeError('Use segment bounds 0 <= min <= max <= 1');
  }
  if(op==='signedArea'){
   const [ids,target]=args;
   if(!Array.isArray(ids)||ids.length<3||ids.length>128||!ids.every(id=>typeof id==='string')||!Number.isFinite(target))
    throw TypeError('Use signedArea: [[point names in order], expected signed area]');
  }
  return {op,args,tolerance};
 });
 const numeric=typeof source==='string'&&/^\s*(?:program|scene)\(/.test(source)
 if(!inputs||typeof inputs!=='object'||Array.isArray(inputs))throw TypeError('Expected named numeric inputs')
 if(!numeric&&(sweep!==undefined||time!==undefined||Object.keys(inputs).length))
  throw TypeError('Input sweeps require a scene or program')
 const run=numeric?require('./scene-program.cjs').compileProgram(source):null
 const sampler=run?null:drawingSampler(source)
 const range=run?require('./scene-range.cjs')(run,{samples,sweep,inputs,time}):null
 if(range)samples=range.samples
 let worst=0;
 // Include explicit phases even when the regular grid misses them.
 const phases=new Set(rules.filter(r=>r.op==='at').map(r=>r.args[1]));
 if(rules.some(r=>r.op!=='at'))for(let i=0;i<samples;i++)phases.add(i/(samples-1));
 samples=phases.size;
 for(const phase of [...phases].sort((a,b)=>a-b)){
  const point=range?.at(phase)
  const o=point?{time:point.time,...point.observations}:sampler.sample(phase).observations;
  const get=ref=>{
   if(typeof ref!=='string')return ref;
   if(Object.hasOwn(o,ref))return o[ref];
   if(o.points&&Object.hasOwn(o.points,ref))return o.points[ref];
   throw TypeError('Unknown observed quantity '+ref);
  };
  const number=ref=>{
   const n=get(ref);
   if(!Number.isFinite(n))throw TypeError('Expected a finite scalar at phase '+phase);
   return n;
  };
  const vector=ref=>{
   const v=get(ref);
   if(!Array.isArray(v)||![2,3].includes(v.length)||!v.every(Number.isFinite))
    throw TypeError('Expected a finite point or vector at phase '+phase);
   return v;
  };
  for(const [index,rule] of rules.entries()){
   const {op,args,tolerance}=rule;
   let error,actual;
   if(op==='at'){
    const [id,t,expected]=args;
    if(t!==phase)continue;
    if(Array.isArray(expected)){
     actual=vector(id);
     if(actual.length!==expected.length)throw TypeError('Dimension mismatch');
     error=Math.hypot(...actual.map((v,j)=>v-expected[j]));
    }else{
     actual=number(id);
     error=Math.abs(actual-expected);
    }
   }else if(op==='equal'){
    actual=number(args[0])
    error=Math.abs(actual-number(args[1]))
   }else if(op==='range'){
    actual=number(args[0])
    const lo=number(args[1]),hi=number(args[2])
    if(lo>hi)throw RangeError('Use increasing bounds')
    error=Math.max(lo-actual,actual-hi,0)
   }else if(op==='signedArea'){
    const [ids,target]=args;
    const points=ids.map(vector);
    if(points.some(p=>p.length!==2))throw TypeError('Signed area needs planar points');
    // Triangulate relative to the first vertex to avoid large coordinate products.
    const [x,y]=points[0];
    actual=0;
    for(let j=2;j<points.length;j++){
     const [a,b]=points[j-1],[c,d]=points[j];
     actual+=((a-x)*(d-y)-(b-y)*(c-x))/2;
    }
    error=Math.abs(actual-target);
   }else if(op==='conserved'){
    actual=number(args);
    if(phase===0)rule.initial=actual;
    error=Math.abs(actual-rule.initial);
   }else{
    const a=vector(args[0]),b=vector(args[1]);
    if(a.length!==b.length)throw TypeError('Dimension mismatch');
    if(op==='onSegment'){
     const end=vector(args[2]);
     if(end.length!==a.length)throw TypeError('Dimension mismatch');
     const dir=end.map((x,j)=>x-b[j]);
     const length=Math.hypot(...dir);
     // A collapsed interval has one point, regardless of the stored fraction.
     const t=length?a.reduce((sum,x,j)=>sum+(x-b[j])*(dir[j]/length),0)/length:0;
     const nearest=Math.max(args[3],Math.min(args[4],t));
     actual=a;
     error=Math.hypot(...a.map((x,j)=>x-b[j]-nearest*dir[j]));
    }else if(op==='distance'){
     const lo=number(args[2]),hi=number(args[3]);
     if(lo<0||hi<lo)throw RangeError('Use increasing nonnegative distance bounds');
     actual=Math.hypot(...a.map((v,j)=>v-b[j]));
     error=Math.max(0,lo-actual,actual-hi);
    }else{
     const norm=Math.hypot(...b);
     if(!norm)throw RangeError('Zero normal at phase '+phase);
     const dot=a.reduce((s,v,j)=>s+v*b[j],0);
     if(op==='onPlane')actual=(dot-number(args[2]))/norm;
     else{
      if(!Math.hypot(...a))throw RangeError('Zero vector at phase '+phase);
      actual=dot/norm/Math.hypot(...a);
     }
     error=Math.abs(actual);
    }
   }
   if(!Number.isFinite(error))throw RangeError('Nonfinite check at phase '+phase);
   if(error>tolerance)return {ok:false,method:'sampled',samples,failure:{index,phase,op,actual,error,tolerance,...run?{time:point.time,inputs:point.inputs}:{}}};
   worst=Math.max(worst,error);
  }
 }
 return {ok:true,method:'sampled',samples,worst};
}
module.exports={checkDrawing};
