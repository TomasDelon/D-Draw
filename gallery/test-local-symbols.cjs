'use strict'
const assert=require('node:assert/strict')
const sdk=require('../sdk')
const {read}=require('./language.cjs')
const entries=require('./sources.json')
const exceptions=new Set(['mo-bius-band','trefoil-knot','klein-bottle','fused-rings'])
const symbols=svg=>[...svg.matchAll(/<text\b[^>]*>(.*?)<\/text>/gs)].map(m=>m[1].replace(/<[^>]*>/g,''))
for(const {id,folder,format='interactive-svg'} of entries){
 const svg=sdk.generateDiagram(read(id,folder),{theme:'dark',format}).svg.split('<script')[0]
 if(!exceptions.has(id))assert(symbols(svg).length||/<use [^>]*href="#dd-mark-/.test(svg),id+' has no local symbols. Review the teaching purpose.')
}
const near=(x,y)=>assert(Math.abs(x-y)<1e-6,x+' != '+y)
for(const id of ['critical-angle','refraction-into-the-denser-medium']){
 const seen=new Set()
 for(let i=0;i<=40;i++){
  const {observations:o,svg}=sdk.sampleDrawing(read(id),i/40)
  const names=symbols(svg)
  for(const key of ['n1','n2','N','i','r'])assert(names.includes(key),id+' '+key)
  const transmitted=o.thetaTransmitted!==null
  seen.add(transmitted)
  assert.equal(names.includes('t'),transmitted)
  if(transmitted)near(o.n1*Math.sin(o.thetaIncident),o.n2*Math.sin(o.thetaTransmitted))
  else assert(o.thetaIncident>o.criticalAngle)
 }
 assert.equal(seen.size,id==='critical-angle'?2:1)
}
for(let i=0;i<=20;i++){
 const sample=id=>sdk.sampleDrawing(read(id),i/40).observations.objects
 const wave=sample('F08-A')
 const [a,b]=Object.values(wave).find(obj=>obj.lines?.length===3).lines[0]
 near(b[0]-a[0],4)
 for(const n of ['A','B','C','D'])near(Math.sin(Math.PI*wave[n].points[0][0]/2),0)
 for(const id of ['voltage-divider','moving-load']){
  const [x,y]=sample(id).Q.points[0]
  near(y,id==='moving-load'?8*x/6:18/(x+2))
 }
}
for(const id of ['horizontal-section-of-a-helicoid','two-circles-in-a-torus']){
 for(const format of ['static-svg','interactive-svg','animated-svg']){
  const {svg}=sdk.generateDiagram(read(id),{format})
  assert.match(svg,/href="#dd-mark-section0"/)
  assert.match(svg,/href="#dd-mark-section1"/)
  assert.doesNotMatch(svg,/NaN|Infinity(?=")/)
 }
}
console.log('Gallery symbol inventory, optical transitions, nodes, load and voltage curves, and linked sections passed')
