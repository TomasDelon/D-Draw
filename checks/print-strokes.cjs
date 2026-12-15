const assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const {chromium}=require('../sdk/node_modules/playwright')
const studies=require('../sdk/examples/verification/visual-roles.json')
async function run(){
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true})
  for(const mode of ['screen','print'])for(const width of [365,640,960]){
   const profile=sdk.publicationProfile(mode,width)
   const svgs=Object.values(studies).map(s=>sdk.createRevision(s,{format:'static-svg',profile}).artifact)
   await page.emulateMedia({media:mode})
   await page.setContent('<style>body{margin:0}svg{display:block;width:'+width+'px}</style>'+svgs.join(''))
   const measured=await page.evaluate(()=>Array.from(document.querySelectorAll('svg'),s=>{
    const dashed=s.querySelector('[stroke-dasharray]')
    const m=dashed.getScreenCTM()
    return Math.hypot(m.a,m.b)*parseFloat(getComputedStyle(dashed).strokeWidth)
   }))
   assert.equal(measured.length,7)
   assert.ok(measured.every(w=>w>=1&&w<=1.35),mode+' '+width+' '+measured)
   console.log(mode,width,measured.length,'guides',measured[0].toFixed(3),'CSS px')
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
