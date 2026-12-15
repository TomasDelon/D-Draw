const {args}=require('./lab-api.cjs')('light')

// Reuse schematic symbols, retaining their strokes in the model coordinate system.
function strokes(spec){
 const {xy,edge,world}=require('./port-layout.cjs')(spec.sites)
 const lines=[]
 function path(points){lines.push(points.map(world));return ''}
 function circle(x,y,r){
  return path(Array.from({length:17},(_,i)=>[x+r*Math.cos(i*Math.PI/8),y+r*Math.sin(i*Math.PI/8)]))
 }
 const api={path,circle,dot:(x,y,color,r=3)=>circle(x,y,r),
  line:(x,y,u,v)=>path([[x,y],[u,v]]),
  arrow(x,y,u,v){
   const angle=Math.atan2(v-y,u-x)
   const wing=t=>[u-10*Math.cos(angle+t),v-10*Math.sin(angle+t)]
   return path([[x,y],[u,v]])+path([wing(.35),[u,v],wing(-.35)])
  }}
 const {draw}=require('./schematic-symbols.cjs')[spec.family]({spec,api,xy,edge})
 for(const part of spec.parts)draw(part)
 return lines
}
module.exports=function network(op,a,{get,number}){
 if(op==='reaction'||op==='reading'){
  const [name,id,field,x]=a,T=get(name)
  const p=T.sites?.find(s=>s.id===id)
  if(!p)throw TypeError('Expected a joint or terminal of '+name)
  if(op==='reaction'){
   if(T.family!=='truss'||a.length>3||!T.supports.some(s=>s.a===id))throw TypeError('Expected reaction(truss,support,scale)')
   const k=field===undefined?1:number(field)
   if(!(k>0))throw RangeError('Use positive reaction scale')
   if(T.status==='unstable')return {flat:true,status:T.status,lines:[]}
   // A zero-length butt-capped arrow keeps the same SVG topology through reversal.
   const force=T.reactions[id]
   return {flat:true,force,arrow:true,lines:[[[p.x,p.y,0],[p.x+k*force[0],p.y+k*force[1],0]]]}
  }
  if(a.length!==4||!(T.family==='circuit'?field==='voltage':['horizontal','vertical'].includes(field)&&T.supports.some(s=>s.a===id)))
   throw TypeError('Use reading(network,site,voltage|horizontal|vertical,input)')
  const u=number(x),v=T.status==='unstable'?null:field==='voltage'?T.voltage[id]:T.reactions[id][+(field==='vertical')]
  return {flat:true,reading:true,dots:true,points:v===null?[]:[[u,v,0]],status:T.status}
 }
 if(op!=='circuit'&&op!=='truss')return
 if(a.length>64)throw RangeError('Use at most 64 network commands')
 const nodes=new Map()
 function site(id){
  if(!nodes.has(id)){
   const pts=get(id).points
   if(pts?.length!==1||pts[0][2]!==0)throw TypeError('Expected one planar point at '+id)
   const [x,y]=pts[0]
   nodes.set(id,{id,x,y,index:nodes.size})
  }
  return nodes.get(id)
 }
 function pair(a,b){
  const p=site(a),q=site(b)
  if(p.x===q.x&&p.y===q.y)throw RangeError('Separate sites '+a+' and '+b)
  return [p,q]
 }
 const commands=a.map(source=>{
  const m=/^([a-z]+)\((.*)\)$/.exec(source)
  if(!m)throw SyntaxError('Expected a network command')
  const fields=args(m[2])
  site(fields[0])
  if(['bar','wire','source','current','resistor'].includes(m[1]))pair(...fields)
  return [m[1],...fields]
 })
 const sites=[...nodes.values()],base={sites,family:op,flat:true}
 try{
  const solution=require('./equilibrium.cjs')[op]({commands,sites,pair,number,get:site})
  return {...base,...solution,status:'solved',lines:strokes({...base,...solution})}
 }catch(e){
  if(!(e instanceof RangeError&&/unstable or ill-conditioned|floating or ill-conditioned/.test(e.message)))throw e
  const supports=commands.filter(([k])=>['pin','roller'].includes(k)).map(([kind,a])=>({kind,a}))
  const lines=commands.filter(([k])=>k==='bar').map(([,a,b])=>pair(a,b).map(p=>[p.x,p.y,0]))
  return {...base,supports,lines,status:'unstable',diagnostic:e.message}
 }
}
