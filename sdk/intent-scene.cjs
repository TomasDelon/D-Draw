'use strict'
// Top-level declarations only. Use compiler offsets so a local assignment,
// comment, quoted label or generated instance cannot become an edit target.
const scene=require('./scene.cjs')
const literal=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/
function field(source,row){
 const binding=['drag','input','choice'].includes(row.op)
 const raw=binding?row.args[0]:row.expr
 if(!row.id||row.op==='function'||!literal.test(raw)||!Number.isFinite(+raw))return
 const text=source.slice(row.start,row.end)
 const from=text.indexOf(binding?'(':'=')+1
 const start=row.start+text.indexOf(raw,from)
 return {target:row.id,occurrence:0,path:binding?[0]:[],value:+raw,span:{start,end:start+raw.length}}
}
function inputs(source){
 return scene.authored(source).map(row=>field(source,row)).filter(Boolean)
}
function inspect(source){
 const rows=scene.authored(source)
 const {spec}=scene.parse(source,true)
 const family=rows[0].op
 const controls=new Map(spec.controls.filter(c=>c.id).map(c=>[c.id,c]))
 const objects=[],libraries=[]
 for(const row of rows){
  const {op,args}=row
  if(op==='load'){libraries.push(...args);continue}
  const id=op==='asset'?args[0]:row.id
  if(!id)continue
  const input=field(source,row)
  const c=controls.get(id)
  const kind=c?op:input?'constant':op
  let data
  if(c)data={initial:c.initial,min:c.lo,max:c.hi,...c.discrete?{step:1}:{},
   ...c.region?{disk:c.region.slice(0,3),pairedWith:spec.controls[c.other].id,gap:c.region[3]||0}:{}}
  else if(input)data={value:input.value}
  else if(row.graph){
   const {algorithm,word,accepted}=require('./machine-program.cjs').compileMachine('graph();'+row.graph.join(';'))()
   data={algorithm,word,accepted}
  }else if(op==='asset'||op==='function')data={parameters:op==='asset'?args.slice(1):args}
  else if(op==='scan')data={columns:row.children.map(r=>r.id)}
  else continue
  objects.push({id,role:c?'input':kind,kind,parents:[],editable:!!input||!!row.graph,...data})
 }
 return {family,spec,objects,motion:{seconds:spec.seconds,outputs:Object.keys(spec.signals),libraries}}
}
module.exports={inputs,inspect}
