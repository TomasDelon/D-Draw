const key=p=>p.join(',')
const localPoint=(a,u,v,x,y)=>[a[0]+u*x-v*y,a[1]+u*y+v*x,0]
module.exports=function drafting(op,a,{get,number}){
 function point(id){
  const p=get(id)
  if(!p.dots||p.points.length!==1||p.points[0][2]!==0)throw TypeError('Expected a planar point '+id)
  return p.points[0]
 }
 if(op==='facetValues'){
  const [id,unit,source]=a,faces=get(id).faces
  if(!faces?.length||faces.length>512||a.length!==faces.length+5)throw RangeError('Provide one value per face, up to 512 faces')
  if(![unit,source].every(x=>/^[A-Za-z][A-Za-z0-9_]{0,39}$/.test(x)))throw TypeError('Expected unit and provenance identifiers')
  const [lo,hi,...values]=a.slice(3).map(number)
  if(!(hi>lo)||!Number.isFinite(hi-lo)||values.some(v=>v<lo||v>hi))throw RangeError('Choose an increasing range containing every supplied value')
  const stops=[[44,65,123],[34,133,156],[85,184,147],[249,211,97]]
  const colors=values.map(v=>{
   const t=3*((v-lo)/(hi-lo)),i=Math.min(2,Math.floor(t))
   return '#'+stops[i].map((x,j)=>Math.round(x+(stops[i+1][j]-x)*(t-i)).toString(16).padStart(2,'0')).join('')
  })
  return {faces,colors,fieldData:{source,unit,range:[lo,hi],values}}
 }
 if(op==='prism'){
  if(a.length!==2)throw TypeError('Use prism(closed contour,height)')
  const path=get(a[0]),height=number(a[1])
  if(!path.closed||!height)throw TypeError('Use a closed contour and a nonzero height')
  const base=path.lines[0].slice(0,-1)
  if(base.length<3||base.length>1024)throw RangeError('Choose a base of 3 to 1024 vertices')
  const signed=base.reduce((s,[x,y],i)=>{const [u,v]=base[(i+1)%base.length];return s+x*v-y*u},0)
  if(!signed)throw TypeError('Choose a base of nonzero area')
  if(signed*height<0)base.reverse()
  const top=base.map(([x,y])=>[x,y,height])
  const sides=base.map((p,i)=>{
   const j=(i+1)%base.length
   return [p,base[j],top[j],top[i]]
  })
  return {faces:[base.slice().reverse(),top,...sides],volume:Math.abs(signed*height/2)}
 }
 if(op==='ortho'){
  if(a.length!==2||!/^([xyz])(?!\1)[xyz]$/.test(a[1]))throw TypeError('Choose two different axes, e.g. xy or xz')
  const source=get(a[0]),[i,j]=[...a[1]].map(k=>'xyz'.indexOf(k))
  const project=p=>[p[i],p[j],0],lines=[],seen=new Set()
  function segment(p,q){
   const u=project(p),v=project(q),id=[key(u),key(v)].sort().join('|')
   if(key(u)!==key(v)&&!seen.has(id)){seen.add(id);lines.push([u,v])}
  }
  for(const face of source.faces||[])face.forEach((p,k)=>segment(p,face[(k+1)%face.length]))
  for(const line of source.lines||[])for(let k=1;k<line.length;k++)segment(line[k-1],line[k])
  if(!lines.length)throw TypeError('No projected edges in '+a[1])
  return {flat:true,lines,axes:a[1]}
 }
 if(op==='outline'){
  if(a.length!==1)throw TypeError('Use outline(projected edges)')
  const shape=get(a[0]),links=new Map()
  if(!shape.flat||!shape.lines?.length)throw TypeError('Expected planar edges')
  for(const line of shape.lines)for(let k=1;k<line.length;k++){
   const p=line[k-1],q=line[k]
   for(const [u,v] of [[p,q],[q,p]]){
    const id=key(u)
    if(!links.has(id))links.set(id,[])
    links.get(id).push(v)
   }
  }
  if(links.size<3||[...links.values()].some(list=>list.length!==2))throw TypeError('Use one closed, unbranched edge loop')
  const path=[shape.lines[0][0]]
  for(let i=0;i<links.size;i++){
   const next=links.get(key(path.at(-1))).find(p=>i===0||key(p)!==key(path.at(-2)))
   if(!next||i&&key(next)===key(path[0])&&i+1<links.size)throw TypeError('Separate disconnected loops')
   path.push(next)
  }
  return {flat:true,closed:true,lines:[path]}
 }
 if(op==='dimension'||op==='leader'){
  const A=point(a[0]),B=point(a[1]),dx=B[0]-A[0],dy=B[1]-A[1],d=Math.hypot(dx,dy)
  if(!d)throw TypeError('Choose distinct dimension endpoints')
  const at=(x,y)=>localPoint(A,dx/d,dy/d,x,y)
  if(op==='leader'){
   if(a.length!==3||!/^\w{1,12}$/.test(a[2]))throw TypeError('Use leader(target,end,shortSymbol)')
   return {flat:true,arrow:true,lines:[[B,A]],caption:{point:B,text:a[2]}}
  }
  const h=number(a[2]),unit=a[3],uncertainty=a.length===5?number(a[4]):undefined
  if(a.length<4||a.length>5||!h||!['m','cm','mm','µm','km','in','ft'].includes(unit)||uncertainty<0)
   throw TypeError('Use dimension(A,B,offset,lengthUnit[,nonnegativeUncertainty])')
  const sign=Math.sign(h),tip=Math.min(d*.06,Math.abs(h)*.3)
  const lines=[0,d].map(x=>[at(x,0),at(x,h+sign*tip*.55)])
  lines.push(h>0?[at(0,h),at(d,h)]:[at(d,h),at(0,h)])
  for(const x of [0,d]){
   const end=x?d-tip:tip
   lines.push([at(end,h-tip*.32),at(x,h),at(end,h+tip*.32)])
  }
  const text=Number(d.toPrecision(6))+(uncertainty===undefined?'':'±'+uncertainty)+' '+unit
  return {flat:true,reading:true,lines,value:d,unit,uncertainty,caption:{point:at(d/2,h),text}}
 }
}
