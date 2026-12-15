const sdk=require(process.env.DDRAW_SDK||'../sdk')
const assert=require('node:assert/strict')
const examples=require('../sdk/examples/verification/foundation.json')
const session=sdk.createModelSession()
const source=x=>'box(-2,2,-2,2,-2,2,24);G=graph(sin(x*y)+cos(x));P=point(G,'+x+',.4);N=normal(G,P);show(G.glass,P,N)'
const cold=[],warm=[],audit=[],separate=[]
function timed(fn,values){
 const t=performance.now(),value=fn()
 values.push(performance.now()-t)
 return value
}
for(let i=0;i<35;i++){
 const input=source((i-17)/10)
 const a=()=>timed(()=>session.update(input),warm),b=()=>timed(()=>sdk.sampleDrawing(input,0),cold)
 const [edit,full]=i%2?[a(),b()]:[b(),a()].reverse()
 assert.equal(edit.svg,full.svg)
 if(i)assert.deepEqual(edit.reused,['G'])
 const phases=[0,.25,.5,.75,1]
 const check=()=>assert.equal(timed(()=>sdk.auditDrawing(examples.Tangent),audit).metrics.sampled,5)
 const plain=()=>timed(()=>phases.map(t=>sdk.sampleDrawing(examples.Tangent,t)),separate)
 if(i%2){check();plain()}else{plain();check()}
}
for(const [name,values] of Object.entries({cold,warm,audit,separate})){
 const samples=values.slice(5).sort((a,b)=>a-b)
 console.log(name,'ms median',samples[15].toFixed(2),'p95',samples[28].toFixed(2))
}
