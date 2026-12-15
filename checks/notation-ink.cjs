const assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const {chromium}=require('../sdk/node_modules/playwright')
const {source}=require('../sdk/test-notation.cjs')
async function run(){
 const browser=await chromium.launch()
 try{
  for(const width of [365,720,1080])for(const theme of ['light','dark']){
   const page=await browser.newPage({offline:true,viewport:{width,height:800}})
   async function load(svg){
    await page.setContent('<style>body{margin:0}svg{width:100%;height:auto}</style>'+svg)
    return page.evaluate(sdk.auditGlyphs)
   }
   const ink=theme==='light'?'black':'white'
   const wide='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 80"><g fill="'+ink+'"><text id="a" x="30" y="40" font-size="24">WWW</text><text id="b" x="80" y="40" font-size="24">W</text></g></svg>'
   assert.ok(!sdk.auditModel(wide).some(x=>x.code==='text-collision'))
   const clash=await load(wide)
   assert.deepEqual(clash.collisions.map(c=>c.ids),[['a','b']])
   const clear=await load(wide.replace('x="80"','x="110"'))
   assert.equal(clear.collisions.length,0)
   const result=await load(sdk.createRevision(source,{theme,format:'static-svg'}).artifact)
   assert.equal(result.truncated,false)
   const boxes=result.boxes.filter(b=>b.note==='0')
   const find=t=>boxes.find(b=>b.text===t)
   const middle=b=>(b.top+b.bottom)/2
   assert.ok(middle(find('2'))<middle(find('x')))
   assert.ok(middle(boxes.filter(b=>b.text==='2')[1])>middle(find('H')))
   assert.ok(middle(find('2+'))<middle(find('Ca')))
   assert.ok(find('a').bottom<find('=').top && find('b').top>find('=').bottom)
   assert.equal(result.collisions.length,0,JSON.stringify(result.collisions))
   assert.ok(boxes.every(b=>b.left>=0&&b.right<=width))
   const standalone=sdk.createRevision(source,{theme,format:'static-svg'}).artifact
   await page.goto('data:image/svg+xml;base64,'+Buffer.from(standalone).toString('base64'))
   const direct=await page.evaluate(sdk.auditGlyphs)
   assert.deepEqual(direct.boxes.map(b=>b.text),result.boxes.map(b=>b.text))
   assert.equal(direct.collisions.length,0)
   await page.close()
  }
  console.log('Six notation layouts passed. Ink overlaps caught independently of width estimates.')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
