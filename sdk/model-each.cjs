'use strict'
// Lists have static lengths even when the values change during playback.
// Expand before inline styles so repeated marks use ordinary named geometry.
const {args}=require('./lab-api.cjs')()
module.exports=function expand(rows){
 const sizes=new Map(),names=new Set()
 for(const row of rows){
  const decl=/^(\w+)\s*=/.exec(row)
  if(decl)names.add(decl[1])
  const m=/^([a-z]\w*)\s*=\s*list\((.+)\)$/.exec(row)
  if(m)sizes.set(m[1],args(m[2]).length)
 }
 function size(name){
  if(!sizes.has(name))throw TypeError('Expected a declared list for '+name)
  return sizes.get(name)
 }
 let count=0
 function repeated(row,layer){
  const m=/^each\((.*)\)$/.exec(row)
  if(!m)return [row]
  const [index,list,...items]=args(m[1])
  if(!/^[a-z]\w*$/.test(index)||names.has(index)||['x','y','z','pi','e'].includes(index))throw TypeError('Choose a fresh each index')
  const n=size(list)
  if(n>128||(count+=n*items.length)>192)throw RangeError('Each expansion exceeds 192 terms or 128 entries')
  if(!items.length||items.some(s=>!s||/\beach\(/.test(s)))throw TypeError('Use nonempty, unnested each groups')
  const out=[]
  for(let i=0;i<n;i++)for(const item of items){
   if(!layer&&!/^\w+\s*=/.test(item))throw TypeError('Each expects indexed declarations outside show')
   const suffix='_'+index
   out.push(item.replace(/[A-Za-z_]\w*/g,(id,j)=>{
    if(item[j+id.length]==='('||item[j-1]==='.'||/\b(?:tag|screenTag)\([^,]+,\s*$/.test(item.slice(0,j)))return id
    if(id===index)return String(i)
    return id.endsWith(suffix)?id.slice(0,-index.length)+i:id
   }))
  }
  return out
 }
 return rows.flatMap(row=>{
  const panel=/^(show|panel)\((.*)\)$/.exec(row)
  if(panel)return panel[1]+'('+args(panel[2]).flatMap(s=>repeated(s,true)).join(',')+')'
  if(/^[a-z]\w*\s*=\s*(steps|choice)\(/.test(row)){
   return row.replace(/\bsize\((\w+)\)/g,(_,name)=>String(size(name)))
  }
  return repeated(row,false)
 })
}
