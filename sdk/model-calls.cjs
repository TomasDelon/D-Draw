'use strict'
// Top-level operations shared by family selection, driver dispatch and
// diagnostics. Never infer the family from an argument or a label spelling.
const actions=new Set('light show panel inset trace handle material use label reveal fade orbitCamera'.split(' '))
const stage=new Set([...actions,'choice','calc','list','root','ensure','advance','derive','screenTag','tag','cdf','pieces','layout','paintOrder','contourPath','stamp','place','cycle','parameter','steps','time','measure','angle','inFrame','tile','linkPorts','mapScale','dimension','leader','loopDiagram','loopGain','fieldArrows','ease'])
const points=new Map(['measure','brace','angle','markEqual','markParallel','projectXY','vector','segment']
 .map(op=>[op,Array(op==='angle'?3:op==='projectXY'?1:2).fill('point')]))
// The drafting extensions and diagnostics use the same required arguments.
const marks=new Map([
 ['disk',['point','number']],['span',['point','point']],
 ...['trimEnds','interval','directed','support'].map(op=>[op,['point','point','number']]),
 ...['push','polarAt','shiftBy','block'].map(op=>[op,['point','number','number']]),
 ...['tag','screenTag'].map(op=>[op,['point','symbol','number','number']]),
 ...['integerTag','arcArrow','arcFrom'].map(op=>[op,['point','number','number','number']]),
 ['coil',['point','point','number','number']]
])
const optional=new Map([['interval','convention'],['block','angle'],['tag','visibility'],['integerTag','visibility']])
const conventions=['fr','us','closed']
function acceptsCount(op,n){
 const required=parameters.get(op)?.length
 return n===required||optional.has(op)&&n===required+1
}
const parameters=new Map([...points,...marks,
 ['orbitCamera',['number','number','number']],['light',['number','number','number']],
 ['reveal',['object','number','number']],['fade',['object','number','number']],
 ['use',['object','material']],['label',['object','symbol']],['trace',['point']]
])
// The portable two-control evaluator embeds the drafting function verbatim.
// Enrich its errors here, keeping the runtime independent of the compiler.
function draft(render,op,args,context){
 try{return render(op,args,context)}
 catch(error){
  if(op==='interval'&&args.length===4&&!conventions.includes(args[3]))
   throw TypeError('Expected interval convention: '+args[3])
  if(error.message==='Expected a planar point for '+op){
   const types=marks.get(op)
   for(let i=0;i<types.length;i++){
    if(types[i]!=='point')continue
    const points=context.get(args[i]).points
    if(points?.length!==1)throw TypeError('Expected a named single point: '+args[i])
    if(op!=='screenTag'&&points[0][2]!==0)throw TypeError(error.message+': '+args[i])
   }
  }
  throw error
 }
}
function call(text,start=0){
 const head=/^\s*(?:(\w+)\s*=\s*)?([A-Za-z]\w*)\(/.exec(text)
 if(!head)return
 const [,binding,op]=head
 const end=start+head[0].length-1
 return {op,binding,span:{start:end-op.length,end},body:text.slice(head[0].length,-1)}
}
function driver(source){
 for(const row of source.split(/[;\n]/)){
  const node=call(row)
  if(!node)continue
  if(node.op==='show'){
   if(/(?:^|,)\s*[a-z]\w*\(/.test(node.body))return true
  }else if(stage.has(node.op))return true
 }
 return false
}
// Preserve UTF-16 offsets while splitting only at outermost commas.
function argumentsOf(node){
 const out=[]
 let depth=0,from=0
 const {body}=node,offset=node.span.end+1
 if(!body.trim())return out
 for(let i=0;i<=body.length;i++){
  if(body[i]==='(')depth++
  if(body[i]===')')depth--
  if(depth===0&&(body[i]===','||i===body.length)){
   const raw=body.slice(from,i),text=raw.trim()
   const start=offset+from+raw.length-raw.trimStart().length
   out.push({text,start,end:start+text.length})
   from=i+1
  }
 }
 return out
}
module.exports={marks,draft,driver,call,actions,points,parameters,argumentsOf,stage}

// A correction is useful only when it compiles the entire drawing.
function oneEdit(a,b){
 if(a===b||Math.abs(a.length-b.length)>1)return false
 if(a.length<b.length)return oneEdit(b,a)
 let i=0
 while(a[i]===b[i])i++
 return a.slice(i+1)===b.slice(i+(a.length===b.length?1:0))
}
module.exports.diagnose=function diagnose(source,result,validate){
 if(result.code!=='DRAWING_ERROR')return
 const message=result.message
 const unknown=/Unknown model operation (\w+)$/.exec(message)
 const convention=/Expected interval convention: (.*)$/.exec(message)
 const point=/Expected (?:a named single point|a planar point for \w+): (\w+)$/.exec(message)
 const missing=/Expected an earlier object named ([\w.+-]+)$/.exec(message)
 const count=/^(?:Use (orbitCamera|light)\(|Model statement \d+: (\w+) expects \d+ arguments)/.exec(message)
 if(!unknown&&!point&&!missing&&!count&&!convention)return
 const name=count&&(count[1]||count[2])
 const joined=source.replace(/([,(])[ \t]*\r?\n\s*|\r?\n[ \t]*(?=\))/g,m=>m.replace(/[\r\n]/g,' '))
 const statements=require('./authored-statements.cjs')(joined)
 if(!statements.some(row=>row.text==='model()'||row.text.startsWith('show(')))return
 const matches=[]
 for(const row of statements){
  const outer=call(row.text,row.start)
  if(!outer)continue
  const nodes=outer.op==='show'||outer.op==='panel'?
   argumentsOf(outer).map(a=>call(a.text.replace(/\)\.\w+$/,')'),a.start)).filter(Boolean):[outer]
  for(const node of nodes){
   if(unknown&&node.op===unknown[1])matches.push({row,node})
   if(count&&node.op===name&&parameters.has(name)&&!acceptsCount(name,argumentsOf(node).length))matches.push({row,node})
   if(convention&&node.op==='interval'){
    const arg=argumentsOf(node)[3]
    if(arg&&arg.text===convention[1])matches.push({row,node,arg,expected:conventions.slice(),i:3})
   }
   if(point||missing){
    const args=argumentsOf(node)
    for(const [i,arg] of args.entries()){
     if(arg.text!==(point||missing)[1])continue
     const expected=parameters.get(node.op)?.[i]
     if(expected==='point'||expected==='object')matches.push({row,node,arg,expected,i})
    }
   }
  }
 }
 const exact=matches.filter(m=>m.row.start===result.statement?.start)
 const candidates=exact.length?exact:matches
 if(candidates.length!==1)return
 const [{row,node,arg,expected,i}]=candidates
 result.statement={start:row.start,end:row.end}
 result.line=source.slice(0,row.start).split('\n').length
 result.operation=node.op
 if(arg){
  result.span={start:arg.start,end:arg.end}
  result.argument=i+1
  result.expected=expected
  result.code=convention?'INVALID_CONVENTION':point||Number.isFinite(Number(arg.text))?'WRONG_REFERENCE_TYPE':'MISSING_REFERENCE'
  return
 }
 result.span=node.span
 if(count){
  result.code='ARGUMENT_COUNT'
  result.expected=parameters.get(node.op).slice()
  if(optional.has(node.op))result.optional=optional.get(node.op)
  result.actual=argumentsOf(node).length
  return
 }
 result.code='UNKNOWN_OPERATION'
 const valid=[]
 for(const op of new Set([...stage,...parameters.keys(),'dot','circle','plane','graph','sphere','plot','curve','disk','block'])){
  if(!oneEdit(node.op,op))continue
  try{
   const corrected=source.slice(0,node.span.start)+op+source.slice(node.span.end)
   validate(corrected)
   valid.push(op)
  }catch{}
 }
 if(valid.length===1)result.suggestion={span:node.span,replacement:valid[0]}
}
