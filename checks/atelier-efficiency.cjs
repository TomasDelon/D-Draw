'use strict'
// Optional argument: an extracted sdk from c5c9636. Report process CPU
// separately from wall time. Neither is a measurement of browser rendering.
const assert=require('node:assert/strict')
const path=require('node:path')
const sdk=require('../sdk')
const before=process.argv[2]&&require(path.resolve(process.argv[2]))
const scene=require('../sdk/scene.cjs')
const sources=require('../gallery/atelier.cjs').additions()
const entry=id=>sources.find(r=>r.id==='lab-'+id).source
const source=entry('double-pendulum')
const pngless=source.replaceAll('=scan(','=samples(')
const bytes=s=>Buffer.byteLength(sdk.generateDiagram(s,{format:'interactive-svg',theme:'dark'}).svg)
const median=a=>a.slice().sort((x,y)=>x-y)[Math.floor(a.length/2)]
const round=x=>Number(x.toFixed(3))
function compare(task,base,next,inputs){
 const invoke=fn=>inputs.map(([time,controls])=>fn(time,controls))
 const baseline=invoke(base),result=invoke(next)
 for(let i=0;i<baseline.length;i++){
  const a=baseline[i],b=result[i]
  for(const name of Object.keys(a)){
   if(typeof a[name]==='number')assert.ok(Math.abs(a[name]-b[name])<1e-8,task+' '+i+' '+name)
   else assert.deepEqual(a[name],b[name])
  }
 }
 const times=[[],[]],cpu=[[],[]]
 for(let j=0;j<7;j++){
  for(const k of j%2?[1,0]:[0,1]){
   const start=performance.now(),u=process.cpuUsage()
   invoke(k?next:base)
   const d=process.cpuUsage(u)
   times[k].push((performance.now()-start)/inputs.length)
   cpu[k].push((d.user+d.system)/1000/inputs.length)
  }
 }
 console.log(JSON.stringify({task,n:inputs.length,pairs:7,beforeAfterWallMs:times.map(a=>round(median(a))),beforeAfterCpuMs:cpu.map(a=>round(median(a))),cpuRuns:cpu.map(a=>a.map(round))}))
}
const a=sdk.compileSampler(pngless),b=sdk.compileSampler(source)
for(let i=0;i<=24;i++)assert.ok(a(i/24).svg===b(i/24).svg,'trace '+i)
console.log({sameFrames:25,expandedBytes:bytes(pngless),compactBytes:bytes(source)})
for(const id of ['double-pendulum','pressure-head','adding-fields','pendulum-portrait','twin-ripples','stable-merge']){
 const s=entry(id)
 const {spec}=scene.parse(s,true)
 const complete=scene.renderer({...spec,queryOnly:true}).query
 const query=sdk.compileProgram(s)
 compare('observation slice '+id,complete,query,Array.from({length:160},(_,i)=>[query.seconds*i/160,{}]))
}
// Both runtimes receive identical equations. The earlier parser lacks static guards.
const shared=source.split('\n').filter(line=>!line.startsWith('expect(')).join('\n')
if(before)compare('two trajectories, new initial conditions',before.compileProgram(shared),sdk.compileProgram(shared),
 Array.from({length:14},(_,i)=>[1+i/5,{a:1.75+i/22}]))
