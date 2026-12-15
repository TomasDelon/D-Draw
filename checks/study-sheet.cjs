const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
module.exports=async function sheet(browser,name,examples,titles,mode){
  const out=path.resolve('output/dd',name.toLowerCase())
  fs.mkdirSync(out,{recursive:true})
  const studio=await browser.newPage({offline:true})
  const url=file=>require('node:url').pathToFileURL(path.resolve(file)).href
  await studio.goto(url('sdk/output/studio/index.html'))
  const frames=[]
  for(const [id,title] of Object.entries(titles)){
   const s=/^(molecule|circuit)\(\)/.test(examples[id])?examples[id]:'model();'+examples[id]
   const format=mode(id,s)
   const r=sdk.createRevision(s,{format,theme:'dark'})
   const svg=sdk.shareRevision(r.manifest,r.artifact)
   const result=await studio.evaluate(([source,mode])=>window.dd.compile(source,mode,'dark'),[s,format])
   const expected=sdk.createRevision(s,result.options).artifact
   if(result.svg!==expected){
    let i=0
    while(result.svg[i]===expected[i])i++
    throw Error(id+' Studio disagreement at '+i+' '+JSON.stringify([result.svg.slice(i-40,i+60),expected.slice(i-40,i+60)]))
   }
   fs.writeFileSync(path.join(out,id+'.svg'),svg)
   const size=svg.match(/viewBox="0 0 (\d+) (\d+)"/)
   const src='data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')
   frames.push('<figure'+(+size[1]>=1100?' class="wide"':'')+'><iframe title="'+title+'" style="aspect-ratio:'+size[1]+'/'+size[2]+'" src="'+src+'"></iframe><figcaption>'+title+'</figcaption></figure>')
   fs.writeFileSync(path.join(out,id+'.dd'),s+'\n')
  }
  const sheet=path.join(out,'..',name+'.html')
  fs.writeFileSync(sheet,`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>D Draw · ${name}</title>
<style>body{background:#101010;color:#ddd;margin:0 auto;max-width:1180px;padding:1.5vw}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr));gap:36px 18px}figure{margin:0;align-self:end}figure.wide{grid-column:1/-1;width:min(100%,880px);justify-self:center}iframe{display:block;width:100%;border:0}figcaption{text-align:center;font:italic 17px Georgia,serif;padding:10px}</style>
<main>${frames.join('')}</main></html>`)
  await studio.goto(url(sheet))
  assert.equal(studio.frames().length,frames.length+1)
  for(const f of studio.frames().slice(1))assert.equal(await f.locator('svg').count(),1)
  await studio.close()
  console.log(frames.length,name,'examples matched Studio and loaded offline')
}
