// Both networks reduce to small linear systems. Refuse unstable answers.
function solve(rows,rhs,message){
 if(!rows.length)return []
 const matrix=require('./matrix.cjs')
 const norm=a=>Math.max(...a.map(row=>row.reduce((s,x)=>s+Math.abs(x),0)))
 let inv
 try{inv=matrix.inverse(rows)}catch{throw RangeError(message)}
 if(norm(rows)*norm(inv)>1e11)throw RangeError(message)
 const values=matrix.multiply(inv,rhs.map(x=>[x])).flat()
 for(const [i,row] of rows.entries()){
  const residual=row.reduce((sum,c,j)=>sum+c*values[j],-rhs[i])
  if(!Number.isFinite(residual)||Math.abs(residual)>1e-8*Math.max(1,...rhs.map(Math.abs)))throw RangeError(message)
 }
 return values
}

function circuit({sites,commands,pair,number,get}){
 const bus=new Map(sites.map(p=>[p.id,p.id]))
 const components=[],probes=[]
 let source,ground
 for(const [kind,a,b,v,...extra] of commands){
  if(kind==='ground'&&b===undefined){
   get(a)
   if(ground)throw TypeError('Use one ground reference')
   ground=a
   continue
  }
  if(kind==='probe'&&b===undefined){
   get(a)
   if(probes.includes(a))throw TypeError('Duplicate probe '+a)
   probes.push(a)
   continue
  }
  if(!['source','current','resistor','wire'].includes(kind)||kind!=='wire'&&(extra.length||v===undefined))
   throw SyntaxError('Use current(A,B,amps), wire(A,B), resistor(A,B,ohms) or source(plus,minus,volts)')
  pair(a,b)
  const part={kind,a,b}
  if(kind==='wire'){
   if(v!==undefined)part.bends=require('./wire-route.cjs').bends([v,...extra],number,components.length)
   const from=bus.get(b)
   for(const [key,value] of bus)if(value===from)bus.set(key,bus.get(a))
  }else{
   part.value=number(v)
   if(kind==='source'){
    source??=part
   }else if(kind==='current')part.current=part.value
   else if(part.value<1e-6)throw RangeError('Resistance must be at least 0.000001 ohms')
  }
  components.push(part)
 }
 if(!source&&!ground)throw TypeError('Provide a voltage source or ground reference')
 // Modified nodal analysis. Each ideal voltage source adds a current unknown
 // and one signed potential constraint. Wires already share a bus.
 const ref=bus.get(ground||source.b)
 const nodes=[...new Set(bus.values())].filter(k=>k!==ref)
 const sources=components.filter(c=>c.kind==='source')
 const n=nodes.length+sources.length
 if(n>32)throw RangeError('Use at most 32 unknown node voltages and source currents')
 const rows=Array.from({length:n},()=>Array(n).fill(0)),rhs=Array(n).fill(0)
 const index=id=>nodes.indexOf(bus.get(id))
 for(const part of components){
  const i=index(part.a),j=index(part.b)
  if(part.kind==='source'){
   if(i===j)throw RangeError('Wire short across the voltage source')
   const k=nodes.length+sources.indexOf(part)
   if(i>=0)rows[i][k]=rows[k][i]=1
   if(j>=0)rows[j][k]=rows[k][j]=-1
   rhs[k]=part.value
  }else if(part.kind==='current'){
   if(i>=0)rhs[i]-=part.value
   if(j>=0)rhs[j]+=part.value
  }else if(part.kind==='resistor'){
   for(const [p,q] of [[i,j],[j,i]])if(p>=0){
    rows[p][p]+=1/part.value
    if(q>=0)rows[p][q]-=1/part.value
   }
  }
 }
 const solution=solve(rows,rhs,'Circuit has a floating or ill-conditioned node or inconsistent sources')
 const potentials=Object.fromEntries(sites.map(p=>[p.id,index(p.id)<0?0:solution[index(p.id)]]))
 sources.forEach((s,i)=>s.current=solution[nodes.length+i])
 for(const p of components)if(p.kind==='resistor')p.current=(potentials[p.a]-potentials[p.b])/p.value
 return {parts:components,components,probes,voltage:potentials,...ground?{ground}:{}}
}
module.exports={circuit}

module.exports.truss=function truss({sites,commands,pair,get,number}){
 const n=2*sites.length
 if(n>32)throw RangeError('Use at most 16 truss joints')
 const rows=Array.from({length:n},()=>Array(n).fill(0)),rhs=Array(n).fill(0)
 const members=[],supports=[],loads=[],reactions={}
 for(const [kind,a,...args] of commands){
  const site=get(a)
  if(kind==='bar'&&args.length===1){
   const b=args[0],[p,q]=pair(a,b),dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy)
   const j=members.length
   for(const [axis,value] of [dx/d,dy/d].entries()){
    rows[2*p.index+axis][j]=value
    rows[2*q.index+axis][j]=-value
   }
   members.push({a,b})
  }else if(kind==='load'&&args.length===2){
   const [x,y]=args.map(number)
   rhs[2*site.index]-=x;rhs[2*site.index+1]-=y
   loads.push({a,x,y})
  }else if(['pin','roller'].includes(kind)&&args.length===0){
   if(Object.hasOwn(reactions,a))throw TypeError('Duplicate support at '+a)
   supports.push({kind,a});reactions[a]=[0,0]
  }else throw TypeError('Use bar(A,B), load(A,x,y), pin(A) or roller(A)')
 }
 const unknowns=supports.flatMap(({a,kind})=>(kind==='pin'?[0,1]:[1]).map(axis=>({a,axis})))
 if(!members.length||members.length+unknowns.length!==n)throw RangeError('Expected a statically determinate truss')
 unknowns.forEach(({a,axis},i)=>rows[2*get(a).index+axis][members.length+i]=1)
 const values=solve(rows,rhs,'Truss is unstable or ill-conditioned')
 members.forEach((m,i)=>m.force=values[i])
 unknowns.forEach(({a,axis},i)=>reactions[a][axis]=values[members.length+i])
 return {parts:members,members,loads,supports,reactions}
}
