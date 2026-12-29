// The atlas authors finite alternatives. Only D Draw statements travel with
// a drawing. Keep complete nested blocks together when sharing unchanged ink.
function scenarioSource(cases,start,regions=[]){
 const count=cases.length
 const header=[],body=[],loads=new Set(),readings=new Map()
 const choice='scenario=choice('+start+',0,'+(count-1)+')'
 const next='onClick(scenario,(scenario+1)%'+count+',"Next case")'
 const rows=cases.map(({source},index)=>{
  const parts=[],pre=[]
  let nested=0,chunk=[]
  for(const line of source.trim().split('\n')){
   if(/^load\(/.test(line)){loads.add(line);continue}
   if(/^(scene\(|rect\(0,0,600,340,#101214\)|\w+=#)/.test(line)){pre.push(line);continue}
   const value=line.match(/^observe\((\w+),(.+)\)$/)
   if(value){
    const [,key,v]=value
    if(!readings.has(key))readings.set(key,[])
    readings.get(key).push(v)
    continue
   }
   if(/^\s*(group|dash|each|asset)\(/.test(line))nested++
   if(/^\s*end\(/.test(line))nested--
   chunk.push(line)
   if(!nested){parts.push(chunk.join('\n'));chunk=[]}
  }
  if(nested)throw Error('Unbalanced case')
  if(!index)header.push(...pre)
  else if(pre.join('\n')!==header.join('\n'))throw Error('Incompatible case headers')
  return parts
 })
 // Preserve source order. Share a statement only if every alternative has
 // it ahead of its cursor. Group identical runs under one predicate.
 const cursor=rows.map(()=>0)
 function flush(ends){
  const runs=new Map()
  rows.forEach((lines,i)=>{
   const run=lines.slice(cursor[i],ends[i]).join('\n')
   cursor[i]=ends[i]
   if(!run)return
   if(!runs.has(run))runs.set(run,[])
   runs.get(run).push(i)
  })
  for(const [run,indices] of runs){
   const visible=indices.map(i=>'(scenario=='+i+')').join('+')
   body.push('group(0,0,0,1,'+visible+')',run,'end()')
  }
 }
 for(let i=0;i<rows[0].length;i++){
  const line=rows[0][i],at=rows.map((r,j)=>r.indexOf(line,cursor[j]))
  if(at.includes(-1))continue
  flush(at)
  body.push(line)
  cursor.forEach((_,j)=>cursor[j]++)
 }
 flush(rows.map(r=>r.length))
 const out=[...header,...loads,'shareGlyphs()',choice]
 for(const [key,values] of readings){
  if(values.length!==count)throw Error('Missing observation '+key)
  const expr=new Set(values).size===1?values[0]:'item(list('+values.join(',')+'),scenario)'
  out.push('observe('+key+','+expr+')')
 }
 out.push(next,...body,'end()')
 for(const [i,x,y,w,h] of regions){
  out.push('onClick(scenario,'+i+',"'+cases[i].caption+'")',
   'rect('+[x,y,w,h,'ink','none',0,0].join(',')+')','end()')
 }
 return out.join('\n')
}
if(typeof module!=='undefined')module.exports=scenarioSource
