'use strict'
// Preserve the actual publication host and SVG scripts. Each group of
// the contact sheet is a separate four-card view at half resolution.
const fs=require('node:fs')
const {chromium}=require('../sdk/node_modules/playwright')
const url=require('node:url').pathToFileURL(__dirname+'/../output/gallery/Review.html').href
const entries=require('./sources.json')
const out=__dirname+'/../output/reading-groups'
async function run(){
 fs.mkdirSync(out,{recursive:true})
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true,viewport:{width:980,height:660},deviceScaleFactor:.5})
  const sheet=await browser.newPage({offline:true,viewport:{width:980,height:1320}})
  await page.goto(url)
  const images=[]
  for(let i=0;i<entries.length;i+=4){
   if(i)await page.keyboard.press('ArrowRight')
   await page.waitForFunction(id=>document.querySelector('article')?.row.id===id,entries[i].id)
   for(const c of await page.locator('article').all())await c.frameLocator('iframe').locator('svg').first().waitFor()
   await page.mouse.move(0,0)
   await page.waitForTimeout(80)
   const png=await page.screenshot()
   images.push(png.toString('base64'))
   if(images.length===8||i+4>=entries.length){
    await sheet.setContent('<style>body{display:grid;grid-template-columns:repeat(2,490px);background:#101010;margin:0}</style>'+images.splice(0).map(img=>'<img src="data:image/png;base64,'+img+'">').join(''))
    await sheet.screenshot({path:out+'/'+Math.floor(i/32)+'.png'})
   }
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
