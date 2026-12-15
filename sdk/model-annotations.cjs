module.exports=function(op,a,{get,resolution}){
 if(op==='directionMarks'){
  if(a.length!==1)throw TypeError('Expected one piecewise linear path')
  const path=get(a[0]),lines=[]
  if(!path.lines)throw TypeError('Expected a path')
  for(const vertices of path.lines)for(let i=1;i<vertices.length;i++){
   if(lines.length>=256)throw RangeError('Choose a path with at most 256 segments')
   const p=vertices[i-1],q=vertices[i]
   const at=f=>p.map((x,j)=>x*(1-f)+q[j]*f)
   lines.push([at(.32),at(.68)])
  }
  return {flat:path.flat,arrow:true,lines}
 }
 if(op==='resultant'){
  const origin=get(a[0])
  if(a.length<2||origin.points?.length!==1)throw TypeError('Use resultant(origin,vector,...)')
  const O=origin.points[0],sum=[0,0,0],moment=[0,0,0]
  for(const name of a.slice(1)){
   const F=get(name)
   if(F.status==="unstable")return {status:F.status,lines:[],flat:true}
   if(F.force&&!F.force.some(Boolean))continue
   if(!F.arrow||F.lines.length!==1||F.lines[0].length!==2)throw TypeError('Expected a single force vector')
   const [P,Q]=F.lines[0],r=P.map((x,i)=>x-O[i]),v=Q.map((x,i)=>x-P[i])
   for(let i=0;i<3;i++){
    const j=(i+1)%3,k=(i+2)%3
    sum[i]+=v[i]
    moment[i]+=r[j]*v[k]-r[k]*v[j]
   }
  }
  const end=O.map((x,i)=>x+sum[i])
  return {flat:O[2]===0&&end[2]===0,arrow:sum.some(Boolean),lines:sum.some(Boolean)?[[O,end]]:[],end,sum,moment}
 }
 if(op==='tip'){
  if(a.length!==1)throw TypeError('Use tip(vector)')
  const v=get(a[0]),point=v.end??v.lines?.[0]?.at(-1)
  if((!v.arrow&&!v.sum)||!point||v.lines.length>1)throw TypeError('Expected one vector')
  return {flat:v.flat,points:[point],dots:true}
 }
 const arity={measure:2,brace:2,angle:3,markEqual:2,markParallel:2,projectXY:1,vector:2,segment:2}
 if(!Object.hasOwn(arity,op))return undefined
 if(a.length!==arity[op])throw TypeError(op+' expects '+arity[op]+' arguments')
 const p=a.map(name=>{
  const object=get(name),point=object?.points?.[0]
  if(!Array.isArray(point)||point.length!==3||!point.every(Number.isFinite)||object.points.length!==1)throw TypeError('Expected a named single point: '+name)
  return point.slice()
 })
 const add=(a,b)=>a.map((x,i)=>x+b[i]), sub=(a,b)=>a.map((x,i)=>x-b[i]), mul=(a,s)=>a.map(x=>x*s)
 const flat=p.every(point=>point[2]===0)
 const [A,B,C]=p
 if(op==='projectXY')return {flat,lines:[[A,[A[0],A[1],0]]]}
 if(op==='segment')return {flat,lines:[[A,B]]}
 if(op==='angle'){
  const u=sub(A,B),v=sub(C,B),lu=Math.hypot(...u),lv=Math.hypot(...v)
  if(!lu||!lv)throw RangeError('Angle arms must have distinct endpoints')
  const un=mul(u,1/lu),vn=mul(v,1/lv),theta=Math.acos(Math.max(-1,Math.min(1,un.reduce((s,x,i)=>s+x*vn[i],0))))
  let perpendicular=sub(vn,mul(un,Math.cos(theta))),lp=Math.hypot(...perpendicular)
  if(lp<1e-12){const axis=Math.abs(un[2])<.9?[0,0,1]:[0,1,0];perpendicular=[un[1]*axis[2]-un[2]*axis[1],un[2]*axis[0]-un[0]*axis[2],un[0]*axis[1]-un[1]*axis[0]];lp=Math.hypot(...perpendicular)}
  perpendicular=mul(perpendicular,1/lp)
  const radius=Math.min(lu,lv)*.25, steps=Math.max(2,Math.min(512,Math.ceil((Number.isFinite(resolution)?resolution:12)*theta/Math.PI*3)))
  const at=t=>add(B,add(mul(un,radius*Math.cos(t)),mul(perpendicular,radius*Math.sin(t))))
  return {flat,lines:[Array.from({length:steps+1},(_,i)=>at(theta*i/steps))],value:theta,caption:{point:at(theta/2),text:Number((theta*180/Math.PI).toFixed(2))+'°'}}
 }
 const d=sub(B,A),length=Math.hypot(...d)
 if(!length)throw RangeError(op+' requires distinct endpoints')
 if(op==='vector')return {flat,lines:[[A,B]],arrow:true}
 const u=mul(d,1/length),axis=Math.abs(u[2])<.9?[0,0,1]:[0,1,0]
 const cross=[-u[2]*axis[1]+u[1]*axis[2],u[2]*axis[0]-u[0]*axis[2],u[0]*axis[1]-u[1]*axis[0]],normal=mul(cross,1/Math.hypot(...cross))
 const at=(t,h)=>add(add(A,mul(d,t)),mul(normal,h*length)),mid=at(.5,0)
 if(op==='measure')return {flat,lines:[[at(0,.1),at(1,.1)],[A,at(0,.15)],[B,at(1,.15)]],value:length,caption:{point:at(.5,.15),text:String(Number(length.toPrecision(6)))}}
 if(op==='brace')return {flat,lines:[[at(0,.04),at(.05,.1),at(.4,.1),at(.5,.16),at(.6,.1),at(.95,.1),at(1,.04)]]}
 if(op==='markEqual')return {flat,lines:[[add(mid,mul(normal,-length*.06)),add(mid,mul(normal,length*.06))]]}
 return {flat,lines:[[at(.43,-.06),at(.5,0),at(.43,.06)],[at(.5,-.06),at(.57,0),at(.5,.06)]]}
}
