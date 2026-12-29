'use strict'
const {chromium}=require('../sdk/node_modules/playwright')
const {gunzipSync}=require('node:zlib')
const assert=require('node:assert/strict')
const html=require('node:fs').readFileSync(require('node:path').resolve(__dirname,'../output/gallery/D-Draw-Gallery.html'),'utf8')
const {rows}=JSON.parse(html.split('const {rows,palette,library}=')[1].split('\n')[0])
const gestures={
 domination:[221,86,320,86],'norm-peak':[492,240,555,240],
 'connected-disks':[441,219,385,219],'interior-closure':[368,190,452,190],
 'square-lift':[180,232,250,232],pitchfork:[487,211,217,211],
 'conditional-mean':[226,174,226,250],'probability-limit':[433,260,470,260],
 eigenbasis:[131,214,105,240],'cable-catch':[363,55,495,55],
 'rough-impact':[305,215,390,215],'strain-grid':[525,339,428,339],
 'tape-table':[360,122,610,122],'mutex-pair':[150,350,150,108],
 datapath:[447,58,623,58],'regex-steps':[442,63,616,63],'queue-route':[360,215,257,215]
}
;(async()=>{
 const b=await chromium.launch()
 try{
  const p=await b.newPage({offline:true,reducedMotion:'reduce',viewport:{width:720,height:460}})
  const issues=[]
  p.on('pageerror',e=>issues.push(e.message))
  for(const [name,[x,y,u,v]] of Object.entries(gestures)){
   const r=rows.find(e=>e.id==='world-'+name)
   await p.setContent('<style>body{margin:0}</style>'+gunzipSync(Buffer.from(r.svg,'base64')).toString())
   const state=()=>p.evaluate(()=>[...document.querySelectorAll('[data-bind]')].map(e=>e.outerHTML).join(''))
   const before=await state()
   await p.mouse.move(x,y)
   await p.mouse.down()
   await p.mouse.move(u,v,{steps:5})
   await p.mouse.up()
   await p.waitForTimeout(70)
   if(before===await state())issues.push(name+' did not change')
  }
  assert.deepEqual(issues,[])
  console.log('17 exported drawings responded to pointer movement offline')
 }finally{await b.close()}
})()
