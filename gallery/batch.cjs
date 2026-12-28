'use strict'
// Compile independent chunks on constrained hosts. Assemble only a complete,
// current set. The normal gallery writer owns language and display metadata.
const {inventory,build}=require('./full.cjs')
const {compile}=require('./language.cjs')
const fs=require('node:fs'),path=require('node:path')
const folder=path.join(__dirname,'../output/chunks')
fs.mkdirSync(folder,{recursive:true})
const file=i=>path.join(folder,'part-'+i+'.json')
const index=process.argv[2],parts=4
if(index==='join'){
 const rows=new Map(Array.from({length:parts},(_,i)=>JSON.parse(fs.readFileSync(file(i),'utf8'))).flat().map(r=>[r.id,r]))
 build(undefined,entry=>{
  const r=rows.get(entry.id)
  if(!r||entry.source!==r.source||(entry.format||'interactive-svg')!==r.format||entry.group!==r.group||entry.title!==r.title)throw Error('Missing or outdated part for '+entry.id)
  return r
 })
}else{
 if(!/^[0-3]$/.test(index))throw Error('Use 0, 1, 2, 3 or join')
 const rows=inventory().filter((_,j)=>j%parts===Number(index)).map(compile)
 fs.writeFileSync(file(index),JSON.stringify(rows))
 console.log('Compiled part',index,rows.length)
}
