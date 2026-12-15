// Display sampling is independent of the vertices used by downstream geometry.
// Associate the evaluator with the original line only, never a transformed copy.
const samplers=new WeakMap()
function register(points,at){
 samplers.set(points,{at})
 return points
}
function refine(points){return sample(points,false)}
function prior(points){return sample(points,true)}
function sample(points,legacy){
 const sampler=samplers.get(points)
 if(!sampler)return points
 const key=legacy?'prior':'result'
 if(sampler[key])return sampler[key]
 const at=i=>{
  const p=sampler.at(i/(points.length-1))
  if(!p.every(Number.isFinite))throw RangeError('Split curve at singularity')
  return p
 }
 // A half-step alone aliases an even number of turns. Sample an off-center
 // point too, and include it when estimating the camera-independent span.
 const ratio=Math.sqrt(2)-1
 const probes=legacy?[]:points.slice(1).map((_,i)=>at(i+ratio))
 const extent=points.concat(probes)
 const span=Math.max(...[0,1,2].map(j=>{
  const xs=extent.map(p=>p[j])
  return Math.max(...xs)-Math.min(...xs)
 }))
 const tolerance=span*.00065
 const result=[points[0]]
 function segment(i,j,a,b,level){
  if(!legacy||level<4){
   const t=(i+j)/2,m=at(t)
   const error=(p,u)=>p.some((x,k)=>Math.abs(x-(u===.5?(a[k]+b[k])/2:a[k]+(b[k]-a[k])*u))>tolerance)
   if(error(m,.5)||!legacy&&error(level?at(i+(j-i)*ratio):probes[i],ratio)){
    if(level>=12||result.length>=16384)throw RangeError('Curve refinement limit reached. Split the domain or reduce oscillation')
    segment(i,t,a,m,level+1)
    segment(t,j,m,b,level+1)
    return
   }
  }
  if(!legacy&&result.length>=16384)throw RangeError('Curve refinement limit reached. Split the domain or reduce oscillation')
  result.push(b)
 }
 for(let i=1;i<points.length;i++)segment(i-1,i,points[i-1],points[i],0)
 return sampler[key]=result
}
module.exports={register,refine,prior}
