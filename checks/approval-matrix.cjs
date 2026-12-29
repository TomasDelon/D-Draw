'use strict'
// Offline visual evidence only. Keep the archived implementation outside the site.
const fs=require('node:fs'),path=require('node:path')
const {chromium}=require('../sdk/node_modules/playwright')
const {gunzipSync}=require('node:zlib')
const assert=require('node:assert/strict')
require('./approved-sources.cjs')
const out=path.join(__dirname,'../output/gallery')
const read=file=>JSON.parse(fs.readFileSync(file,'utf8').split('const {rows,palette,library}=')[1].split('\n')[0]).rows
const archive=read(process.argv[2]||path.join(out,'Approved.html'))
const current=read(path.join(out,'D-Draw-Gallery.html'))
const ids=fs.readFileSync(path.join(__dirname,'../docs/APPROVED-SOURCES.md'),'utf8').split('\n').filter(l=>l.startsWith('| ')).slice(1).map(l=>l.split('|')[2].trim())
const dir=path.join(out,'comparison')
fs.mkdirSync(dir,{recursive:true})
function frame(row){
 const html=row.language==='HTML'
 const source=html?row.source:gunzipSync(Buffer.from(row.svg,'base64')).toString().replace(/^<svg\b[^>]*>/,s=>s.replace(/ (width|height)="[^"]*"/g,'').replace('<svg ','<svg width="100%" height="100%" ')+'<style>svg:root{background:#101010!important}</style>')
 return '<iframe sandbox="allow-scripts" src="data:'+(html?'text/html':'image/svg+xml')+';base64,'+Buffer.from(source).toString('base64')+'"></iframe>'
}
// Only report an attempted interaction when a painted target is reachable.
function locate(previous){
 const hits=[]
 for(const [index,e] of document.querySelectorAll('svg *,canvas').entries()){
  if(previous&&index!==previous.index)continue
  const cursor=getComputedStyle(e).cursor
  if(!['grab','move','ew-resize','ns-resize','col-resize','row-resize'].includes(cursor))continue
  const r=e.getBoundingClientRect()
  if(!r.width||!r.height)continue
  const x=r.x+r.width/2,y=r.y+r.height/2
  if(!e.contains(document.elementFromPoint(x,y)))continue
  hits.push({index,x,y,cursor,area:r.width*r.height})
 }
 return hits.sort((a,b)=>a.area-b.area)[0]||null
}
;(async()=>{
 const b=await chromium.launch()
 const report=[]
 try{
  for(const w of [365,720,1024]){
   const p=await b.newPage({offline:true,viewport:{width:2*w,height:w},reducedMotion:'reduce'})
   let errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   for(const [index,id] of ids.entries()){
    errors=[]
    const pair=[archive[index],current.find(r=>r.id===id)]
    const load=async()=>{
     await p.setContent('<style>body{display:flex;margin:0;background:#101010}iframe{border:0;width:50vw;height:100vh}</style>'+pair.map(frame).join(''))
     await p.waitForTimeout(120)
     assert.equal(p.frames().length,3)
    }
    await load()
    const targets=await Promise.all(p.frames().slice(1).map(f=>f.evaluate(locate)))
    const shot=async label=>p.screenshot({path:path.join(dir,id+'-'+w+'-'+label+'.png')})
    await shot('initial')
    for(const [i,t] of targets.entries()){
     if(!t)continue
     const vertical=['ns-resize','row-resize'].includes(t.cursor)
     const start=i*w
     await p.mouse.move(start+t.x,t.y)
     await p.mouse.down()
     await p.mouse.move(start+(vertical?t.x:w-3),vertical?w-3:t.y,{steps:4})
     await p.mouse.up()
    }
    await shot('boundary')
    const reverse=[false,false]
    for(const [i,t] of targets.entries()){
     if(!t)continue
     const vertical=['ns-resize','row-resize'].includes(t.cursor)
     const f=p.frames()[i+1],newTarget=await f.evaluate(locate,t)
     if(!newTarget)continue
     reverse[i]=true
     const start=i*w
     await p.mouse.move(start+newTarget.x,newTarget.y)
     await p.mouse.down()
     await p.mouse.move(start+(vertical?newTarget.x:3),vertical?3:newTarget.y,{steps:4})
     await p.mouse.up()
    }
    await shot('reverse')
    await load()
    await shot('reload')
    report.push({id,w,targets,reverse,errors})
   }
   await p.close()
   fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(report,null,2))
   console.log(w,report.length,'pairs',report.filter(r=>r.errors.length).length,'with errors')
  }
  assert.equal(report.length,3*ids.length)
  assert.deepEqual(report.filter(row=>row.errors.length),[])
 }finally{await b.close()}
})()
