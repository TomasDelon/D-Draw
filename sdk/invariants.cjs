const {drawingSampler}=require('./motion.cjs');
const {clone}=require('./json-data.cjs');

// Read only the public mathematical observations. No expression evaluation
// or selector traversal is needed to check a numeric relationship.
function checkDrawing(source,checks,{samples=25}={}){
 if(!Number.isInteger(samples)||samples<2||samples>145)throw RangeError('Choose 2 to 145 samples');
 if(!Array.isArray(checks)||!checks.length||checks.length>16)throw TypeError('Expected 1 to 16 checks');
 const rules=clone(checks).map(rule=>{
  if(!rule||typeof rule!=='object')throw TypeError('Expected a check object');
  const {tolerance=1e-7,...terms}=rule;
  if(!Number.isFinite(tolerance)||tolerance<0)throw RangeError('Expected a finite nonnegative tolerance');
  const [op]=Object.keys(terms),args=terms[op];
  if(Object.keys(terms).length!==1||!['distance','onPlane','perpendicular','conserved'].includes(op))
   throw TypeError('Use distance, onPlane, perpendicular or conserved');
  if(op==='conserved'?typeof args!=='string':!Array.isArray(args)||args.length!==({distance:4,onPlane:3,perpendicular:2})[op])
   throw TypeError('Invalid arguments for '+op);
  return {op,args,tolerance};
 });
 const sampler=drawingSampler(source);
 let worst=0;
 for(let i=0;i<samples;i++){
  const phase=i/(samples-1),o=sampler.sample(phase).observations;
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
   if(op==='conserved'){
    actual=number(args);
    if(i===0)rule.initial=actual;
    error=Math.abs(actual-rule.initial);
   }else{
    const a=vector(args[0]),b=vector(args[1]);
    if(a.length!==b.length)throw TypeError('Dimension mismatch');
    if(op==='distance'){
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
   if(error>tolerance)return {ok:false,method:'sampled',samples,failure:{index,phase,op,actual,error,tolerance}};
   worst=Math.max(worst,error);
  }
 }
 return {ok:true,method:'sampled',samples,worst};
}
module.exports={checkDrawing};
