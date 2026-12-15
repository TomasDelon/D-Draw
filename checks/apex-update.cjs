const assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const {chromium}=require('../sdk/node_modules/playwright')
const {truss}=require('../sdk/examples/verification/connected.json')
;(async()=>{
 const b=await chromium.launch()
 try{
  for(const [width,theme] of [[365,'light'],[800,'dark']]){
   const page=await b.newPage({offline:true,viewport:{width,height:520}})
   const {artifact}=sdk.createRevision(truss,{format:'interactive-svg',theme})
   await page.goto('data:image/svg+xml;base64,'+Buffer.from(artifact).toString('base64'))
   const mark=page.locator('[data-handle]')
   const box=await mark.boundingBox()
   const x=box.x+box.width/2,y=box.y+box.height/2
   await page.mouse.move(x,y)
   await page.mouse.down()
   const start=await page.evaluate(()=>{
    const nodes=[...document.querySelectorAll('[data-stage] [data-object]')]
    const writes=new Map()
    new MutationObserver(records=>{
     for(const {target,attributeName:key} of records){
      if(!['cx','cy','d'].includes(key))continue
      const id=nodes.indexOf(target)+':'+key
      writes.set(id,1+(writes.get(id)||0))
     }
    }).observe(document.querySelector('[data-stage]'),{subtree:true,attributes:true})
    window.read=()=>nodes.map((node,i)=>({
     id:node.dataset.object,
     d:node.getAttribute('d'),x:+node.getAttribute('cx'),y:+node.getAttribute('cy'),
     count:writes.get(i+':d')||0,attached:node.isConnected
    }))
    return window.read()
   })
   await page.mouse.move(x+width*.09,y)
   await page.mouse.up()
   const end=await page.evaluate(async()=>{
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
    return window.read()
   })
   const paths=(a,id)=>a.filter(o=>o.id===id&&o.d)
   const coordinates=d=>d.match(/-?[.\d]+/g).map(Number)
   const bars=a=>paths(a,'T')[0].d.split('M').slice(-3)
   const C=end.find(o=>o.id==='C')
   assert.ok(end.every(o=>o.attached))
   for(const name of ['T','F','G'])for(const o of paths(end,name))assert.equal(o.count,1,name)
   for(const i of [0,1]){
    assert.notEqual(bars(start)[i],bars(end)[i])
    const [a,b,u,v]=coordinates(bars(end)[i])
    assert.ok(Math.abs((C.x-a)*(v-b)-(C.y-b)*(u-a))/Math.hypot(u-a,v-b)<.03)
   }
   assert.equal(bars(start)[2],bars(end)[2])
   const [l,h,,f]=coordinates(paths(end,'F')[0].d)
   const [r,,,g]=coordinates(paths(end,'G')[0].d)
   const scale=(r-l)/6
   assert.ok(Math.abs((h-f+h-g)/scale/.24-8)<.004)
   assert.ok(Math.abs((h-g)/scale/.24-8*(C.x-l)/(r-l))<.004)
   assert.ok(C.x>start.find(o=>o.id==='C').x)
   await page.close()
  }
  console.log('Both incident members and both reactions updated once per apex edit, preserving force and moment balance')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
