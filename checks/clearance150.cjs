const assert=require('node:assert/strict')
const {chromium}=require('../sdk/node_modules/playwright')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const source='O=(0,0);A=drag(2,0,1.3,2.6,-.6,.6);C=circle(O,A);vector(O,A);symbol(C,r^2);symbol(O,x_1/2,left);symbol(A,y^2,right);view(-4,4,-4,4)'
;(async()=>{
 const browser=await chromium.launch()
 try{
  for(const [width,theme] of [[365,'light'],[720,'dark']]){
   const page=await browser.newPage({offline:true,viewport:{width,height:440}})
   const art=sdk.createRevision(source,{format:'interactive-svg',theme}).artifact
   await page.goto('data:image/svg+xml;base64,'+Buffer.from(art).toString('base64'))
   const result=await page.evaluate(async()=>{
    const svg=document.documentElement,errors=[],kinds=new Set()
    let checks=0
    for(let i=0;i<5;i++)for(let j=0;j<5;j++){
     svg.mathDiagram.setParameters({AX:1.3+i*1.3/4,AY:-.6+j*1.2/4})
     await new Promise(requestAnimationFrame)
     const marks=[...svg.querySelectorAll('line,polygon,polyline,circle')].filter(n=>!n.closest('defs')&&!n.hasAttribute('data-target')&&!n.classList.contains('halo')&&n.getBoundingClientRect().width>0)
     for(const label of svg.querySelectorAll('text')){
      const b=label.getBoundingClientRect()
      if(!b.width)continue
      for(const m of marks){
       const r=m.getBoundingClientRect()
       kinds.add(m.localName)
       if(r.right<b.left||r.left>b.right||r.bottom<b.top||r.top>b.bottom)continue
       const inv=m.getScreenCTM().inverse()
       for(let x=b.left;x<=b.right;x+=.5)for(let y=b.top;y<=b.bottom;y+=.5){
        const p=new DOMPoint(x,y).matrixTransform(inv)
        if(m.isPointInStroke(p)||m.localName==='circle'&&r.width<12&&m.isPointInFill(p))errors.push([i,j,label.textContent,m.outerHTML.slice(0,170)])
       }
      }
      checks++
     }
    }
    return {checks,kinds:[...kinds],errors:errors.slice(0,5)}
   })
   console.log(width,result)
   assert.ok(result.checks>=150&&result.kinds.includes('polyline')&&result.kinds.includes('circle')&&result.kinds.includes('line'))
   assert.deepEqual(result.errors,[])
   await page.close()
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
