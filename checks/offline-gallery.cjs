'use strict'
// Run after extracting the offline ZIP and installing its bundled tarball.
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {gunzipSync}=require('node:zlib')
const root=path.resolve(process.argv[2])
const sdk=require(path.join(root,'node_modules/math-diagrams-single'))
const html=fs.readFileSync(path.join(root,'D-Draw.html'),'utf8')
const {rows}=JSON.parse(html.split('const {rows,palette,library}=')[1].split('\n')[0])
assert.ok(rows.length)
let count=0
for(const row of rows){
 for(const prop of row.us?['svg','us']:['svg']){
  const source=prop==='svg'?row.source:row.usSource
  const result=sdk.generateDiagram(source,{theme:'dark',mode:'compiled',format:row.format})
  assert.equal(result.mode,'compiled')
  assert(gunzipSync(Buffer.from(row[prop],'base64')).equals(Buffer.from(result.svg)),row.id+' '+prop)
  count++
 }
}
console.log(rows.length,'offline programs,',count,'identical SVGs using the installed package')
