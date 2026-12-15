const assert=require('node:assert/strict'),fs=require('node:fs')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const {chromium}=require('../sdk/node_modules/playwright')
const studies=require('../sdk/examples/verification/visual-roles.json')
const base='box(-2.5,2.5,-2.5,2.5,-2.5,2.5,16);S=sphere(2);P=plane(z=.6);C=intersect(S,P);'
const camera=';orbitCamera(-43,360,24)'
const pair=[base+'show(S.shaded)'+camera,base+'show(S.glass,P.faint,C.highlight)'+camera]
const all=[...Object.values(studies),...pair]
async function run(){
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true})
  const html=[]
  for(const theme of ['dark','light']){
   const svg=all.map(source=>{
    const r=sdk.createRevision(source,{theme,format:'static-svg'})
    assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact)).manifest.source.input,source)
    return r.artifact
   })
   const style='<style>body{display:grid;grid-template-columns:repeat(3,1fr);margin:0;background:'+(theme==='dark'?'#101010':'#fcfcfc')+'}img{width:100%;height:auto}@media(max-width:700px){body{grid-template-columns:1fr}}</style>'
   const document=style+svg.map((item,i)=>'<img alt="'+[...Object.keys(studies),'Exterior','Section'][i]+'" src="data:image/svg+xml;base64,'+Buffer.from(item).toString('base64')+'">').join('')
   if(theme==='dark')fs.writeFileSync('output/dd/Roles.html','<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Construction and emphasis</title>'+document)
   for(const width of [365,720]){
    await page.setViewportSize({width:width*3,height:Math.ceil(width*380/640)*3})
    await page.setContent(document)
    await page.evaluate(()=>Promise.all(Array.from(window.document.images,i=>i.decode())))
    if(width===365)await page.screenshot({path:'output/dd/roles-'+theme+'.png'})
    const aspect=await page.evaluate(item=>{const doc=new DOMParser().parseFromString(item,'image/svg+xml');const coords=doc.querySelector('[data-object=F]').getAttribute('d').match(/-?[0-9.]+/g).map(Number);const span=i=>{const p=coords.filter((_,k)=>k%2===i);return Math.max(...p)-Math.min(...p)};return span(0)/span(1)},svg[4])
    assert.ok(Math.abs(aspect-1)<.001)
    const rows=await page.evaluate(items=>items.map((s,i)=>{
     const doc=new DOMParser().parseFromString(s,'image/svg+xml')
     const paths=Array.from(doc.querySelectorAll('path[stroke]'))
     const roles=paths.map(p=>[p.getAttribute('stroke'),+p.getAttribute('stroke-width'),p.hasAttribute('stroke-dasharray')])
     const image=document.images[i],c=document.createElement('canvas'),ctx=c.getContext('2d')
     c.width=image.width;c.height=image.height;ctx.drawImage(image,0,0,c.width,c.height)
     const data=ctx.getImageData(0,0,c.width,c.height).data
     let focus=0,blue=0
     for(let j=0;j<data.length;j+=4){
      if(data[j]-data[j+2]>35)focus++
      if(data[j+2]-data[j]>35)blue++
     }
     return {roles,focus,blue,notes:doc.querySelectorAll('text,foreignObject').length}
    }),svg)
    for(const row of rows.slice(0,7)){
     const [ink,construction,context,focus]=[row.roles[0],row.roles[1],row.roles[2],row.roles.at(-1)]
     assert.equal(ink[0],context[0]);assert.equal(context[2],true)
     assert.equal(new Set([ink[0],construction[0],focus[0]]).size,3)
     assert.ok(context[1]<construction[1]&&construction[1]<ink[1]&&ink[1]<focus[1])
     assert.ok(row.focus>25&&row.blue>25)
     assert.equal(row.notes,0)
    }
    assert.ok(new Set(rows[7].roles.map(r=>r[0])).size>=6)
    assert.ok(rows[8].focus>50&&rows[8].blue>50)
    assert.match(svg[8],/<circle data-object="S"[^>]+fill-opacity="0.18"/)
    for(const side of ['front','rear'])assert.ok(svg[8].includes('data-object="C" data-depth="'+side+'"'))
    console.log(theme,width,'seven role hierarchies and one matched exterior and section passed')
   }
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
