function circuit({spec,api,xy,edge}){
 const {line,path,dot,label,ink,muted}=api
 let base=''
 if(spec.ground){
  const [x,y]=xy.get(spec.ground)
  base+=line(x,y,x,y+14,ink,1.5)
  for(let i=0;i<3;i++)base+=line(x-10+i*3,y+14+i*4,x+10-i*3,y+14+i*4,ink,1.5)
 }
 const degree=new Map(),bundles=new Map()
 for(const p of spec.components){
  const key=[p.a,p.b].sort().join(':')
  if(!bundles.has(key))bundles.set(key,[])
  bundles.get(key).push(p)
 }
 const lanes=new Map()
 for(const parts of bundles.values()){
  if(parts.length>5)throw RangeError('Route more than five parallel parts through intermediate junctions')
  parts.forEach((p,i)=>lanes.set(p,(i-(parts.length-1)/2)*56*(p.a<p.b?1:-1)))
 }
 function route(p){
  const {at,d}=edge(p),lane=lanes.get(p)
  if(!lane)return {at,d,legs:''}
  const shifted=(s,h=0)=>at(s,h+lane)
  const [x,y]=shifted(d/2)
  if(x<34||x>566||y<34||y>326)throw RangeError('Parallel components need more space. Add intermediate junctions')
  return {at:shifted,d,legs:line(...at(0),...shifted(0),ink,2)+line(...shifted(d),...at(d),ink,2)}
 }
 for(const p of spec.components){
  for(const id of [p.a,p.b])degree.set(id,(degree.get(id)||0)+1)
  if(spec.values&&p.kind!=='wire'){
   const {at,d}=route(p)
   const [x,y]=at(d/2),[u,v]=at(d/2,1)
   const text=p.value+(p.kind==='source'?' V':p.kind==='current'?' A':' Ω')
   const delta=Math.abs(u-x)>.5?text.length*5+(p.kind==='source'?25:14):21
   const side=Math.abs(u-x)>.5?(u-x)*(x-300):(v-y)*(y-180)
   base+=label(...at(d/2,side<0?-delta:delta),text,ink)
  }
 }
 for(const id of spec.probes){
  const [x,y]=xy.get(id),side=x>=300?1:-1
  const text=Number(spec.voltage[id].toPrecision(5))+' V'
  const occupied=spec.components.some(p=>{
   const neighbor=p.a===id?p.b:p.b===id?p.a:null
   return neighbor&&xy.get(neighbor)[1]===y&&(xy.get(neighbor)[0]-x)*side>0
  })
  base+=dot(x,y,api.teal,4)+label(x+side*(text.length*5+12),y+(occupied?(y>=180?18:-18):0),text,api.teal)
 }
 for(const [id,n] of degree)if(n>2&&!spec.probes.includes(id))base+=dot(...xy.get(id),ink,3.8)
 function draw(p,color){
  const {at,d,legs}=route(p)
  if(p.kind==='wire')return legs+line(...at(0),...at(d),color,2)
  if(d<48)throw RangeError('Component too short between '+p.a+' and '+p.b)
  const source=p.kind==='source',m=d/2,r=source?5:21
  const leads=legs+line(...at(0),...at(m-r),color,2)+line(...at(m+r),...at(d),color,2)
  if(p.kind==='current')return leads+api.circle(...at(m),r,color,1.8)+api.arrow(...at(m-12),...at(m+12),color,1.8)
  if(source)return leads+line(...at(m-r,-18),...at(m-r,18),color,2)+line(...at(m+r,-9),...at(m+r,9),color,4)
  return leads+path([at(m-r),...Array.from({length:6},(_,i)=>at(m-r+(i+.5)*7,i%2?7:-7)),at(m+r)],color,2)
 }
 return {base,draw}
}
module.exports={circuit}

module.exports.truss=function truss({spec,api,xy,edge}){
 const {line,path,dot,label,circle,arrow,ink,gold,blue,muted,bg}=api
 let base=''
 for(const {a,kind} of spec.supports){
  const [x,y]=xy.get(a),roller=kind==='roller'
  base+=path([[x,y],[x-13,y+20],[x+13,y+20],[x,y]],ink,1.5,bg)
  if(roller)for(const d of [-8,8])base+=circle(x+d,y+24,3,ink,1.4)
  const h=y+(roller?29:22)
  base+=line(x-20,h,x+20,h,muted)
  for(let i=-14;i<=16;i+=6)base+=line(x+i,h,x+i-5,h+5,muted,1)
 }
 const scale=62/Math.max(1e-12,...spec.loads.map(p=>Math.hypot(p.x,p.y)))
 for(const {a,x,y} of spec.loads){
  const [X,Y]=xy.get(a)
  base+=arrow(X-x*scale,Y+y*scale,X,Y,gold,2.1)
 }
 for(const p of spec.sites)base+=dot(...xy.get(p.id),ink,4)
 for(const m of spec.members)if(spec.values){
  const {at,d}=edge(m)
  const [x,y]=at(d/2),[u,v]=at(d/2,1)
  base+=label(...at(d/2,(x-300)*(u-x)+(y-180)*(v-y)<0?-20:20),String(+m.force.toPrecision(4)))
 }
 const draw=(m,color)=>{
  const {at,d}=edge(m)
  return line(...at(4),...at(d-4),color===ink?(m.force<0?blue:ink):color,3)
 }
 return {base,draw}
}
