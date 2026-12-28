'use strict'
// Replay an archived offline gallery as actual recorded revisions. A moved
// reduced-motion poster is the only allowed difference in a fresh export.
const fs=require('node:fs'),assert=require('node:assert/strict')
const {gunzipSync}=require('node:zlib')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const file=process.argv[2]
assert(file,'Pass the previous offline gallery path')
const html=fs.readFileSync(file,'utf8')
const rows=JSON.parse(html.split('const {rows,palette,library}=')[1].split('\n')[0]).rows
assert(rows.length)
const changed=[],errors=[]
let checked=0
for(const {source,svg,format,id} of rows){
 try{
  const old=gunzipSync(Buffer.from(svg,'base64')).toString()
  const options={theme:'dark',format}
  const generated=sdk.generateDiagram(source,options)
  if(generated.svg!==old){
   const box=old.match(/viewBox="([^"]+)"/)[1].split(' ')
   assert.equal(format,'animated-svg')
   assert.ok(+box[0]||+box[1])
   const moved=old.replace('<image data-dd-still="" display="none" width="100%" height="100%"',
    '<image data-dd-still="" display="none" x="'+box[0]+'" y="'+box[1]+'" width="'+box[2]+'" height="'+box[3]+'"')
   assert.ok(moved===generated.svg,'Unexpected change in SVG markup')
   changed.push(id)
  }
  const original=sdk.createRevision(source,options,{generateDiagram:()=>({...generated,svg:old})})
  const restored=sdk.rebuildRevision(original.manifest)
  assert.ok(restored.artifact===old,'Rebuild mismatch')
  checked++
 }catch(error){errors.push([id,error.message.slice(0,200)])}
}
console.log({checked,posterMoves:changed})
assert.deepEqual(errors,[])
