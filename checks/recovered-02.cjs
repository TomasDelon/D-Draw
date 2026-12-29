'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const sdk=require('../sdk')
const {usIntervals}=require('../gallery/language.cjs')
const ids=require('../gallery/recovered.json').slice(2).map(([id])=>id)
const read=id=>fs.readFileSync(path.join(__dirname,'../sdk/examples/verification/recovered',id+'.dd'),'utf8').trim()
const near=(x,y)=>assert(Math.abs(x-y)<1e-7,x+' != '+y)
const sample=(source,phase=0)=>sdk.sampleDrawing(source,phase).observations.signals
function set(src,name,value){
 const out=src.replace(new RegExp('^'+name+'=drag\\([^,]+','m'),name+'=drag('+value)
 assert.ok(out.includes(name+'=drag('+value+','))
 return out
}
for(const id of ids){
 const src=read(id)
 for(const format of ['static-svg','interactive-svg','animated-svg']){
  const revision=sdk.createRevision(src,{format,theme:'dark'})
  assert.doesNotMatch(revision.artifact,/\b(?:NaN|Infinity)\b/)
  const doc=sdk.recoverRevision(sdk.shareRevision(revision.manifest,revision.artifact))
  assert.equal(doc.manifest.source.input,src)
 }
}
for(const id of ['point-continuity','punctured-limit','sequence-tail']){
 const src=read(id),american=usIntervals(src)
 assert.notEqual(src,american)
 assert.notEqual(sdk.sampleDrawing(src,0).svg,sdk.sampleDrawing(american,0).svg)
 assert.deepEqual(sample(src),sample(american))
}
for(const eps of [.11,.2,.3,.5,.73]){
 const {index,maxTail}=sample(set(read('sequence-tail'),'eps',eps))
 assert(maxTail<eps&&1/(index-1)>=eps)
}
for(const id of ['point-continuity','punctured-limit'])for(const eps of id==='point-continuity'?[.11,.39,.52]:[.32,.6,.96])for(const x of [.03,.8,1,1.05,1.98]){
 const r=sample(set(set(read(id),'eps',eps),'u',x))
 near(r.defined,Number(id==='point-continuity'||x!==1))
 near(r.error,id==='point-continuity'?.6*Math.abs(x-1):Math.abs(x*x-1))
 if(r.defined&&Math.abs(x-1)<r.delta)assert(r.error<eps)
}
for(const p of [.02,.15,.4,.5,.98]){
 const r=sample(set(read('binomial-mean'),'p',p))
 near(r.total,1);near(r.mean,10*p)
}
for(let n=0;n<=20;n++){
 const q=n/20
 const links=sample(read('four-bar-trace'),q)
 near(links.coupler,230);near(links.rocker,160)
 const h=sample(read('harmonic-chain'),q)
 near(h.vertical,h.sumValue)
 const w=sample(read('rolling-trace'),q)
 near(w.x,69+46*(4*Math.PI*q-Math.sin(4*Math.PI*q)))
 near(w.y,282-46*(1-Math.cos(4*Math.PI*q)))
 const c=sample(set(read('cubic-construction'),'u',q))
 const bezier=(a,b,c,d)=>(1-q)**3*a+3*q*(1-q)**2*b+3*q*q*(1-q)*c+q**3*d
 near(c.x,bezier(82,191,491,630));near(c.y,bezier(376,26,448,86))
 near(sample(set(read('ellipse-foci'),'u',Math.min(q*2*Math.PI,6.28318530717))).total,536)
}
for(const id of ['rigid-dissection','half-turn-area']){
 near(sample(read(id),0).progress,0)
 near(sample(read(id),.5).progress,1)
 near(sample(read(id),1).progress,0)
}
console.log(ids.length,'studies in three SVG modes, both interval conventions and numerical probes passed')

// Inspect the rendered triangles. An unchanged progress signal alone cannot
// catch a wrong pivot, swapped leg or translation in a source program.
function triangles(source,phase){
 const {svg}=sdk.sampleDrawing(source,phase)
 return Array.from(svg.matchAll(/<g transform="translate\(([-.\d]+) ([-.\d]+)\) rotate\(([-.\d]+)\) scale\(1\)" opacity="[^"]+">\s*<path d="M ([-.\d]+) ([-.\d]+) L ([-.\d]+) ([-.\d]+) L ([-.\d]+) ([-.\d]+) Z"/g),match=>{
  const [dx,dy,degrees,...coords]=match.slice(1).map(Number)
  const angle=degrees*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle)
  return [0,2,4].map(i=>[dx+c*coords[i]-s*coords[i+1],dy+s*coords[i]+c*coords[i+1]])
 })
}
function assertVertices(actual,expected){
 const key=pts=>pts.map(p=>p.map(x=>Math.round(x*1e6)).join(',')).sort().join('|')
 assert.deepEqual(actual.map(key).sort(),expected.map(key).sort())
}
for(const [a,b] of [[165,220],[205,180]]){
 const source=read('rigid-dissection').replace('a=165','a='+a).replace('b=220','b='+b)
 const s=a+b
 assertVertices(triangles(source,0),[
  [[0,0],[a,0],[0,b]],[[s,0],[s,a],[a,0]],
  [[s,s],[b,s],[s,a]],[[0,s],[0,b],[b,s]]
 ])
 assertVertices(triangles(source,.5),[
  [[0,a],[a,a],[0,s]],[[a,s],[0,s],[a,a]],
  [[s,0],[s,a],[a,0]],[[a,a],[a,0],[s,a]]
 ])
 near(sample(source,.5).uncovered,a*a+b*b)
}
assertVertices(triangles(read('half-turn-area'),0),[[[120,356],[440,356],[250,176]]])
assertVertices(triangles(read('half-turn-area'),.5),[[[570,176],[250,176],[440,356]]])
console.log('Rendered dissection vertices, complementary areas and half-turn pivot passed')
