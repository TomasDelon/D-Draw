const assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const {chromium}=require('../sdk/node_modules/playwright')
const scene='style(base,fill=blue,opacity=.25,width=2);style(accent,base,fill=gold,width=3);paint(primary,base);paint(secondary,accent,width=4);A=(0,0);B=(3,0);C=drag(1,3);T=triangle(A,B,C);circle(A,1);style(T,secondary);move(C,2,2)'
;(async()=>{
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true})
  for(const theme of ['dark','light'])for(const format of ['static-svg','interactive-svg','animated-svg']){
   for(const selected of [true,false]){
    const src=selected?scene:scene.replace('style(T,secondary);','')
    const r=sdk.createRevision(src,{format,theme})
    assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact)).manifest.source.input,src)
    await page.goto('data:image/svg+xml;base64,'+Buffer.from(r.artifact).toString('base64'))
    const [triangle,circle]=await page.evaluate(()=>{
     const style=n=>{const c=getComputedStyle(n);return [c.fill,c.fillOpacity,c.strokeWidth]}
     return [style(document.querySelector('polygon')),style(document.querySelector('circle[r]:not([data-target])'))]
    })
    assert.deepEqual(triangle.slice(1),['0.25',selected?'4px':'2px'])
    assert.deepEqual(circle.slice(1),['0.25','2px'])
    assert.equal(triangle[0]===circle[0],!selected)
   }
   console.log(theme,format,'inherited fill opacity, role width and named object override passed')
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

// Compare approved output bytes, including text attributes and palette, to
// the pre-extension package. Archived routes are used only as references.
const previous=require('../output/100/build/package')
for(const src of ['A=(0,0);B=drag(2,1);segment(A,B);names()','sphere(1)','fn(sin(x))','cut(sphere(2),.4).linked',
 ...['taylor','tangent','frenet','sphere-section'].map(id=>'gallery('+id+')')]){
 for(const theme of ['dark','light']){
  const render=s=>s.generateDiagram(src,{theme,format:'static-svg'}).svg
  assert.ok(render(previous)===render(sdk),theme+' '+src)
 }
}
