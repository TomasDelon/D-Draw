'use strict'
const assert=require('node:assert/strict'),sdk=require('../sdk')
const {read}=require('../gallery/language.cjs')
const sample=(name,t)=>sdk.sampleDrawing(read(name,'atlas'),t).observations
// Convert stroke midpoints to the numbered cells in the two-row sieve.
for(const [phase,expected] of [[0,[4,6,8,10]],[.5,[4,6,8,9,10]]]){
 const cells=Object.values(sample('M08-B',phase).objects).flatMap(o=>o.lines||[])
  .filter(([a,b])=>Math.abs(a[0]-b[0])>.1)
  .map(([a,b])=>Math.round(2+(a[0]+b[0])/2-5*(a[1]+b[1])/2))
 assert.deepEqual(cells.sort((a,b)=>a-b),expected)
}
for(const phase of [0,.16,.32,.5,.75,1]){
 for(const name of ['C01-A','C01-B','C02-B']){
  const {objects,values}=sample(name,phase)
  const [lhs,rhs]=name==='C01-A'?[values.probe,9]:name==='C01-B'?[values.sum,12]:[values.value,4]
  const symbols=Object.values(objects).map(o=>o.caption?.text)
  if(values.done||values.gap)continue
  assert(Number.isFinite(lhs-rhs))
  assert(symbols.includes(['lessSign','equalSign','moreSign'][1+Math.sign(lhs-rhs)]),name+' at '+phase+' '+JSON.stringify(values))
 }
}
const worlds=require('../gallery/worlds.cjs').entries()
const source=id=>worlds.find(e=>e.id==='world-'+id).source
const program=id=>sdk.compileProgram(source(id))
const near=(x,y,tol=1e-8)=>assert(Math.abs(x-y)<tol,x+' != '+y)
const pressure=program('pressure')
for(const y of [61,102,288]){
 const {force,depth}=pressure(0,{y})
 near(depth,(410-y)*2/3)
 near(force,1000*9.81*((410-y)/90)**2/2)
}
const collision=program('oblique'),joint=program('articulation'),pair=program('coupling')
for(let i=0;i<=120;i++){
 const [px,py]=collision(i*5.3/120).momentum
 near(px,92);near(py,0)
 const [x,y]=joint(i*8/120).bob
 assert(Math.hypot(x-345,y-71)<=296.001)
 // Independent normal modes for identical unit masses and k=9, kc=2.
 const t=i/10,{first,second}=pair(t)
 near(first+second,212*.33*Math.cos(3*t),.04)
 near(first-second,212*.33*Math.cos(Math.sqrt(13)*t),.05)
}
assert.equal(program('processor')(0,{k:13}).sum,6)
assert.equal(program('race')(0,{k:5}).shared,1)
const tree=program('balanced')
assert.deepEqual(Array.from({length:7},(_,k)=>tree(0,{k}).height),[1,2,2,3,3,3,3])
for(const word of ['accc','bc','a','cc','abc']){
 const {configuration}=sdk.sampleDrawing(source('language').replace('accc',word),1).observations
 assert.equal(configuration.stop==='accept',/^[ab]c+$/.test(word),word)
}
// The CLI must offer exactly the program shown by the gallery. Historical
// SDK fixtures may still exist separately under their original file names.
const fs=require('node:fs'),path=require('node:path')
const packaged=new Map(require('../sdk/examples/author-index.json').map(e=>[e.id,e]))
const drawings=require('../gallery/full.cjs').inventory()
assert.equal(packaged.size,drawings.length)
for(const drawing of drawings){
 const entry=packaged.get(drawing.id)
 const src=entry.file?fs.readFileSync(path.join(__dirname,'../sdk/examples',entry.file),'utf8').trim():entry.source
 assert.equal(src,drawing.source,drawing.id)
}
console.log('Verified gallery sources, comparison steps and eight follow-up studies')
