// Display sampling is independent of the vertices used by downstream geometry.
// Associate the evaluator with the original line only, never a transformed copy.
const samplers=new WeakMap()
function register(points,at){
 samplers.set(points,{at})
 return points
}
function refine(points){
 const sampler=samplers.get(points)
 if(!sampler)return points
 if(sampler.result)return sampler.result
 const span=Math.max(...[0,1,2].map(j=>{
  const xs=points.map(p=>p[j])
  return Math.max(...xs)-Math.min(...xs)
 }))
 const tolerance=span*.00065
 const result=[points[0]]
 function segment(i,j,a,b,level){
  if(level<4){
   const t=(i+j)/2,m=sampler.at(t/(points.length-1))
   if(!m.every(Number.isFinite))throw RangeError('Split curve at singularity')
   if(m.some((x,k)=>Math.abs(x-(a[k]+b[k])/2)>tolerance)){
    segment(i,t,a,m,level+1)
    segment(t,j,m,b,level+1)
    return
   }
  }
  result.push(b)
 }
 for(let i=1;i<points.length;i++)segment(i-1,i,points[i-1],points[i],0)
 return sampler.result=result
}
module.exports={register,refine}
