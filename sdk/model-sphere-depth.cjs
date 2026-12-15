// Orthographic glass spheres have circular silhouettes even on coarse meshes.
// Serialized with the live stage so dragging and exports use identical splits.
module.exports=function sphereDepth(fallback,balls){
 return function depth(objects,project){
  const shells=objects.filter(([,faces])=>faces[0]?.length>2)
  if(!shells.length||shells.some(([name])=>!balls[name]))return fallback(objects,project)
  const spheres=shells.map(([name])=>{
   const {center:[x,y,z],radius}=balls[name],p=project([x,y,z])
   const r=Math.hypot(...project([x+radius,y,z]).map((v,i)=>v-p[i]))
   return {p,r2:r*r}
  })
  const xy=p=>+p[0].toFixed(2)+' '+(+p[1].toFixed(2))
  return name=>{
   const paths={front:'',rear:''}
   for(const [a,b] of objects.find(([id])=>id===name)[1]){
    const start=project(a),delta=project(b).map((v,i)=>v-start[i])
    const at=t=>start.map((v,i)=>v+t*delta[i])
    const cuts=[0,1]
    function cut(t){if(t>0&&t<1)cuts.push(t)}
    const [u,v,w]=delta
    const tests=spheres.map(({p,r2})=>{
     const [x,y,z]=start.map((v,i)=>v-p[i])
     // A sampled surface arc is a sequence of chords inside the sphere.
     // Use the hemisphere of the arc, not the interior of each chord.
     const eps=r2*1e-7
     if(Math.abs(x*x+y*y+z*z-r2)<eps&&Math.abs((x+u)**2+(y+v)**2+(z+w)**2-r2)<eps){
      if(w)cut(-z/w)
      return t=>z+w*t<0
     }
     function roots(A,B,C){
      const disc=B*B-A*C
      if(!A||disc<=0)return
      const d=Math.sqrt(disc)
      cut((-B-d)/A);cut((-B+d)/A)
     }
     roots(u*u+v*v,x*u+y*v,x*x+y*y-r2)
     roots(u*u+v*v+w*w,x*u+y*v+z*w,x*x+y*y+z*z-r2)
     return t=>{
      const h2=r2-(x+u*t)**2-(y+v*t)**2
      return h2>0&&z+w*t<Math.sqrt(h2)
     }
    })
    cuts.sort((a,b)=>a-b)
    for(let i=1;i<cuts.length;i++){
     const lo=cuts[i-1],hi=cuts[i],from=xy(at(lo)),to=xy(at(hi))
     if(from!==to)paths[tests.some(test=>test((lo+hi)/2))?'rear':'front']+='M'+from+'L'+to
    }
   }
   return paths
  }
 }
}
