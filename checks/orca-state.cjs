const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const {firefox}=require('../sdk/node_modules/playwright')
const {prefix,dfa}=require('../sdk/test-description.cjs')
async function run(){
 const log=process.env.ORCA_LOG
 assert.ok(log&&fs.existsSync(log))
 const temp=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'dd-state-'))
 const browser=await firefox.launch({headless:false,firefoxUserPrefs:{'accessibility.force_disabled':-1}})
 try{
  const page=await browser.newPage({offline:true})
  const file=path.join(temp,'state.svg')
  fs.writeFileSync(file,sdk.createRevision(prefix+dfa,{format:'interactive-svg'}).artifact)
  await page.goto(pathToFileURL(file).href)
  await page.waitForTimeout(7200)
  await page.locator('svg').focus()
  await page.waitForTimeout(1000)
  for(const [key,expected] of [['ArrowRight','Active states: O'],['ArrowRight','Next symbol: 1'],['ArrowRight','Accepted'],['Home','Active states: E']]){
   const offset=fs.statSync(log).size
   await page.keyboard.press(key)
   let lines=[]
   for(let i=0;i<32;i++){
    await page.waitForTimeout(250)
    lines=fs.readFileSync(log).subarray(offset).toString().split('\n').filter(l=>l.includes('SPEECH OUTPUT:'))
    if(lines.some(l=>l.includes(expected)))break
   }
   console.log(key,lines)
   assert.ok(lines.some(l=>l.includes(expected)),expected)
  }
 }finally{await browser.close();fs.rmSync(temp,{recursive:true,force:true})}
}
run().catch(e=>{console.error(e);process.exitCode=1})
