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
const dir=path.join(out,'comparison-final')
fs.mkdirSync(dir,{recursive:true})
function frame(row){
 const html=row.language==='HTML'
 let source=html?row.source:gunzipSync(Buffer.from(row.svg,'base64')).toString().replace(/^<svg\b[^>]*>/,s=>s.replace(/ (width|height)="[^"]*"/g,'').replace('<svg ','<svg width="100%" height="100%" ')+'<style>svg:root{background:#101010!important}</style>')
 if(!html && (source.includes('id="playback"')||/^scene\(/.test(row.source)&&!row.source.includes('camera(')&&!row.source.includes('drag('))){
  source=source.replace(/<svg\b[^>]*>/,s=>s+`<script><![CDATA[
   window.testFrames=[]
   window.requestAnimationFrame=f=>testFrames.push(f)
   const media=window.matchMedia.bind(window)
   window.matchMedia=q=>media(q.includes('reduced-motion')?'not all':q)
  ]]></script>`)
 }
 return '<iframe sandbox="allow-scripts" src="data:'+(html?'text/html':'image/svg+xml')+';base64,'+Buffer.from(source).toString('base64')+'"></iframe>'
}
// Only report an attempted interaction when a painted target is reachable.
async function advance(frame,t,back){
 if(!t.mode)return false
 await frame.evaluate(({mode,back})=>{
  if(mode==='keys'){
   for(let i=0;i<32;i++)document.querySelector('svg').dispatchEvent(new KeyboardEvent('keydown',{bubbles:true,key:back?'ArrowLeft':'ArrowRight'}))
  }else if(mode==='step'){
   const el=document.querySelector('[data-click='+(back?'undo':'next')+']')
   el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,isPrimary:true,button:0}))
  }else{
   window.tick??=performance.now()
   for(let i=0;i<60;i++){
    window.tick+=1000/60
    for(const f of window.testFrames.splice(0))f(window.tick)
   }
  }
 },{mode:t.mode,back})
 return true
}
function locate(previous){
 const hits=[]
 for(const [index,e] of document.querySelectorAll('svg *,canvas').entries()){
  const drag=e.closest('[data-drag]')?.getAttribute('data-drag')
  if(previous&&(previous.drag?previous.drag!==drag:index!==previous.index))continue
  const cursor=getComputedStyle(e).cursor
  if(!e.matches('.halo,.hot')&&!['grab','move','ew-resize','ns-resize','col-resize','row-resize'].includes(cursor))continue
  const r=e.getBoundingClientRect()
  if(!r.width||!r.height)continue
  const x=r.x+r.width/2,y=r.y+r.height/2
  if(!e.contains(document.elementFromPoint(x,y)))continue
  hits.push({drag,index,x,y,cursor,area:r.width*r.height})
 }
 // The left limit can end up underneath the right limit's hit region.
 if(!previous&&hits.some(h=>h.drag==='a')&&hits.some(h=>h.drag==='b'))
  return hits.find(h=>h.drag==='b')
 const first=hits.sort((a,b)=>a.area-b.area)[0]
 if(first)return first
 if(document.querySelector('[data-current-state]'))return {mode:'keys'}
 if(document.querySelector('[data-click="next"]'))return {mode:'step'}
 if(document.querySelector('#playback')||window.testFrames?.length)return {mode:'clock'}
 return null
}
;(async()=>{
 const b=await chromium.launch()
 const file=path.join(dir,'report.json')
 const selected=process.argv.slice(3)
 const report=selected.length?JSON.parse(fs.readFileSync(file,'utf8')).filter(r=>!selected.includes(r.id)):[]
 for(const id of selected)assert(ids.includes(id),id)
 try{
  for(const w of [365,720,1024]){
   const p=await b.newPage({offline:true,viewport:{width:2*w,height:w},reducedMotion:'reduce'})
   let errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   for(const [index,id] of ids.entries()){
    if(selected.length&&!selected.includes(id))continue
    errors=[]
    const pair=[archive[index],current.find(r=>r.id===id)]
    const load=async()=>{
     await p.mouse.move(0,0)
     await p.setContent('<style>body{display:flex;margin:0;background:#101010}iframe{border:0;width:50vw;height:100vh}</style>'+pair.map(frame).join(''))
     await p.waitForTimeout(120)
     assert.equal(p.frames().length,3)
    }
    await load()
    const targets=await Promise.all(p.frames().slice(1).map(f=>f.evaluate(locate)))
    if(id==='tetrahedral'&&!targets[1])targets[1]={x:w/2,y:w/2,cursor:'grab',root:true}
    const shot=async label=>p.screenshot({path:path.join(dir,id+'-'+w+'-'+label+'.png')})
    await shot('initial')
    for(const [i,t] of targets.entries()){
     if(!t)continue
     if(await advance(p.frames()[i+1],t,false))continue
     const vertical=['upper','lower'].includes(t.drag)||['ns-resize','row-resize'].includes(t.cursor)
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
     const vertical=['upper','lower'].includes(t.drag)||['ns-resize','row-resize'].includes(t.cursor)
     if(await advance(p.frames()[i+1],t,true)){reverse[i]=t.mode!=='clock';continue}
     const f=p.frames()[i+1],newTarget=t.root?t:await f.evaluate(locate,t)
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
   report.sort((a,b)=>a.w-b.w||ids.indexOf(a.id)-ids.indexOf(b.id))
   fs.writeFileSync(file,JSON.stringify(report,null,2))
   console.log(w,report.length,'pairs',report.filter(r=>r.errors.length).length,'with errors')
  }
  assert.equal(report.length,3*ids.length)
  assert.deepEqual(report.filter(row=>row.errors.length),[])
 }finally{await b.close()}
})()
