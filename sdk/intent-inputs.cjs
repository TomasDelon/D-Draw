'use strict'
// Index the validated source, never the expanded geometry. A path descends
// through complete call arguments or list elements. Formula fragments and
// chained display modifiers are deliberately outside the editable surface.
const statements=require('./authored-statements.cjs')
const literal=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/
const supported=new Set(['projection','curve','lab','equation','section','sphere-section','space','model','construction','schematic'])
function inputs(source,family,argumentSpans){
 if(family==='scene'||family==='program')return require('./intent-scene.cjs').inputs(source)
 if(!supported.has(family))return
 const result=[],counts=new Map()
 const joined=source.replace(/([,(])[ \t]*\r?\n\s*|\r?\n[ \t]*(?=\))/g,m=>m.replace(/[\r\n]/g,' '))
 for(const row of statements(joined)){
  if(/["']/.test(row.text))continue
  const head=/^(?:([A-Za-z]\w*)\s*=\s*)?([A-Za-z]\w*)?/.exec(row.text)
  const target=head[1]||head[2]
  if(!target)continue
  const occurrence=counts.get(target)||0
  counts.set(target,occurrence+1)
  function visit(start,end,path){
   if(path.length>24)return
   const raw=source.slice(start,end)
   if(literal.test(raw)&&Number.isFinite(+raw)){
    result.push({target,occurrence,path,value:+raw,span:{start,end}})
    return
   }
   const prefix=/^(?:[A-Za-z]\w*\s*)?([([])/.exec(raw)
   if(!prefix)return
   const open=start+prefix[0].length-1
   let depth=0,close=open
   for(;close<end;close++){
    if('(['.includes(source[close]))depth++
    if(')]'.includes(source[close])){ depth--; if(depth===0)break }
   }
   if(close>=end)return
   const suffix=source.slice(close+1,end)
   if(suffix&&!(path.length?/^(?:\.\w+)+$/.test(suffix):suffix.startsWith('.')))return
   for(const [index,[a,b]] of argumentSpans(source,open+1,close,true).entries()){
    const z=path.length===0&&head[2]==='cut'&&index===1?/^z\s*=\s*/.exec(source.slice(a,b)):null
    visit(a+(z?.[0].length||0),b,[...path,index])
   }
  }
  visit(row.start+head[0].length-(head[2]?.length||0),row.end,[])
 }
 return result
}
function locate(fields,edit,fail){
 if(!edit||typeof edit.target!=='string'||!Number.isFinite(edit.value)||!Array.isArray(edit.path)||
    !edit.path.every(i=>Number.isSafeInteger(i)&&i>=0)||
    edit.occurrence!==undefined&&(!Number.isSafeInteger(edit.occurrence)||edit.occurrence<0))
  fail('INTENT_EDIT','Choose an inspected numeric input and a finite number')
 const matches=fields.filter(f=>f.target===edit.target&&
  (edit.occurrence===undefined||edit.occurrence===f.occurrence)&&
  f.path.length===edit.path.length&&f.path.every((n,i)=>n===edit.path[i]))
 if(matches.length>1)fail('INTENT_AMBIGUOUS','Choose the occurrence shown by inspection')
 if(!matches.length)fail('INTENT_EDIT','Choose a numeric argument path shown by inspection')
 if(matches[0].value===edit.value)fail('INTENT_NO_CHANGE','Input already has that value')
 return matches[0].span
}
module.exports={inputs,locate}
