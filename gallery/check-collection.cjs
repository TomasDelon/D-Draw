'use strict'
const {chromium}=require('../sdk/node_modules/playwright')
const assert=require('node:assert/strict')
const {read:source}=require('./language.cjs')
const {gunzipSync}=require('node:zlib')
const sdk=require('../sdk')
const url=require('node:url').pathToFileURL(__dirname+'/../output/gallery/Studies.html').href
const entries=require('./sources.json')
require('./test-local-symbols.cjs')
const read=id=>source(id,entries.find(row=>row.id===id).folder)
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,x+' != '+y)
for(let step=0;step<=20;step++){
 for(const id of ['M01-A','M03-A','M03-B','M05-A','M10-A','I01-A','M15-A','M19-C']){
  const src=read(id).replace(/drag\(([^,]+),([^,]+),([^)]+)\)/,(_,s,l,h)=>'drag('+(step===20?h:(+l+((h==='2*pi'?2*Math.PI:h)-l)*step/20).toFixed(12))+','+l+','+h+')')
  const obj=sdk.sampleDrawing(src,0).observations.objects
  const p=k=>obj[k].points[0],x=k=>p(k)[0],y=k=>p(k)[1]
  if(id==='M01-A')assert(y('B')<=y('P')+1e-9&&y('P')<=y('A')+1e-9)
  if(id==='M03-A'){near(y('A'),y('B'));near(x('C'),0)}
  if(id==='M03-B')near((y('B')-y('A'))/(x('B')-x('A')),1.25*y('P'))
  if(id==='M05-A')near((x('A')-x('B'))*(x('N')-x('P'))+(y('A')-y('B'))*(y('N')-y('P')),0)
  if(id==='M10-A')near(Math.hypot(x('P')-x('F'),y('P')-y('F')),y('P')-y('H'))
  if(id==='I01-A'){near(y('L')+y('R'),-y('P'));near(8*y('R'),-x('C')*y('P'))}
  if(id==='M15-A'){const xs=Array.from('ABCDEFX',x);near(x('U'),xs.reduce((a,b)=>a+b)/7);near(x('V'),xs.sort((a,b)=>a-b)[3])}
  if(id==='M19-C')assert(y('Q')>=y('P')-1e-9)
 }
}
;(async()=>{
 const b=await chromium.launch()
 try{
 const p=await b.newPage({offline:true,viewport:{width:1100,height:850}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(url)
 const rows=await p.locator('article').evaluateAll(cards=>cards.map(c=>c.row))
 assert.deepEqual(rows.map(r=>r.id).sort(),entries.map(r=>r.id).sort())
 for(const r of rows){
  assert.equal(r.source,read(r.id))
  assert.equal(gunzipSync(Buffer.from(r.svg,'base64')).toString(),sdk.generateDiagram(r.source,{theme:'dark',format:r.format}).svg)
 }
 for(const width of [1100,375]){
  await p.setViewportSize({width,height:850})
  for(const id of ['M01-A','M03-A','M03-B','M05-A','M10-A','I01-A','M15-A','M19-C']){
   await p.locator('input').fill(id)
   const tile=p.locator('article').first()
   await tile.evaluate(el=>el.scrollIntoView({block:'center'}))
   const f=tile.frameLocator('iframe'),handle=f.locator('[data-handle]').first()
   await handle.waitFor({timeout:4000})
   const box=await handle.boundingBox()
   // Chromium reports the frame border origin for nested element boxes.
   const [dx,dy]=await tile.locator('iframe').evaluate(el=>{
    const css=getComputedStyle(el)
    return [parseFloat(css.paddingLeft),parseFloat(css.paddingTop)]
   })
   await p.mouse.move(box.x+box.width/2+dx,box.y+box.height/2+dy)
   await p.mouse.down();await p.mouse.move(box.x-38+dx,box.y+box.height/2+12+dy,{steps:6});await p.mouse.up()
   await p.waitForTimeout(100)
   const after=await handle.boundingBox()
   assert(Math.hypot(after.x-box.x,after.y-box.y)>2,id+' drag at '+width)
   await tile.hover()
   await tile.getByLabel('Show source').click({timeout:3000})
   assert.equal(await tile.locator('pre').textContent(),read(id))
   await tile.getByLabel('Hide source').click()
  }
 }
 assert.deepEqual(errors,[])
 console.log(rows.length,'sources matched, 168 numerical checks and 16 gestures passed')
 }finally{await b.close()}
})()
