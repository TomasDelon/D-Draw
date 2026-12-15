// Positive loads point down. Positive bending puts the lower face in tension.
const p=(x,y)=>[x,y,0]
module.exports=function mechanics(op,a,{number,get}){
 if(op==='beam'){
  if(a.length!==3&&a.length!==5)throw TypeError('Use beam(span,w0,w1[,position,force])')
  const [L,w0,w1,x=L/2,F=0]=a.map(number)
  if(!(L>0&&x>0&&x<L))throw RangeError('Choose a positive span and position strictly inside it')
  const total=L*(w0+w1)/2,firstMoment=L*L*(w0+2*w1)/6
  const right=(firstMoment+x*F)/L,left=total+F-right
  const centroid=total===0?null:firstMoment/total
  const scale=L*.24/Math.max(Math.abs(w0),Math.abs(w1),1e-12)
  const lines=[[p(0,0),p(L,0)],[p(0,w0*scale),p(L,w1*scale)]]
  for(let i=0;i<=16;i++)lines.push([p(i*L/16,0),p(i*L/16,(w0+(w1-w0)*i/16)*scale)])
  if(a.length===5){
   const h=Math.sign(F)*L*.32,w=Math.abs(h)*.05
   lines.push([p(x,h),p(x,0)],[p(x-w,h*.12),p(x,0),p(x+w,h*.12)])
  }
  return {beam:true,stationSpan:L,flat:true,L,w0,w1,x,F,total,firstMoment,left,right,centroid,lines,dots:true,points:[p(0,0),p(L,0)]}
 }
 if(op==='shear'||op==='bending'){
  const b=get(a[0])
  if(a.length!==1||!b.beam)throw TypeError('Select one beam')
  const {L,w0,w1,x,F,left}=b,k=(w1-w0)/L
  const curve=[]
  for(const [lo,hi,load] of [[0,x,0],[x,L,F]]){
   for(let i=0;i<=64;i++){
    const u=lo+(hi-lo)*i/64
    curve.push(p(u,op==='shear'?left-w0*u-k*u*u/2-load:
     left*u-w0*u*u/2-k*u**3/6-load*(u-x)))
   }
  }
  return {stationSpan:L,flat:true,lines:[curve,[p(0,0),p(L,0)]]}
 }
 if(op==='mohr'){
  if(a.length!==3)throw TypeError('Use mohr(xx,yy,xy)')
  const [x,y,t]=a.map(number),c=(x+y)/2,d=(x-y)/2,r=Math.hypot(d,t)
  const diameter=[p(x,t),p(y,-t)]
  const ring=Array.from({length:129},(_,i)=>p(c+r*Math.cos(i*Math.PI/64),r*Math.sin(i*Math.PI/64)))
  return {flat:true,principal:[c+r,c-r],angle:r?Math.atan2(t,d)/2:null,
   lines:r?[ring,diameter,[p(c-r,0),p(c+r,0)]]:[],dots:true,points:r?diameter:[p(c,0)]}
 }
}

// Stack different physical quantities on the same station axis. Keep the
// numerical observations in physical units and fit all phases together.
module.exports.stack=function stack(spec,prepared,state,initial){
 const names=spec.panels.flat()
 if(names.length!==spec.panels.length||new Set(names).size!==names.length||spec.insets||
    names.some(n=>spec.objects[n]?.stationSpan!==spec.objects[names[0]].L))return
 const L=spec.objects[names[0]].L
 if(!L||names.some(n=>spec.labels[n]))return
 const h=380/names.length,w=Math.round(h*2.7),scale=(w-44)/L
 if(!prepared.stationFits){
  const frames=[initial,...prepared.states]
  prepared.stationFits=names.map((name,i)=>{
   let lo=0,hi=0
   for(const row of frames)if(Math.abs(row[name].lines[0].at(-1)[0]-L)>L*1e-10)
    throw RangeError('Keep span fixed for aligned diagrams')
   for(const row of frames)for(const line of row[name].lines)for(const [,y] of line){
    lo=Math.min(lo,y);hi=Math.max(hi,y)
   }
   const gain=(h-28)/(hi-lo||1)/scale
   return {name,gain,center:[L/2,(lo+hi)/2*gain+((i+.5)*h-190)/scale,0]}
  })
 }
 const seen=new Set()
 for(const row of initial?[initial,...prepared.states,state]:[state]){
  for(const {name,gain} of prepared.stationFits){
   const o=row[name]
   if(seen.has(o))continue
   seen.add(o)
   o.lines=o.lines.map(line=>line.map(([x,y,z])=>[x,y*gain,z]))
  }
 }
 return data=>{
  data.width=w
  data.views.forEach((v,i)=>Object.assign(v,{cx:w/2,scale,center:prepared.stationFits[i].center}))
 }
}
