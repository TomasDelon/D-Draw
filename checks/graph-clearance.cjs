const sdk=require(process.env.DDRAW_SDK||'../sdk')
const {chromium}=require('../sdk/node_modules/playwright')
const assert=require('node:assert/strict')
const source='graph();layout(compact);layer(A);layer(B);initial(A);final(B);x:A->A("0");y:A->A("1");f:A->B("a",primary);g:B->A("b",secondary);pin(f,.4,left,4)'
;(async()=>{
 const b=await chromium.launch()
 try{
  for(const theme of ['light','dark'])for(const width of [365,800]){
   const page=await b.newPage({offline:true,viewport:{width,height:520}})
   for(const input of [source,source.replace('.4,left','.6,left')]){
    const r=sdk.createRevision(input,{format:'interactive-svg',theme})
    assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact)).manifest.source.input,input)
    await page.setContent('<style>body{margin:0}svg{width:100%}</style>'+r.artifact)
    const result=await page.evaluate(()=>{
     const labels=[...document.querySelectorAll('text[id^="graph-label"]')]
     return labels.map(label=>{
      const id=label.id.slice('graph-label-'.length),box=label.getBoundingClientRect()
      const distances=[...document.querySelectorAll('g[id^="graph-edge"] path:first-child')].map(path=>{
       const length=path.getTotalLength(),matrix=path.getScreenCTM()
       let gap=Infinity
       for(let i=0;i<=200;i++){
        const {x,y}=path.getPointAtLength(i/200*length).matrixTransform(matrix)
        gap=Math.min(gap,Math.hypot(Math.max(box.left-x,0,x-box.right),Math.max(box.top-y,0,y-box.bottom)))
       }
       return [path.parentNode.id.slice('graph-edge-'.length),gap]
      }).sort((a,b)=>a[1]-b[1])
      return {id,distances}
     })
    })
    assert.equal(result.length,4)
    for(const {id,distances} of result){
     assert.equal(distances[0][0],id,JSON.stringify(result))
     assert.ok(distances[0][1]>.5&&distances[0][1]<width*.035,JSON.stringify(result))
    }
   }
   await page.close()
  }
  console.log('32 label boxes checked against every route, in both themes and widths')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
