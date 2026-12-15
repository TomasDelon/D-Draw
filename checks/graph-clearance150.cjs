const assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const {chromium}=require('../sdk/node_modules/playwright')
const cases=[]
require('./parity-graphs150.cjs')({assert,entry(id,status,reason,variants){
 for(const [input] of variants)cases.push({id,input})
}})
;(async()=>{
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true})
  const errors=[]
  for(const {id,input} of cases)for(const [width,theme] of [[365,'light'],[720,'dark']]){
   const {svg}=sdk.generateDiagram(input,{theme,format:'static-svg'})
   await page.setContent('<style>svg{width:'+width+'px;height:auto}</style>'+svg)
   const failures=await page.evaluate(async()=>{
    await document.fonts.ready
    const box=document.querySelector('svg').getBoundingClientRect()
    const labels=Array.from(document.querySelectorAll('text'),node=>({r:node.getBoundingClientRect(),s:node.textContent}))
    const failures=[]
    for(const [i,{r:a,s}] of labels.entries()){
     if(a.left<box.left-1||a.right>box.right+1||a.top<box.top-1||a.bottom>box.bottom+1)failures.push('clipped '+s)
     for(const {r:b,s:t} of labels.slice(i+1)){
      if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)failures.push([s,t])
     }
    }
    return failures
   })
   if(failures.length)errors.push({id,width,failures})
  }
  assert.deepEqual(errors,[])
  console.log(cases.length*2,'graph label checks passed')
 }finally{await browser.close()}
})()
