// Planar source offsets stay outside serialized drawing data.
module.exports=function statements(source){
 const parts=[]
 for(const m of source.matchAll(/#[^\r\n]*|[^;#\r\n]+/g)){
  const text=m[0].trim()
  if(!text||text.startsWith('#'))continue
  const start=m.index+m[0].length-m[0].trimStart().length
  parts.push({text,start,end:start+text.length})
 }
 return parts
}
