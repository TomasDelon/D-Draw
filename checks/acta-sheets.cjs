'use strict'
// Internal visual contact sheets. The numbers and IDs are review metadata only.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib')
const {chromium}=require('../sdk/node_modules/playwright')
const {inventory}=require('../gallery/full.cjs')
const folder=path.join(__dirname,'../output'),out=path.join(folder,'acta/review')
fs.mkdirSync(out,{recursive:true})
const chunks=[0,1,2,3].flatMap(i=>JSON.parse(fs.readFileSync(path.join(folder,'chunks','part-'+i+'.json'))))
const {createHash}=require('node:crypto')
const review=fs.readFileSync(path.join(__dirname,'../docs/ACTA-REVIEW.md'),'utf8').split('\n').filter(l=>/^\| \d+ /.test(l))
const ids=new Map(chunks.map(r=>[r.id,r]))
const rows=inventory().map(({id,source,title,group},i)=>{
 const row=ids.get(id)
 if(!row||row.source!==source)throw Error('Recompile '+id)
 const digest=createHash('sha256').update(source).digest('hex').slice(0,12)
 if(!review[i]?.startsWith('| '+(i+1)+' | '+id+' | '+digest+' | '))throw Error('Review changed program '+id)
 return {index:i+1,id,title,group}
})
if(review.length!==rows.length)throw Error('Check removed entries in ACTA-REVIEW')
fs.writeFileSync(out+'/index.json',JSON.stringify(rows,null,1))
;(async()=>{
 const b=await chromium.launch()
 try{
  const page=await b.newPage({offline:true,viewport:{width:1150,height:950}})
  const selected=process.argv.slice(2).map(Number)
  const revised=process.argv.includes('--revised')
  if(revised)rows.splice(0,rows.length,...rows.filter((_,i)=>review[i].includes(' | Revised | ')))
  for(let i=0;i<rows.length;i+=25){
   if(!revised&&selected.length&&!selected.includes(i/25))continue
   const cards=rows.slice(i,i+25).map(({index,id})=>({index,id,svg:zlib.gunzipSync(Buffer.from(ids.get(id).svg,'base64')).toString()}))
   await page.evaluate(cards=>{
    document.body.style='margin:0;display:grid;grid-template-columns:repeat(5,230px);background:#101010;color:#bdc8d2;font:12px sans-serif'
    document.body.replaceChildren()
    for(const {svg,id,index} of cards){
     const root=new DOMParser().parseFromString(svg,'image/svg+xml').documentElement
     root.querySelectorAll('script,animate,animateMotion,animateTransform,set,foreignObject').forEach(e=>e.remove())
     const host=document.createElement('div')
     host.style='height:188px;border:1px solid #293138;overflow:hidden;text-align:center'
     const shadow=host.attachShadow({mode:'open'}),art=document.importNode(root,true)
     art.style.cssText+=';width:224px;height:169px;display:block'
     shadow.append(art,document.createTextNode(index+' '+id.replace(/^(scene|world|lab)-/,'')))
     document.body.append(host)
    }
   },cards)
   await page.screenshot({path:out+'/'+(revised?'updated-':'')+i/25+'.png'})
  }
 }finally{await b.close()}
})()
