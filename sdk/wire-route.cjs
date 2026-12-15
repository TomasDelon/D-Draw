const {args}=require('./lab-api.cjs')()
function bends(values,number,index){
 if(values.length>12)throw RangeError('Use at most 12 wire bends')
 return values.map((s,i)=>{
  const raw=/^via\((.*)\)$/.exec(s)
  const pair=raw&&args(raw[1])
  if(!pair||pair.length!==2)throw SyntaxError('Use wire(A,B,via(x,y),...)')
  return {id:'@'+index+'-'+i,x:number(pair[0]),y:number(pair[1])}
 })
}
function render(spec,xy,line){
 const wires=new Map()
 for(const p of spec.components.filter(p=>p.kind==='wire')){
  const path=[p.a,...(p.bends||[]).map(b=>b.id),p.b].map(id=>xy.get(id))
  const segments=[]
  let length=0
  for(let i=1;i<path.length;i++){
   const [x,y]=path[i-1],[X,Y]=path[i],d=Math.hypot(X-x,Y-y)
   if(d<1e-6)throw RangeError('Wire segment has zero length')
   const u=(X-x)/d,v=(Y-y)/d
   for(const site of spec.sites){
    const [a,b]=xy.get(site.id),along=(a-x)*u+(b-y)*v
    if(Math.abs((a-x)*v-(b-y)*u)>1e-6||along< -1e-6||along>d+1e-6)continue
    if(i===1&&site.id===p.a||i===path.length-1&&site.id===p.b)continue
    throw RangeError('Route away from terminal '+site.id+' or split the wire there')
   }
   segments.push({x,y,u,v,d,start:length,at:t=>[x+t*u,y+t*v]})
   length+=d
  }
  wires.set(p,{segments,length,cuts:[]})
 }
 const paths=[...wires.values()]
 for(let i=0;i<paths.length;i++){
  const p=paths[i]
  for(const q of paths.slice(i+1))for(const a of p.segments)for(const b of q.segments){
   const dx=b.x-a.x,dy=b.y-a.y,det=a.u*b.v-a.v*b.u
   if(Math.abs(det)<1e-10){
    const t=dx*a.u+dy*a.v,h=t+b.d*(a.u*b.u+a.v*b.v)
    if(Math.abs(dx*a.v-dy*a.u)<1e-6&&Math.min(a.d,Math.max(t,h))-Math.max(0,Math.min(t,h))>1e-6)
     throw RangeError('Separate overlapping wires')
    continue
   }
   const t=(dx*b.v-dy*b.u)/det,h=(dx*a.v-dy*a.u)/det
   if(t< -1e-6||t>a.d+1e-6||h< -1e-6||h>b.d+1e-6)continue
   const s=a.start+t
   if(s>1e-6&&s<p.length-1e-6&&!p.cuts.some(x=>Math.abs(s-x)<1e-6))p.cuts.push(s)
  }
  p.cuts.sort((a,b)=>a-b)
 }
 return (part,color)=>{
  const {segments,cuts,length}=wires.get(part)
  let svg=''
  for(const {start,d,at} of segments){
   let last=0
   for(const s of cuts){
    const gap=Math.min(5,s/2,(length-s)/2)
    if(s+gap<start||s-gap>start+d)continue
    if(s-gap>start+last)svg+=line(...at(last),...at(s-gap-start),color,2)
    last=Math.max(last,s+gap-start)
   }
   if(last<d)svg+=line(...at(last),...at(d),color,2)
  }
  return cuts.length?'<g data-wire-gap="'+cuts.length+'">'+svg+'</g>':svg
 }
}
module.exports={bends,render}
