const {chromium}=require('../sdk/node_modules/playwright')
const assert=require('node:assert/strict')
const next=process.argv.includes('--constructions')
const url=require('node:url').pathToFileURL(__dirname+'/../output/gallery/'+(next?'Constructions':'Mechanics')+'.html').href
;(async()=>{
 const b=await chromium.launch()
 try{
 for(const width of [990,375]){
 const p=await b.newPage({offline:true,viewport:{width,height:900}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(url)
 for(let i=0;i<4;i++){
 const tile=p.locator('article').nth(i)
 await tile.evaluate(el=>el.scrollIntoView({block:'center'}))
 const f=tile.frameLocator('iframe'),handle=f.locator('[data-handle]')
 await handle.waitFor({timeout:4000})
 const center=async()=>{const r=await handle.boundingBox();return [r.x+r.width/2,r.y+r.height/2]}
 const [x,y]=await center()
 await p.mouse.move(x+(!next&&i===0?12:0),y)
 await p.mouse.down()
 await p.mouse.move(x+(next?[-48,60,-65,-90]:[-126,-132,-40,70])[i],y+(next?[-40,0,0,0]:[0,15,-55,-28])[i],{steps:12})
 await p.mouse.up()
 await p.waitForTimeout(80)
 const [u,v]=await center()
 assert(Math.hypot(u-x,v-y)>12,i+' displacement')
 assert.equal(await f.locator('text').count(),0)
 assert(await f.locator('use[href^="#dd-mark-"]').count()>=2)
 await tile.hover()
 await tile.getByLabel('Show source').click({timeout:2000})
 assert.match(await tile.locator('pre').textContent(),/^u=drag/)
 await tile.getByLabel('Hide source').click()
 }
 assert.deepEqual(errors,[])
 await p.close()
 console.log(width,'passed')
 }
 }finally{await b.close()}
})()
