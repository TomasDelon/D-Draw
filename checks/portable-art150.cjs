// Exercise every direct source through the extracted SDK without using the
// historical inventory. Reject invalid XML and empty or non-finite artwork.
const assert=require('node:assert/strict')
const path=require('node:path')
const {chromium}=require('../sdk/node_modules/playwright')
const pack=path.resolve(process.env.DDRAW_SDK||'output/150/release/build/package')
const sdk=require(pack),sources=require(pack+'/examples/verification/scientific150.json')
;(async()=>{
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true})
  const errors=[]
  let count=0
  for(const [id,variants] of Object.entries(sources)){
   assert.ok(variants.length>=2,id)
   for(const input of variants)for(const theme of ['light','dark']){
    const {svg}=sdk.generateDiagram(input,{theme,format:'static-svg'})
    const issue=await page.evaluate(svg=>{
     const root=new DOMParser().parseFromString(svg,'image/svg+xml').documentElement
     if(root.localName!=='svg'||root.querySelector('parsererror'))return 'invalid XML'
     if(root.querySelector('script'))return 'script in static SVG'
     if(!root.querySelector('path,line,polyline,polygon,ellipse,circle'))return 'empty artwork'
     for(const el of root.querySelectorAll('*'))for(const attr of el.attributes)
      if(/NaN|Infinity|undefined/.test(attr.value))return el.tagName+' '+attr.name
     document.body.replaceChildren(document.importNode(root,true))
     const box=document.querySelector('svg').getBoundingClientRect()
     if(!box.width||!box.height)return 'empty viewport'
    },svg)
    if(issue)errors.push([id,theme,issue])
    count++
   }
  }
  assert.deepEqual(errors,[])
  console.log(count,'static renders parsed and mounted offline')
 }finally{await browser.close()}
})()
