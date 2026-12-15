const assert=require('node:assert/strict')
const {chromium}=require('../sdk/node_modules/playwright')
const {pathToFileURL}=require('node:url')
const dir=__dirname+'/../output/gallery/'
async function run(){
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1250,height:950}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(pathToFileURL(dir+'Inventory.html').href)
  const count=await page.locator('article').count()
  let labels=0
  for(let i=0;i<count;i+=6){
   await page.evaluate(i=>{
    for(const c of document.querySelectorAll('article')){
     observer.unobserve(c)
     c.visible=false
     unload(c)
    }
    const grid=document.createElement('div')
    grid.className='grid'
    document.querySelector('main').replaceChildren(grid)
    for(const row of rows.slice(i,i+6)){
     tile(row,grid)
     const c=grid.lastChild
     observer.unobserve(c)
     c.visible=true
     load(c)
    }
   },i)
   await Promise.all(Array.from({length:Math.min(count-i,6)},async(_,k)=>{
    const card=page.locator('article').nth(k)
    const frame=card.frameLocator('iframe')
    const name=await card.getAttribute('aria-label')
    const result=await frame.locator('svg').first().evaluate(svg=>{
     const text=[...svg.querySelectorAll('text')].filter(n=>n.textContent.trim()&&n.getClientRects().length)
     return {count:text.length,bad:text.filter(n=>getComputedStyle(n).fillOpacity!=='0'||!n.nextElementSibling?.querySelector('[data-mml-node] path')).map(n=>n.textContent.slice(0,40))}
    },undefined,{timeout:6000})
    labels+=result.count
    if(result.bad.length)errors.push([i+k,name,result.bad])
   }))
  }
  console.log(count,'tiles',labels,'rendered label slots',errors.length,'errors')
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
