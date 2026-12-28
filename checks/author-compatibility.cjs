// Compare with an archived offline gallery, before rebuilding it.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {gunzipSync}=require('node:zlib')
const {generateDiagram}=require('../sdk')
const file=process.argv[2]||__dirname+'/../output/gallery/D-Draw-Gallery.html'
const html=fs.readFileSync(file,'utf8')
const line=html.split('\n').find(s=>s.startsWith('const {rows,palette,library}='))
assert.ok(line,'Pass the previous offline gallery HTML, not the live site index')
const {rows}=JSON.parse(line.slice(line.indexOf('=')+1))
assert.ok(rows.length>0)
const changes=[]
for(const {id,source,format,svg} of rows){
 try{
  const output=generateDiagram(source,{theme:'dark',format}).svg
  if(output!==gunzipSync(Buffer.from(svg,'base64')).toString())changes.push(id)
 }catch(error){changes.push([id,error.message])}
}
assert.deepEqual(changes,[])
console.log(rows.length+' gallery artifacts reproduced')
