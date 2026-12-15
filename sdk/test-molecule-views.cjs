const assert=require('node:assert/strict')
const {parse,renderer}=require('./schematic.cjs')
const {createRevision}=require('./index.cjs')
const source='molecule();ring(N1,C1,C2,C3,C4,C5);charge(N1,1);bond(N1,C1,2);bond(C2,C3,2);bond(C4,C5,2);hydrogens(N1,1);hydrogens(C1,1);hydrogens(C2,1);hydrogens(C3,1);hydrogens(C4,1);hydrogens(C5,1);views()'
const spec=parse(source).spec
assert.equal(spec.totalCharge,1)
assert.equal(spec.bonds.length,6)
assert.throws(()=>parse(source.replace('hydrogens(N1,1);','')),/hydrogens/)
for(const format of ['static-svg','animated-svg','interactive-svg']){
 const svg=createRevision(source,{format}).artifact
 assert.equal((svg.match(/data-hydrogen=/g)||[]).length,6)
 assert.doesNotMatch(svg,/Explicit hydrogens|Skeletal|Connectivity/)
 assert.equal((svg.match(/data-view=/g)||[]).length,3)
 assert.equal((svg.match(/data-key="bond:C1:N1"/g)||[]).length,3)
}
;(async()=>{
 const {chromium}=require('playwright');const browser=await chromium.launch({headless:true})
 try{
  const page=await browser.newPage();const svg=createRevision(source,{format:'interactive-svg'}).artifact
  await page.goto('data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64'))
  await page.locator('[data-view="skeletal"] [data-key="bond:C1:N1"] line').last().click({force:true})
  assert.equal(await page.locator('[data-key="bond:C1:N1"][data-selected="true"]').count(),3)
 }finally{await browser.close()}
 console.log('molecule views tests passed')
})().catch(e=>{console.error(e);process.exitCode=1})
