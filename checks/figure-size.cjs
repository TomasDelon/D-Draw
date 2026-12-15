const fs=require('node:fs'),path=require('node:path')
const {gzipSync}=require('node:zlib')
const assert=require('node:assert/strict')
const bytes=Buffer.byteLength
// Count exact repeated payloads within one document. Reused geometry at
// different positions is legitimate. These counts are not removable bytes.
function duplicates(items){
 const unique=new Set(items),total=items.reduce((sum,s)=>sum+bytes(s),0)
 const distinct=Array.from(unique).reduce((sum,s)=>sum+bytes(s),0)
 return {count:items.length,bytes:total,repeats:items.length-unique.size,repeatedBytes:total-distinct}
}
function inventory(xml){
 const scripts=[],styles=[],paths=[],animation=[]
 const markup=xml.replace(/<(script|style|metadata)\b[^>]*>([\s\S]*?)<\/\1>/g,(_,name,body)=>{
  if(name==='script')scripts.push(body)
  if(name==='style')styles.push(body)
  return ''
 })
 for(const [tag] of markup.matchAll(/<[a-zA-Z][^>]*>/g)){
  if(/^<path\b/.test(tag)){
   const d=tag.match(/\sd="([^"]+)"/)
   if(d)paths.push(d[1])
  }
  if(/^<animate\b/.test(tag)){
   const values=tag.match(/\svalues="([^"]+)"/)
   if(values)animation.push(...values[1].split(';'))
  }
  for(const [attr] of tag.matchAll(/\s(?:style|fill|stroke|stroke-width|stroke-linecap|stroke-linejoin|opacity|font-size|font-family|font-style|fill-opacity|stroke-opacity|stroke-dasharray)="[^"]*"/g))styles.push(attr.trim())
 }
 return {bytes:bytes(xml),gzip:gzipSync(xml,{level:9}).length,scripts:duplicates(scripts),paths:duplicates(paths),styles:duplicates(styles),animation:duplicates(animation)}
}
const fixture=inventory('<svg><script><![CDATA[<path d="ignore"/>]]></script><path d="M1 2" fill="red"/><path d="M1 2" fill="red"/><animate values="1;2;1"/></svg>')
assert.equal(fixture.paths.count,2)
assert.equal(fixture.paths.repeatedBytes,4)
assert.equal(fixture.styles.repeatedBytes,10)
assert.equal(fixture.animation.repeats,1)
const dir=path.resolve('output/dd'),figures=[]
const measure=file=>figures.push({file,...inventory(fs.readFileSync(path.join(dir,file),'utf8'))})
for(const {id,moving} of JSON.parse(fs.readFileSync(path.join(dir,'guides.json')))){
 measure('science/'+id+'.svg')
 if(moving)measure('science/'+id+'-animated.svg')
}
for(const name of Object.keys(require('../sdk/examples/verification/connected.json'))){
 for(const variant of ['original','edit'])for(const mode of ['static','interactive','animated'])measure(name+'-'+variant+'-'+mode+'-svg.svg')
}
assert.equal(figures.length,new Set(figures.map(f=>f.file)).size)
for(const f of figures){
 assert.ok(f.gzip>0&&f.bytes>0)
 assert.equal(f.scripts.repeats,0,f.file)
 if(f.file.includes('-animated'))assert.equal(f.scripts.count,0,f.file)
}
fs.writeFileSync(path.join(dir,'sizes.json'),JSON.stringify(figures,null,2))
console.log(figures.length,'files',figures.reduce((n,f)=>n+f.bytes,0),'bytes',figures.reduce((n,f)=>n+f.gzip,0),'gzip')
for(const key of ['scripts','paths','styles','animation']){
 const peak=figures.toSorted((a,b)=>b[key].repeatedBytes-a[key].repeatedBytes)[0]
 console.log(key,peak[key].repeatedBytes,peak.file)
}
