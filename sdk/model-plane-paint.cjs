// Orthographic painter's order for small sets of intersecting flat polygons.
// Split fills only. The outlines use the original edges, never the cut seams.
module.exports=function paint(shapes,state,pos){
 const planes=[]
 for(const [index,shape] of shapes.entries()){
  const a=shape.attrs,name=a['data-object']
  if(shape.tag!=='path'||!a['fill-opacity']||!a.fill.startsWith('#')||a.stroke!=='none')continue
  if(state[name]?.faces.length!==1)return shapes
  planes.push({index,shape,points:state[name].faces[0].map(pos)})
 }
 if(planes.length<2||planes.length>8)return shapes
 const sorted=[]
 function visit(items){
  if(!items.length)return
  const [pivot,...others]=items,[p,q,r]=pivot.points
  const [x,y,z]=q.map((v,i)=>v-p[i]),[u,v,w]=r.map((v,i)=>v-p[i])
  const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u
  const length=Math.hypot(nx,ny,nz)
  if(!length||Math.abs(nz)<1e-10*length){
   sorted.push(pivot)
   visit(others)
   return
  }
  const signed=([a,b,c])=>Math.sign(nz)*(nx*(a-p[0])+ny*(b-p[1])+nz*(c-p[2]))/length
  const far=[],near=[]
  for(const item of others){
   const ps=item.points,ds=ps.map(signed).map(d=>Math.abs(d)<.0004?0:d)
   if(Math.min(...ds)>=0){near.push(item);continue}
   if(Math.max(...ds)<=0){far.push(item);continue}
   const front=[],rear=[]
   for(let i=0;i<ps.length;i++){
    const j=(i+1)%ps.length
    if(ds[i]>=0)front.push(ps[i])
    if(ds[i]<=0)rear.push(ps[i])
    if(ds[i]*ds[j]<0){
     const t=ds[i]/(ds[i]-ds[j]),cut=ps[i].map((v,k)=>v+t*(ps[j][k]-v))
     front.push(cut);rear.push(cut)
    }
   }
   far.push({...item,points:rear})
   near.push({...item,points:front})
  }
  visit(far);sorted.push(pivot);visit(near)
 }
 visit(planes)
 const ids=new Set(planes.map(p=>p.index)),result=shapes.filter((_,i)=>!ids.has(i))
 const paths=sorted.map(({shape,points})=>{
  const d='M'+points.map(([x,y])=>+x.toFixed(2)+' '+(+y.toFixed(2))).join('L')+'Z'
  return {tag:'path',attrs:{...shape.attrs,d}}
 })
 result.splice(planes[0].index,0,...paths)
 return result
}
