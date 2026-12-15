'use strict'
const fs=require('node:fs')
const assert=require('node:assert/strict')
const sdk=require('../sdk')
const {chromium}=require('../sdk/node_modules/playwright')
const guide=fs.readFileSync(__dirname+'/../sdk/skills/math-diagrams/references/composition.md','utf8')
const examples=guide.split('## Derived values and finite states')[1].split('### Check the first reading')[0].split('```').filter(x=>x.trim().startsWith('model()')).map(s=>s.trim())
assert.equal(examples.length,3)
async function run(){
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true,viewport:{width:420,height:420}})
  const dir=__dirname+'/../output/pilot-check/guide'
  fs.mkdirSync(dir,{recursive:true})
  for(const [index,src] of examples.entries()){
   for(let i=0;i<=4;i++){
    const {values:v,objects:o}=sdk.sampleDrawing(src,i/8).observations
    if(!index){
     assert.equal(v.s,v.data.slice(0,i).reduce((a,b)=>a+b,0))
     assert.equal(o.Mid.points[0][0]*2,i)
    }else if(index===1){
     const [x,y]=o.P.points[0]
     assert(Math.abs(x*x-y)<1e-8)
     assert.equal(o.B.points[0][0],o.P.points[0][0])
     assert.equal(o.A.points[0][1],o.P.points[0][1])
    }else{
     assert.equal(o.P.points[0][0],i)
     assert.equal(o.Q.points[0][0],3)
     assert.deepEqual(o.P.points[0],o.Row.points[i])
     assert.deepEqual(o.Q.points[0],o.Other.points[3])
    }
   }
   const {svg}=sdk.generateDiagram(src,{theme:'dark',format:'interactive-svg'})
   await page.setContent('<style>body{margin:0;background:#101010}</style>'+svg)
   await page.locator('svg').first().screenshot({path:dir+'/'+index+'.png'})
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
