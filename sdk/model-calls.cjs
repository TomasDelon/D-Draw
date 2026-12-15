'use strict'
// Top-level operations shared by family selection, driver dispatch and
// diagnostics. Never infer the family from an argument or a label spelling.
const actions=new Set('light show panel inset trace handle material use label reveal fade orbitCamera'.split(' '))
const stage=new Set([...actions,'choice','calc','list','root','ensure','advance','derive','screenTag','tag','cdf','pieces','layout','paintOrder','contourPath','stamp','place','cycle','parameter','steps','time','measure','angle','inFrame','tile','linkPorts','mapScale','dimension','leader','loopDiagram','loopGain','fieldArrows','ease'])
const points=new Map(['measure','brace','angle','markEqual','markParallel','projectXY','vector','segment']
 .map(op=>[op,Array(op==='angle'?3:op==='projectXY'?1:2).fill('point')]))
const parameters=new Map([...points,
 ['directed',['point','point','number']],
 ['orbitCamera',['number','number','number']],['light',['number','number','number']],
 ['reveal',['object','number','number']],['fade',['object','number','number']],
 ['use',['object','material']],['label',['object','symbol']],['trace',['point']]
])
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
module.exports={driver,call,actions,points,parameters,argumentsOf,stage}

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
 const point=/Expected a named single point: (\w+)$/.exec(message)
 const missing=/Expected an earlier object named ([\w.+-]+)$/.exec(message)
 const count=/^(?:Use (orbitCamera|light)\(|Model statement \d+: (\w+) expects \d+ arguments)/.exec(message)
 if(!unknown&&!point&&!missing&&!count)return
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
   if(count&&node.op===name&&parameters.has(name)&&argumentsOf(node).length!==parameters.get(name).length)matches.push({row,node})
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
  result.code=point||Number.isFinite(Number(arg.text))?'WRONG_REFERENCE_TYPE':'MISSING_REFERENCE'
  return
 }
 result.span=node.span
 if(count){
  result.code='ARGUMENT_COUNT'
  result.expected=parameters.get(node.op)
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
