'use strict'
// Count changes within each implementation. No threshold, no visual pass score.
const {PNG}=require('../sdk/node_modules/playwright-core/lib/utilsBundle.js')
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const dir=path.join(__dirname,'../output/gallery/comparison-final')
const report=require(path.join(dir,'report.json'))
const rows=[]
for(const {w,id,errors,targets} of report){
 assert.deepEqual(errors,[])
 const [initial,boundary,reverse,reload]=['initial','boundary','reverse','reload'].map(label=>{
  const image=PNG.sync.read(fs.readFileSync(path.join(dir,id+'-'+w+'-'+label+'.png')))
  assert.equal(image.width,2*w)
  assert.equal(image.height,w)
  return image.data
 })
 function diff(a,b){
  const count=[0,0]
  for(let y=0;y<w;y++)for(let x=0;x<2*w;x++){
   const k=4*(y*2*w+x)
   if(a[k]!==b[k]||a[k+1]!==b[k+1]||a[k+2]!==b[k+2])count[+(x>=w)]++
  }
  return count
 }
 const row={id,w,forward:diff(initial,boundary),back:diff(boundary,reverse),reset:diff(initial,reload),
  probe:targets.map(t=>t?t.mode||'drag':'none')}
 rows.push(row)
 if(row.forward.includes(0)||row.back.includes(0))console.log(id,w,row.forward,row.back,row.probe)
}
fs.writeFileSync(path.join(dir,'deltas.json'),JSON.stringify(rows,null,2))
console.log(rows.length,'pairs measured,',rows.filter(r=>r.reset.some(Boolean)).length,'with reload differences')
assert.equal(rows.length,117)
for(const row of rows){
 assert.deepEqual(row.reset,[0,0],row.id+' reload at '+row.w)
 for(const count of [...row.forward,...row.back]){
  assert.equal(count>0,row.id!=='study-emission',row.id+' response at '+row.w)
 }
}
