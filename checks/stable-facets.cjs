'use strict'
const fs=require('node:fs'),assert=require('node:assert/strict')
const {chromium}=require('../sdk/node_modules/playwright')
const sdk=require('../sdk')
;(async()=>{
 const b=await chromium.launch()
 try{
  const p=await b.newPage({offline:true,viewport:{width:640,height:380}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  for(const id of ['bored-hub','breakwater']){
   const source=fs.readFileSync(__dirname+'/../sdk/examples/scenes/'+id+'.dd','utf8')
   const svg=sdk.generateDiagram(source,{format:'interactive-svg',theme:'dark'}).svg
   await p.setContent('<style>body{margin:0}</style>'+svg)
   const poses=await p.evaluate(async id=>{
    const root=document.querySelector('svg'),stage=root.querySelector('[data-stage]')
    root.setPointerCapture=()=>{}
    function frame(){
     const parts=Array.from(stage.children),path=p=>p.getAttribute('d')
     const cap=id==='bored-hub'?parts.find(p=>path(p).split('M').length===7):parts.filter(p=>p.dataset.object==='D').at(-1)
     const gradient=root.querySelector('linearGradient[id^="finish-'+cap.dataset.object+'-"]')
     const [a,b,c,d]=['x1','y1','x2','y2'].map(k=>+gradient.getAttribute(k))
     const [x,y]=path(cap).split('L')[0].slice(1).split(' ').map(Number)
     const tone=((x-a)*(c-a)+(y-b)*(d-b))/((c-a)**2+(d-b)**2)
     return {tone,shade:cap.dataset.shade,rule:cap.getAttribute('fill-rule'),d:path(cap),all:stage.innerHTML,
      colors:parts.filter(p=>p.dataset.object==='M').flatMap(p=>path(p).split('M').slice(1).map(()=>p.dataset.shade)).sort().join(',')}
    }
    const emit=(type,x,y)=>root.dispatchEvent(new PointerEvent(type,{bubbles:true,button:0,pointerId:1,clientX:x,clientY:y}))
    const start=frame(),series=[]
    emit('pointerdown',320,160)
    for(let i=0;i<60;i++){
     emit('pointermove',320+4*i,160+40*Math.sin(i/15))
     await new Promise(requestAnimationFrame)
     const {all,...pose}=frame()
     series.push({...pose,same:all===start.all})
    }
    const last=frame()
    emit('pointerup',556,130)
    await new Promise(requestAnimationFrame)
    return {series,release:last.all===frame().all}
   },id)
   const {series,release}=poses
   console.log(id,'cap levels',new Set(series.map(p=>p.shade)).size,'fill rules',new Set(series.map(p=>p.rule)),'stationary',series[0].same)
   const drift=Math.max(...series.map(p=>Math.abs(p.tone-series[0].tone)))
   console.log(id,'gradient drift at cap vertex',drift)
   assert(drift<.0002)
   assert(release)
   assert(series[0].same)
   assert(new Set(series.map(p=>p.d)).size>50)
   assert(series.every(p=>p.shade===series[0].shade&&p.rule==='evenodd'))
   const animated=sdk.generateDiagram(source,{format:'animated-svg',theme:'dark'}).svg
   await p.setContent(animated)
   const playback=await p.evaluate(id=>{
    const root=document.querySelector('svg')
    root.pauseAnimations()
    const samples=[]
    for(const t of [.01,.68,1.56,2.1,2.95,4.52]){
     root.setCurrentTime(t)
     const parts=Array.from(root.querySelectorAll('[data-stage] path')).filter(p=>p.getClientRects().length)
     const cap=id==='bored-hub'?parts.find(p=>p.getAttribute('d').split('M').length===7):
      parts.filter(p=>getComputedStyle(p).fill.includes('finish-D-')).at(-1)
     const gradient=root.querySelector('linearGradient[id^="finish-'+(id==='bored-hub'?'M':'D')+'-"]')
     const [a,b,c,d]=['x1','y1','x2','y2'].map(k=>gradient[k].animVal.value)
     const [x,y]=cap.getAttribute('d').split('L')[0].slice(1).split(' ').map(Number)
     samples.push({x,tone:((x-a)*(c-a)+(y-b)*(d-b))/((c-a)**2+(d-b)**2)})
    }
    return samples
   },id)
   assert(new Set(playback.map(p=>p.x)).size>3)
   assert(playback.every(p=>Math.abs(p.tone-playback[0].tone)<.0002),JSON.stringify(playback))
   if(id==='breakwater')assert(series.every(p=>p.colors===series[0].colors))
  }
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
