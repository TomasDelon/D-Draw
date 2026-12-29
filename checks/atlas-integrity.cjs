'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const {gunzipSync}=require('node:zlib')
const sdk=require('../sdk')
const root=path.join(__dirname,'../output/gallery')
const hash=b=>createHash('sha256').update(b).digest('hex')
function read(name){
 const html=fs.readFileSync(path.join(root,name),'utf8')
 const {rows,library}=JSON.parse(html.split('const {rows,palette,library}=')[1].split('\n')[0])
 assert(!library,'The official host must not supply drawing glyphs')
 assert(!html.includes('frame.srcdoc=r.source'))
 return rows
}
const web=read('site/index.html'),offline=read('D-Draw.html'),inputs=require('../gallery/full.cjs').inventory()
assert.equal(web.length,inputs.length)
assert.equal(offline.length,inputs.length)
const download=read('D-Draw-Gallery.html')
assert.equal(download.length,inputs.length)
const files=new Set(),artifacts=new Map(),titles=new Map()
for(const [i,{source,id,format='interactive-svg',title}] of inputs.entries()){
 const row=web[i],other=offline[i]
 assert.equal(row.id,id)
 assert.equal(other.id,id)
 assert.equal(download[i].id,id)
 for(const copy of [other,download[i]]){
  assert.equal(copy.format,format)
  assert.equal(copy.source,source)
  assert.equal(copy.usSource,row.usSource)
  assert.equal(!!copy.us,!!row.us)
 }
 assert.equal(row.source,source)
 assert.equal(row.format,format)
 assert.match(format,/^(static|interactive|animated)-svg$/)
 assert.doesNotMatch(source,/<(?:script|svg)\b|\bgallery\s*\(/i)
 const key=title.trim().toLowerCase()
 if(!titles.has(key))titles.set(key,[])
 titles.get(key).push(id)
 for(const prop of row.us?['svg','us']:['svg']){
  const file=row[prop]
  assert.match(file,/^drawings\/[\da-f]{64}\.bin$/)
  const data=fs.readFileSync(path.join(root,'site',file))
  assert.equal(file,'drawings/'+hash(data)+'.bin')
  assert(data.equals(Buffer.from(other[prop],'base64')),id)
  assert(data.equals(Buffer.from(download[i][prop],'base64')),id+' in offline ZIP')
  files.add(path.basename(file))
  const svg=gunzipSync(data).toString()
  const input=prop==='svg'?source:require('../gallery/language.cjs').usIntervals(source)
  assert.equal(prop==='svg'?row.source:row.usSource,input)
  const result=sdk.generateDiagram(input,{theme:'dark',mode:'compiled',format})
  assert.equal(result.mode,'compiled')
  assert(hash(result.svg)===hash(svg),'Published artwork differs from SDK for '+id)
  if(prop==='svg'){
   const digest=hash(svg)
   if(!artifacts.has(digest))artifacts.set(digest,[])
   artifacts.get(digest).push(id)
  }
 }
}
assert.deepEqual(new Set(fs.readdirSync(path.join(root,'site/drawings')).filter(s=>s.endsWith('.bin'))),files)
const repeated=m=>[...m.values()].filter(ids=>ids.length>1)
const report={programs:web.length,files:files.size,identicalOutputs:repeated(artifacts),sharedTitles:repeated(titles)}
fs.writeFileSync(path.join(root,'integrity.json'),JSON.stringify(report,null,2)+'\n')
console.log(web.length,'compiled sources,',files.size,'files,',report.identicalOutputs.length,'identical output groups,',report.sharedTitles.length,'shared titles')
assert.deepEqual(report.identicalOutputs,[],'Review duplicate artifacts before publishing')
assert.deepEqual(report.sharedTitles,[],'Name alternative views and distinct teaching questions before publishing')
