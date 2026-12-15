'use strict'
// One fixed camera and one spatial viewport per cache. Keep paths for just
// the last mesh group. A changed occluder invalidates every edge in the group.
module.exports=function cacheDepth(depth){
 let prior,query,paths
 return (meshes,project)=>{
  if(!prior||prior.length!==meshes.length||meshes.some(([name,faces],i)=>
     prior[i][0]!==name||prior[i][1]!==faces)){
   const next=depth(meshes,project)
   prior=meshes
   query=next
   paths=new Map()
  }
  const current=query,results=paths
  return name=>{
   if(!results.has(name))results.set(name,current(name))
   return results.get(name)
  }
 }
}
