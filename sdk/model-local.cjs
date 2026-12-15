// The same operation computes the initial geometry and every inverse drag.
module.exports=function local(G,p,op,dependent){
 const [x,y,z]=p
 const [u,v]=dependent(G,p,'gradient').value
 const h=(G.hi-G.lo)/4
 if(op==='normal'){
  const k=h/Math.hypot(u,v,1)
  return {lines:[[p,[x-u*k,y-v*k,z+k]]],arrow:true}
 }
 if(op!=='contactCurve')return dependent(G,p,op)
 const plane=(a,b)=>z+u*(a-x)+v*(b-y)
 const lines=[],n=40
 const row=j=>Array.from({length:n+1},(_,i)=>{
  const a=G.lo+4*h*i/n,b=G.lo+4*h*j/n
  return [a,b,G.f(a,b)-plane(a,b)]
 })
 // Split each cell into triangles and refine sign changes on their edges.
 function triangle(vertices){
  const hits=[]
  for(let i=0;i<3;i++){
   let l=vertices[i],r=vertices[(i+1)%3]
   if((l[2]<0)===(r[2]<0))continue
   for(let j=0;j<20;j++){
    const a=(l[0]+r[0])/2,b=(l[1]+r[1])/2,m=[a,b,G.f(a,b)-plane(a,b)]
    if((l[2]<0)===(m[2]<0))l=m
    else r=m
   }
   const [a,b,w]=Math.abs(l[2])<Math.abs(r[2])?l:r
   if(Math.abs(w)<1e-5*(1+Math.abs(z)))hits.push([a,b,plane(a,b)])
  }
  if(hits.length===2&&Math.hypot(hits[0][0]-hits[1][0],hits[0][1]-hits[1][1])>1e-7*h)lines.push(hits)
 }
 let previous=row(0)
 for(let j=1;j<=n;j++){
  const next=row(j)
  for(let i=1;i<=n;i++){
   triangle([previous[i-1],previous[i],next[i]])
   triangle([previous[i-1],next[i],next[i-1]])
  }
  previous=next
 }
 return {lines,points:[p],dots:true}
}
