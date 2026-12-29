const fs=require('node:fs'),path=require('node:path')
const {conventions,series}=require('./series.cjs'),atlas=require('./atlas.cjs'),measure=require('../../sdk/typeset.cjs')
const {topics,groups}=require('./topics.json')
const out=path.resolve(__dirname,'../../output/rs1/sources')
const notation=conventions[0],credentials=series(notation,measure)
const files={}
const index=[]
function add(title,folder,name,row){
 const rel=folder+'/'+name+'.dd'
 if(!files[row.source]){
  fs.mkdirSync(path.join(out,folder),{recursive:true})
  fs.writeFileSync(path.join(out,rel),row.source.trim()+'\n')
  files[row.source]=rel
 }
 index.push({title,case:row.caption||'',file:files[row.source]})
}
for(let id=1;id<=topics.length;id++){
 const group=Math.floor((id-1)/5)
 let count=1
 for(let j=0;j<count;j++){
  const row=atlas(id,j,notation,measure,credentials)
  count=row.count
  add(topics[id-1],String(group+1).padStart(2,'0'),String(id).padStart(3,'0')+'-'+(j+1),row)
 }
}
credentials.forEach((row,i)=>add(row.title,'identity','S'+(i+1),row))
fs.writeFileSync(path.join(out,'index.json'),JSON.stringify({notation,groups,index},null,2))
console.log(index.length,'entries,',Object.keys(files).length,'unique programs')
