'use strict'
const {chromium}=require('../sdk/node_modules/playwright')
const assert=require('node:assert/strict')
const sdk=require('../sdk')
const {read}=require('./language.cjs')
const entries=require('./sources.json')
const independent='model();a=parameter(.5,0,1);b=parameter(1,0,2);A=dot(a,0);B=dot(b,1);T=tag(B,x_i-1,0,.2);show(A,B,T);handle(A,a);handle(B,b)'
const ids=['M01-A','M01-B','M01-C','M02-A','M02-B','M02-C','M03-A','M03-B','M03-C','convolution','product']
async function run(){
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true,viewport:{width:375,height:520}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  for(const theme of ['light','dark']){
   const put=async source=>{
    const {svg}=sdk.generateDiagram(source,{theme,format:'interactive-svg'})
    await page.setContent('<style>body{margin:0}</style>'+svg)
    await page.locator('svg').first().focus()
   }
   for(const id of ids){
    const src=read(id,entries.find(r=>r.id===id).folder)
    const steps=['M02-A','M02-C'].includes(id)
    await put(steps?src.replace(/steps\(\d,/,'steps(0,'):src)
    for(let i=0;i<=(steps?5:0);i++){
     if(i){
      await page.keyboard.press('ArrowRight')
      await page.waitForTimeout(70)
     }
     const issues=await page.locator('svg').first().evaluate(root=>{
      const all=[...root.querySelectorAll('use[href^="#dd-mark-"]')].map(n=>n.getBoundingClientRect())
      const box=root.getBoundingClientRect()
      const issues=[]
      for(const [j,a] of all.entries()){
       if(!a.width||!a.height||a.left<box.left-1||a.right>box.right+1||a.top<box.top-1||a.bottom>box.bottom+1)issues.push(['clip',j])
       for(const [k,b] of all.slice(0,j).entries()){
        if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)issues.push(['overlap',k,j])
       }
      }
      return issues
     })
     assert.deepEqual(issues,[],theme+' '+id+' step '+i+' '+JSON.stringify(issues))
     if(id==='M02-C'){
      const x=key=>page.locator('circle[data-object="'+key+'"]').first().getAttribute('cx').then(Number)
      const delta=await x('P')-await x('L')
      assert.equal(Math.sign(delta),(-1)**i)
      assert(Math.abs(delta)>1,'The finite sum has landed on the limit')
     }
     if(id==='M01-B')assert.equal(await page.locator('[data-endpoint="open"]').count(),2)
    }
   }
   await put(independent)
   const position=async()=>page.locator('use[href="#dd-mark-T"]').getAttribute('x')
   const initial=await position()
   await page.keyboard.press('ArrowUp')
   await page.waitForTimeout(70)
   assert.notEqual(await position(),initial)
   await page.keyboard.press('Home')
   await page.waitForTimeout(70)
   assert.equal(await position(),initial)
  }
  assert.deepEqual(errors,[])
  console.log('Both themes at 375 px, eleven posters, all six series positions, indexed two-control motion and reset passed')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
