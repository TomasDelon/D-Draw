'use strict'
// Compare the former host-side math layer with the actual compiled document.
const {chromium}=require('../sdk/node_modules/playwright')
const fs=require('node:fs'),assert=require('node:assert/strict')
const z=require('node:zlib'),{mount}=require('../gallery/math-labels.cjs')
const data=f=>JSON.parse(fs.readFileSync(f,'utf8').split('const {rows,palette,library}=')[1].split('\n')[0])
const old=data(process.argv[2]),now=data(__dirname+'/../output/gallery/D-Draw.html')
const svg=r=>z.gunzipSync(Buffer.from(r.svg,'base64')).toString()
;(async()=>{
 const b=await chromium.launch()
 try{
  const p=await b.newPage({offline:true,reducedMotion:'reduce',viewport:{width:720,height:460}})
  const errors=[],changes=[]
  p.on('pageerror',e=>errors.push(e.message))
  const migrated=now.rows.filter(r=>r.source.startsWith('liveMath()'))
  assert(migrated.length>0)
  async function render(doc){
   await p.setContent('<style>body{margin:0;background:#101010}iframe{display:block;width:100%;height:100%;border:0}</style><iframe sandbox="allow-scripts"></iframe>')
   await p.evaluate(doc=>new Promise(resolve=>{
    const f=document.querySelector('iframe')
    f.onload=()=>resolve()
    f.src=URL.createObjectURL(new Blob([doc],{type:'image/svg+xml'}))
   }),doc.replace(/<svg\b[^>]*>/,s=>s+'<style>svg:root{width:100%!important;height:100%!important;background:#101010!important}</style>'))
   const f=p.frames()[1]
   assert(await f.locator('[data-mathjax-label]').count()>0)
   return p.screenshot()
  }
  for(const row of migrated){
   const prev=old.rows.find(r=>r.id===row.id)
   assert.equal(prev.source,row.source.slice('liveMath()\n'.length))
   const doc=svg(prev)
   const dict=Object.fromEntries(Object.entries(old.library).filter(([k])=>k.length===1||doc.includes(k)))
   const script='('+mount+')(document.documentElement,'+JSON.stringify(dict)+')'
   const legacy=doc.replace(/<\/svg>\s*$/,()=>'<style>text{fill-opacity:0!important;stroke-opacity:0!important}</style><script><![CDATA['+script+']]></script></svg>')
   const a=await render(legacy),c=await render(svg(row))
   if(!a.equals(c))changes.push(row.id)
  }
  console.log(migrated.length,'migrated posters, pixel differences',changes)
  assert.deepEqual(errors,[])
  assert.deepEqual(changes,[])
 }finally{await b.close()}
})()
