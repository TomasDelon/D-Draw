const assert=require('node:assert/strict')
const sdk=require('../../sdk')
const {conventions,series}=require('../rs1/series.cjs'),atlas=require('../rs1/atlas.cjs'),measure=require('../../sdk/typeset.cjs')
const crypto=require('node:crypto'),fs=require('node:fs')
const records=[]
for(const n of conventions){
 const cards=series(n,measure)
 for(let id=1;id<=120;id++){
  let max=1
  for(let j=0;j<max;j++){
   // Historical single-case hashes exclude interactive scenario packaging.
   // The live comparison is in rs1/scenario-pixels.cjs.
   const {count,source}=atlas.preset(id,j,n,measure,cards)
   max=count
   const svg=sdk.generateDiagram(source,{theme:'dark',format:'static-svg'}).svg
   records.push({id,j,bytes:Buffer.byteLength(source),svg:Buffer.byteLength(svg),digest:crypto.createHash('sha256').update(svg).digest('hex')})
  }
 }
}
const file=process.argv[2]
if(file&&process.argv[3]==='--save')fs.writeFileSync(file,JSON.stringify(records))
else if(file){
 const before=JSON.parse(fs.readFileSync(file))
 assert.equal(records.length,before.length)
 const changed=new Set()
 records.forEach((v,i)=>{if(v.digest!==before[i].digest)changed.add(v.id)})
 console.log({changed:[...changed]})
 assert.ok([...changed].every(n=>[13,17,18,21,23,24,33,34,36,43,71,72,76].includes(n)))
}
console.log(records.slice(0,324).reduce((a,r)=>a+r.bytes,0),records.filter(r=>[13,17,18,21,23,24,33,34,36,43,71,72,76].includes(r.id)&&r.j===0).slice(0,3))
