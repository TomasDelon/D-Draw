const assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const engine=require('../sdk/node_modules/playwright')[process.env.STUDIO_BROWSER||'chromium']
async function run(){
 const browser=await engine.launch()
 try{
  const page=await browser.newPage({offline:true,viewport:{width:640,height:380}})
  for(const theme of ['light','dark'])for(const elevation of [90,-90])for(const opacity of [1,.62]){
   // At +90 degrees, x projects downward and the larger z wins.
   // From below, the projection flips and the smaller z wins.
   const source='box(-2,2,-2,2,-2,2,4);G=graph(x+.31+.1*y^2);H=graph(.1*y^2);swatch(cool,blue,1,'+opacity+',solid);swatch(warm,gold,1,'+opacity+',solid);show(G.cool,H.warm);orbitCamera(0,0,'+elevation+');paintOrder(split)'
   const {artifact}=sdk.createRevision(source,{format:'static-svg',theme})
   const colors=await page.evaluate(async svg=>{
    const canvas=document.createElement('canvas'),img=new Image()
    canvas.width=640;canvas.height=380
    const ctx=canvas.getContext('2d')
    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
    await img.decode()
    ctx.drawImage(img,0,0,640,380)
    return [162,218].map(y=>{
     const row=ctx.getImageData(270,y,90,1).data
     let delta=0
     for(let i=0;i<row.length;i+=4)delta+=row[i]-row[i+2]
     return delta/90
    })
   },artifact)
   assert.ok(colors[0]>colors[1]+15,JSON.stringify({theme,elevation,opacity,colors}))
  }
  console.log('Passed both camera sides, themes and opacity levels')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
