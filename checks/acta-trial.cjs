const assert=require('node:assert/strict'),sdk=require('../sdk')
for(const model of ['terra','luna']){
 const sources=require('./fixtures/acta/'+model+'.json')
 const [motion,point,table]=sources
 for(const k of [1,4,9])for(const t of [0,.5,1.8,4]){
  const [x,v]=sdk.compileProgram(motion)(t,{k}).state
  assert(Math.abs(x-Math.cos(t*Math.sqrt(k)))<1e-6)
  assert(Math.abs(v+Math.sqrt(k)*Math.sin(t*Math.sqrt(k)))<1e-6)
 }
 assert.deepEqual(sdk.compileProgram(table)(0),{total:16,second:6})
 if(model==='luna')assert.throws(()=>sdk.compileProgram(point),/Missing end.*handle/)
 else{
  assert.equal(sdk.compileProgram(point)(0,{x:156}).length,156)
  assert.match(sdk.generateDiagram(point,{format:'interactive-svg'}).svg,/data-control/)
 }
 console.log(model,sources.map(s=>s.length))
}
