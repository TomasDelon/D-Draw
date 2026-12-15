'use strict'
const {args}=require('./lab-api.cjs')('light')
module.exports=function logic(op,a,{number}) {
 if(op!=='logictruth'&&op!=='logictiming')return undefined
 const timing=op==='logictiming'
 if(a.length<(timing?2:1)||a.length>(timing?129:128))throw RangeError('Expected up to 128 logic commands')
 const finite=s=>{const x=number(s);if(!Number.isFinite(x)||x<0||x>1e9)throw RangeError('Expected number from 0 to 1000000000');return x}
 const bit=s=>{const x=number(s);if(x!==0&&x!==1)throw RangeError('Expected bit 0 or 1');return x}
 const end=timing?finite(a[0]):0
 if(timing&&end===0)throw RangeError('Expected positive end time')
 const nodes=[],byName=new Map(),changes=[]
 for(const source of a.slice(timing?1:0)){
  const m=/^(input|gate|change)\((.*)\)$/.exec(source)
  if(!m)throw SyntaxError('Expected input, gate or change command')
  const f=args(m[2]),kind=m[1]
  if(kind==='change'){
   if(!timing||f.length!==3)throw TypeError('Expected change(input,time,bit) in timing model')
   changes.push({name:f[0],time:finite(f[1]),value:bit(f[2])});continue
  }
  const name=f[0]
  if(!/^[A-Za-z][A-Za-z0-9_]*$/.test(name)||byName.has(name))throw TypeError('Expected unique logic node name')
  let node
  if(kind==='input'){
   if(f.length!==2)throw TypeError('Expected input(name,bit)')
   node={name,kind,value:bit(f[1])}
  }else{
   if(f.length<4)throw TypeError('Expected gate(name,type,delay,inputs...)')
   const type=f[1],ins=f.slice(3),arity=type==='not'||type==='buf'?ins.length===1:ins.length>=2&&ins.length<=8
   if(!['not','buf','and','nand','or','nor','xor','xnor'].includes(type)||!arity)throw TypeError('Invalid gate type or arity')
   if(ins.some(n=>!byName.has(n)))throw TypeError('Gate inputs must name earlier nodes')
   node={name,kind,type,delay:finite(f[2]),ins}
  }
  nodes.push(node);byName.set(name,node)
 }
 const inputs=nodes.filter(n=>n.kind==='input'),gates=nodes.filter(n=>n.kind==='gate')
 if(!inputs.length||!gates.length||nodes.length>64)throw RangeError('Expected inputs and gates, at most 64 nodes')
 const evaluate=(n,values)=>{const v=n.ins.map(k=>values[k]);switch(n.type){case 'buf':return v[0];case 'not':return 1-v[0];case 'and':return +v.every(Boolean);case 'nand':return +!v.every(Boolean);case 'or':return +v.some(Boolean);case 'nor':return +!v.some(Boolean);case 'xor':return v.reduce((x,y)=>x^y,0);case 'xnor':return 1-v.reduce((x,y)=>x^y,0)}}
 const initial=()=>{const v=Object.fromEntries(inputs.map(n=>[n.name,n.value]));for(const n of gates)v[n.name]=evaluate(n,v);return v}
 if(!timing){
  if(inputs.length>10)throw RangeError('Truth tables allow at most 10 inputs')
  const rows=[];for(let i=0;i<2**inputs.length;i++){const v={};inputs.forEach((n,j)=>v[n.name]=(i>>(inputs.length-j-1))&1);for(const n of gates)v[n.name]=evaluate(n,v);rows.push(v)}
  const lines=[]
  // Small tables stay vector-only in static, interactive and animated models.
  // Large truth tables are still available for inspection beside another object.
  if(rows.length<=32&&nodes.length<=16){
   const columns=[...inputs,...gates]
   lines.push([[inputs.length-.5,.55,0],[inputs.length-.5,-rows.length+.45,0]])
   for(const [i,row] of rows.entries())for(const [x,n] of columns.entries()){
    if(row[n.name])lines.push([[x-.12,-i+.15,0],[x,-i+.26,0],[x,-i-.26,0]])
    else lines.push(Array.from({length:21},(_,j)=>[x+.17*Math.cos(Math.PI*j/10),-i+.26*Math.sin(Math.PI*j/10),0]))
   }
  }
  return {flat:true,lines,inputs:inputs.map(n=>n.name),outputs:gates.map(n=>n.name),rows}
 }
 for(const c of changes)if(!byName.has(c.name)||byName.get(c.name).kind!=='input'||c.time<=0||c.time>end)throw RangeError('Changes require an input and time in (0,end]')
 const seen=new Set();for(const c of changes){const k=c.name+'@'+c.time;if(seen.has(k))throw TypeError('Duplicate input change at same time');seen.add(k)}
 const values=initial(),events=changes.map(c=>({...c})),traces=Object.fromEntries(nodes.map(n=>[n.name,[[0,values[n.name]]]]));let processed=0
 while(events.length){
  if(events.length>4096)throw RangeError('Too many queued gate events. Reduce fan-out or shorten the simulation')
  events.sort((x,y)=>x.time-y.time);const time=events[0].time;if(time>end)break
  const batch=events.splice(0,events.findIndex(e=>e.time!==time)<0?events.length:events.findIndex(e=>e.time!==time))
  if((processed+=batch.length)>100000)throw RangeError('Timing event budget exceeded')
  const touched=new Set();for(const e of batch){if(values[e.name]!==e.value){values[e.name]=e.value;traces[e.name].push([time,e.value]);touched.add(e.name)}}
  for(const n of gates)if(n.ins.some(x=>touched.has(x))){const value=evaluate(n,values);events.push({name:n.name,time:time+n.delay,value})}
 }
 const lines=nodes.map((n,i)=>{const line=[[0,-i*2+traces[n.name][0][1],0]];for(const [t,v] of traces[n.name].slice(1)){line.push([t,line[line.length-1][1],0],[t,-i*2+v,0])}line.push([end,line[line.length-1][1],0]);return line})
 // The aspect ratio of a timing diagram does not depend on the time unit.
 for(const line of lines)for(const p of line)p[0]=p[0]/end*Math.max(10,3*nodes.length)
 return {flat:true,lines,traces,names:nodes.map(n=>n.name),end}
}
