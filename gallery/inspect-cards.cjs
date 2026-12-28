'use strict'
// Offline review sheets. Only the contact sheet numbers the illustrations.
const fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const {chromium}=require('../sdk/node_modules/playwright')
const output=path.resolve(process.argv[3]||'output/atelier/cards')
const url=pathToFileURL(path.resolve(process.argv[2]||'output/gallery/D-Draw-Gallery.html')).href
async function review(){
 fs.mkdirSync(output,{recursive:true})
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true,reducedMotion:'reduce',viewport:{width:1600,height:1320},deviceScaleFactor:.625})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(url)
  const index=await page.evaluate(()=>{
   document.querySelectorAll('article').forEach(tile=>{observer.unobserve(tile);unload(tile)})
   const select=document.getElementById('interval');select.hidden=true;document.body.replaceChildren(select)
   document.body.style='display:grid;grid-template-columns:repeat(5,320px);padding:0;margin:0'
   return rows.map(({id,title,group})=>({id,title,group}))
  })
  fs.writeFileSync(output+'/index.json',JSON.stringify(index,null,1))
  for(let i=Number(process.argv[4]||0);i<index.length;i+=20){
   await page.evaluate(async i=>{
    document.querySelectorAll('article').forEach(tile=>{observer.unobserve(tile);unload(tile)})
    const select=document.getElementById('interval');select.hidden=true;document.body.replaceChildren(select)
    const draw=rows.slice(i,i+20).map(async (row,j)=>{
     const cell=el('div',document.body)
     cell.style='width:320px;height:330px'
     const caption=el('div',cell,(i+j)+'  '+row.id)
     caption.style='color:#909090;font:14px/19px monospace;height:19px;overflow:hidden'
     tile(row,cell)
     const card=cell.querySelector('article')
     observer.unobserve(card)
     card.style='width:310px;height:310px'
     card.visible=true
     await load(card)
    })
    await Promise.all(draw)
   },i)
   await page.waitForFunction(()=>[...document.querySelectorAll('figure')].every(f=>!!f.querySelector('iframe')||!!f.textContent))
   await Promise.all((await page.locator('iframe').all()).map(async frame=>{
    const loc=frame.contentFrame().locator('svg').first()
    await loc.waitFor({state:'attached',timeout:8500}).catch(async()=>errors.push(await frame.getAttribute('title')+' is not SVG'))
   }))
   await page.waitForTimeout(120)
   await page.screenshot({path:output+'/'+i+'.png'})
   console.log(i,'to',Math.min(index.length,i+20)-1)
  }
  if(errors.length)throw Error(errors.slice(0,6).join('\n'))
 }finally{await browser.close()}
}
review().catch(error=>{console.error(error);process.exitCode=1})
