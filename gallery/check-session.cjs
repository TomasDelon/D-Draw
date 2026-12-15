'use strict'
const sdk=require('../sdk')
const {read}=require('./language.cjs')
const assert=require('node:assert/strict')
const entries=require('./sources.json')
const session=sdk.createModelSession({theme:'dark'})
let count=0
for(const {id,folder} of entries){
 if(process.argv.length>2&&!process.argv.slice(2).includes(id))continue
 const source=read(id,folder)
 if(sdk.expandDrawing(source).spec.kind!=='model')continue
 for(const phase of [0,.13,.5,.75,.93,1,.13]){
  const expected=sdk.sampleDrawing(source,phase,{theme:'dark'}).svg
  const actual=session.update(source,phase).svg
  if(expected!==actual){
   let i=0
   while(actual[i]===expected[i])i++
   throw Error(id+' at '+phase+' differs at '+i+' '+actual.slice(i,i+60)+' vs '+expected.slice(i,i+60))
  }
 }
 count++
}
assert(count)
console.log(count+' models matched fresh output at seven positions including a repeated seek')
