'use strict'
// Reuse the published payload, stylesheet, frame isolation and source toggle.
// Only the host changes. A page change leaves the figure's own keys alone.
const fs=require('node:fs')
const assert=require('node:assert/strict')
const dir=__dirname+'/../output/gallery/'
const html=fs.readFileSync(dir+'D-Draw.html','utf8')
const marker='const {rows,palette,library}='
const data=html.split(marker)[1]?.split('\n')[0]
assert(data,'Publish the atlas before generating review pages')
const {rows}=JSON.parse(data)
const digest=bytes=>require('node:crypto').createHash('sha256').update(bytes).digest('hex')
const snapshot=digest(JSON.stringify(rows.map(r=>[r.id,digest(r.source),digest(require('node:zlib').gunzipSync(Buffer.from(r.svg,'base64'))),r.format])))
assert(fs.readFileSync(__dirname+'/EVIDENCE.md','utf8').includes('Snapshot `'+snapshot+'`'),'Verify this publication before review')
function pages(all){
 const count=Math.ceil(all.length/4),batch=[]
 const page=()=>Math.min(count,Math.max(1,Number(location.hash.slice(1))||1))|0
 function select(){
  const n=page()
  batch.splice(0,batch.length,...all.slice(4*n-4,4*n).map(row=>({...row,group:'Drafts'})))
  document.title='D Draw · '+n+' / '+count
 }
 select()
 window.addEventListener('hashchange',()=>{
  select()
  filter()
  window.scrollTo(0,0)
 })
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||e.target.closest('pre,button,input,select'))return
  const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0
  if(d&&page()+d>0&&page()+d<=count){
   e.preventDefault()
   location.hash=page()+d
  }
 })
 return batch
}
const start=html.indexOf(marker)
const result=html.slice(0,start)+'const {rows:all,palette,library}='+data+'\nconst rows=('+pages+')(all)'+html.slice(start+marker.length+data.length)
fs.writeFileSync(dir+'Review.html',result)
console.log(rows.length,'drawings in',Math.ceil(rows.length/4),'review groups')
