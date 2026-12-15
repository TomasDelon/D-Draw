'use strict'
const {createModelSession}=require('../sdk')
const {read}=require('./language.cjs')
const {createHash}=require('node:crypto')
const entries=require('./sources.json')
const ids=['spring','moving-load','F06-A','M02-B','C05-C','C08-C','M12-C']
const phases=[0,.13,.37,.5,.75,.93,1]
const results={}
for(const id of ids){
 const source=read(id,entries.find(r=>r.id===id).folder)
 const session=createModelSession({theme:'dark'})
 const elapsed=[],hashes=[]
 for(const phase of phases){
  const start=performance.now()
  const {svg}=process.argv.includes('--fresh')?createModelSession({theme:'dark'}).update(source,phase):session.update(source,phase)
  elapsed.push(performance.now()-start)
  hashes.push(createHash('sha256').update(svg).digest('hex'))
 }
 const first=elapsed.shift()
 elapsed.sort((a,b)=>a-b)
 results[id]={first,median:(elapsed[2]+elapsed[3])/2,max:elapsed.at(-1),hashes}
}
console.log(JSON.stringify({phases,results}))
