'use strict'
const fs=require('node:fs'),assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const read=id=>fs.readFileSync(__dirname+'/examples/scenes/'+id+'.dd','utf8')
// Obtain the actual painted SVG facet under an interior pixel without
// depending on the selected palette or a browser's antialiasing.
function sample(id,a,b){
 const src=read(id).replace(/orbitCamera\(.*\)/,'orbitCamera('+a+',0,'+b+')')
 const svg=sdk.generateDiagram(src,{format:'static-svg'}).svg
 const paths=Array.from(svg.matchAll(/<path [^>]*data-shade="[^"]+"[^>]*>/g),m=>{
  const attr=k=>m[0].match(new RegExp(' '+k+'="([^"]*)"'))[1]
  return {name:attr('data-object'),d:attr('d'),loops:attr('d').split('M').slice(1).map(s=>s.slice(0,-1).split('L').map(v=>v.split(' ').map(Number)))}
 })
 assert(paths.length)
 const inside=(poly,x,y)=>poly.reduce((odd,[u,v],i)=>{
  const [p,q]=poly[(i+1)%poly.length]
  return odd!==((v>y)!==(q>y)&&x<u+(p-u)*(y-v)/(q-v))
 },false)
 const at=(x,y)=>paths.findLast(p=>p.loops.reduce((odd,l)=>odd!==inside(l,x,y),false))
 return {paths,at}
}
for(const elevation of [-23,23,41])for(const a of [-70,-35,20,65,125,155]){
 const {paths,at}=sample('bored-hub',a,elevation)
 const cap=paths.find(p=>p.loops.length===6)
 let checked=0
 for(const wall of paths.filter(p=>p!==cap)){
  const poly=wall.loops[0],p=poly[0],q=poly[1]
  if(Math.hypot(p[0]-q[0],p[1]-q[1])<55)continue
  if(q[0]<=p[0])continue
  checked++
  for(const t of [.04,.08,.15,.25,.5,.75,.85,.92,.96]){
   const [x,y]=p.map((v,i)=>v+t*(q[i]-v)+.5*(poly[3][i]-v))
   assert(at(x,y)===wall,'outer wall occluded at '+[a,t,x,y])
  }
 }
 assert(checked>0)
}
// The computed free surface stays below the crest. At positive elevations
// no wave facet may paint over the interior of the top of the prism.
const faces=sdk.sampleDrawing(read('breakwater'),0).observations.objects.M.faces
assert(Math.max(...faces.flat().map(p=>p[2]))<.115)
for(const a of [-155,-70,-25,5,23,52,80,115,160]){
 const {paths,at}=sample('breakwater',a,15)
 const dam=paths.filter(p=>p.name==='D')
 const cap=dam.map(p=>p.loops[0]).find(poly=>poly.length===4&&poly.every((p,i)=>p[0]!==poly[(i+1)%4][0]))
 assert(cap)
 for(const u of [.1,.35,.65,.9])for(const v of [.05,.25,.5,.75,.95]){
  const [x,y]=cap[0].map((p,i)=>p+u*(cap[1][i]-p)+v*(cap[3][i]-p))
  assert.equal(at(x,y)?.name,'D','crest occluded at '+[a,u,v])
 }
}
