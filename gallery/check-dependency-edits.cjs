'use strict'
const {inspectDrawing,expandDrawing}=require('../sdk')
const {read}=require('./language.cjs')
const assert=require('node:assert/strict')
const issues=[]
let edits=0,changed=0
function observe(source){
 const {objects,values}=expandDrawing(source).spec
 return {...objects,...values}
}
for(const {id,folder} of require('./sources.json')){
 const source=read(id,folder)
 if(expandDrawing(source).spec.kind!=='model')continue
 const {motion}=inspectDrawing(source,{details:true})
 const initial=observe(source)
 for(const {name,bounds,initial:start} of motion.variables){
  const prefix=new RegExp('(^|[;\\n])\\s*'+name+'\\s*=\\s*(?:drag|steps|parameter|choice)\\(')
  const match=prefix.exec(source)
  if(!match){
   assert(source.includes(name+'=time('),id+' missing editable driver '+name)
   continue
  }
  const offset=match.index+match[0].length
  let stop=offset,depth=0
  while(stop<source.length){
   const c=source[stop]
   if(c===','&&!depth)break
   if(c==='(')depth++
   if(c===')')depth--
   stop++
  }
  assert(stop<source.length,id)
  for(const end of bounds){
   if(end===start)continue
   const edit=source.slice(0,offset)+end+source.slice(stop)
   try{
    const next=observe(edit)
    edits++
    for(const key of new Set([...Object.keys(initial),...Object.keys(next)])){
     if(JSON.stringify(initial[key])===JSON.stringify(next[key]))continue
     changed++
     if(!motion.dependents[name].includes(key))issues.push([id,name,end,key])
    }
   }catch(e){issues.push([id,name,end,e.message.slice(0,100)])}
  }
 }
}
console.log(edits,'endpoint edits,',changed,'changed values and objects,',issues.length,'issues')
assert.deepEqual(issues,[])
