'use strict'
// Inspect inert posters only. Never run arbitrary archived artwork.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib')
const {chromium}=require('../sdk/node_modules/playwright')
const dir=path.join(__dirname,'../output'),out=path.join(dir,'acta')
fs.mkdirSync(out,{recursive:true})
const records=[0,1,2,3].flatMap(i=>JSON.parse(fs.readFileSync(path.join(dir,'chunks','part-'+i+'.json'))))
const ids=new Map(require('../gallery/full.cjs').inventory().map(e=>[e.id,e.source]))
if(ids.size!==records.length||records.some(r=>r.source!==ids.get(r.id)))throw Error('Recompile all gallery chunks')
;(async()=>{
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true,javaScriptEnabled:true})
  const report=[]
  for(const {id,svg,source} of records){
   const poster=zlib.gunzipSync(Buffer.from(svg,'base64')).toString()
   const views=await page.evaluate(raw=>{
    const xml=new DOMParser().parseFromString(raw,'image/svg+xml')
    if(xml.querySelector('parsererror'))return [{invalid:true}]
    const root=xml.documentElement
    root.querySelectorAll('script,animate,animateTransform,set,foreignObject').forEach(e=>e.remove())
    document.body.replaceChildren(document.importNode(root,true))
    const el=document.body.firstChild
    const visible=n=>{
     for(let g=n;g!==el;g=g.parentNode){
      if(g.localName==='defs'||Number(getComputedStyle(g).opacity)<.08||getComputedStyle(g).display==='none')return false
     }
     return true
    }
    const labels=[...el.querySelectorAll('[data-mml-node="math"],text')].filter(visible)
    return [365,720].map(width=>{
     el.style.width=width+'px';el.style.height=width+'px'
     const art=el.getBoundingClientRect()
     const measured=labels.filter(l=>{const b=l.getBoundingClientRect();return b.height>0&&b.width>0})
     const boxes=measured.map(l=>l.getBoundingClientRect())
     let overlaps=0,clipped=0,cursorOverprints=0
     for(const [i,a] of boxes.entries()){
      if(a.left<art.left-1||a.top<art.top-1||a.right>art.right+1||a.bottom>art.bottom+1)clipped++
      for(let j=0;j<i;j++){
       const b=boxes[j],area=Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top))
       if(area<=.22*Math.min(a.width*a.height,b.width*b.height))continue
       // trace() draws the active input glyph again in the foreground ink.
       const x=measured[i],y=measured[j]
       if(!!x.closest('[data-prefix]')!==!!y.closest('[data-prefix]')&&
          x.isEqualNode(y)&&['left','top','width','height'].every(k=>Math.abs(a[k]-b[k])<.01))cursorOverprints++
       else overlaps++
      }
     }
     return {width,labels:boxes.length,clipped,overlaps,cursorOverprints}
    })
   },poster)
   report.push({id,sourceBytes:Buffer.byteLength(source),svgBytes:Buffer.byteLength(poster),views})
  }
  fs.writeFileSync(path.join(out,'posters.json'),JSON.stringify(report,null,1))
  const issues=report.filter(r=>r.views.some(v=>v.invalid||v.overlaps||v.clipped))
  console.log(report.length,'posters',issues.length,'flagged',issues.filter(r=>r.id.startsWith('world-')).map(r=>r.id))
  if(issues.some(r=>r.views.some(v=>v.invalid)))throw Error('Invalid XML')
  if(issues.length&&process.argv.includes('--strict'))throw Error('Review label bounds in '+issues.map(r=>r.id).join(', '))
 }finally{await browser.close()}
})()
