// Run in an isolated X11 session with Orca already logging speech output.
// xdotool sends real X11 input to the foreground window, so refuse desktop use.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const {execFileSync}=require('node:child_process')
const {firefox}=require('../sdk/node_modules/playwright')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
async function run(){
 assert.equal(process.env.DDRAW_ISOLATED_X11,'1')
 const log=process.env.ORCA_LOG
 assert.ok(log&&fs.existsSync(log))
 const temp=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'dd-orca-'))
 const browser=await firefox.launch({headless:false,firefoxUserPrefs:{'accessibility.force_disabled':-1}})
 try{
  for(const embedded of [false,true]){
   const page=await browser.newPage({offline:true})
   const {artifact}=sdk.createRevision(require('../sdk/test-derivation.cjs'),{format:'interactive-svg',theme:embedded?'light':'dark'})
   const file=path.join(temp,embedded?'inline.html':'standalone.svg')
   fs.writeFileSync(file,embedded?'<!doctype html><html lang="en"><title>Equation</title><body>'+artifact+'</body></html>':artifact)
   await page.goto(pathToFileURL(file).href)
   await page.bringToFront()
   await page.waitForTimeout(7200)
   const start=fs.statSync(log).size
   await page.locator('[aria-label="Highlight A"]').first().focus()
   await page.waitForTimeout(900)
   for(const [key,name] of [['Return','Highlight A'],['Tab','Highlight B'],['Return','Highlight B'],['Tab','Next equation, step 1 of 2'],['Return','Next equation, step 2 of 2']]){
    execFileSync('xdotool',['key',key])
    await page.waitForTimeout(600)
    assert.equal(await page.evaluate(()=>document.activeElement?.getAttribute('aria-label')),name)
   }
   const speech=fs.readFileSync(log).subarray(start).toString().split('\n').filter(line=>line.includes('SPEECH OUTPUT:')).map(line=>line.split("SPEECH OUTPUT: '")[1]?.split("'")[0])
   console.log(path.basename(file),speech)
   let index=-1
   for(const text of ['Highlight A','pressed','Highlight B','pressed','Next equation, step 1 of 2','Next equation, step 2 of 2']){
    index=speech.findIndex((line,i)=>i>index&&line?.startsWith(text))
    assert.ok(index>=0,'Missing Orca announcement '+text)
   }
   await page.close()
  }
 }finally{await browser.close();fs.rmSync(temp,{recursive:true,force:true})}
}
run().catch(e=>{console.error(e);process.exitCode=1})
