const assert=require('node:assert/strict')
const path=require('node:path')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const {prefix,dfa,nfa}=require('../sdk/test-description.cjs')
async function run(){
 const browser=await require('../sdk/node_modules/playwright').chromium.launch()
 try{
  const page=await browser.newPage({offline:true,viewport:{width:520,height:421}})
  const studio=await browser.newPage({offline:true})
  await studio.goto(require('node:url').pathToFileURL(path.resolve('sdk/output/studio/index.html')).href)
  for(const [src,states] of [[dfa,['E','O','O','E']],[nfa,['A','B','none']]]){
   const source=(src===dfa?prefix:'describe("Automaton","Only x ends in B.","Use arrows.");')+src
   const url=s=>'data:image/svg+xml;base64,'+Buffer.from(s).toString('base64')
   for(const format of ['static-svg','interactive-svg','animated-svg']){
    const opts={format,theme:'dark',compress:false}
    const current=sdk.createRevision(source,opts)
    const result=await studio.evaluate(([source,format])=>window.dd.compile(source,format,'dark'),[source,format])
    assert.ok(current.artifact===result.svg)
    if(format!=='interactive-svg')continue
    await page.goto(url(sdk.createRevision(src,opts).artifact))
    const original=await page.screenshot()
    await page.goto(url(current.artifact))
    assert.ok(original.equals(await page.screenshot()),'Visible artwork changed')
    const root=page.locator('svg')
    await root.focus()
    const status=page.locator('[data-dd-status]')
    await page.keyboard.press('+')
    for(const [i,state] of states.entries()){
     if(i)await page.keyboard.press('ArrowRight')
     const message=await status.textContent()
     assert.ok(message.includes('Step '+i+' of '+(states.length-1)+'. Active states: '+state+'.'),message)
     if(i===states.length-1)assert.ok(message.endsWith(src===dfa?'Accepted.':'Rejected.'))
    }
    await page.keyboard.press('Home')
    assert.match(await status.textContent(),/^Step 0 /)
   }
  }
  console.log('DFA and NFA descriptions followed navigation and reset with identical visible pixels')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
