'use strict'
const assert=require('node:assert/strict')
// Human decisions are maintained outside generated evidence. Neither a source
// name nor a short hash in the Markdown table identifies a reviewed version.
module.exports=function lookup(rows){
 const byVersion=new Map()
 const digest=/^[a-f0-9]{64}$/
 for(const {id,source,svg,kind,status,evidence} of rows){
  assert(typeof id==='string'&&/^[a-z0-9-]+$/i.test(id),'Expected a drawing ID')
  assert(typeof source==='string'&&typeof svg==='string'&&digest.test(source)&&digest.test(svg),id+' needs both full digests')
  assert(typeof evidence==='string'&&evidence.trim(),id+' needs the reader finding or explicit user decision')
  assert(kind==='reading'||kind==='user',id+' unknown decision type')
  const valid=kind==='reading'?['pass','partial','fail','inapplicable']:['approved','rejected']
  assert(valid.includes(status),id+' incompatible decision')
  const key=[id,source,svg,kind].join('/')
  assert(!byVersion.has(key),id+' conflicting decisions for the same version')
  byVersion.set(key,status)
 }
 return (id,source,svg)=>['reading','user'].map(kind=>byVersion.get([id,source,svg,kind].join('/'))??'unknown')
}
