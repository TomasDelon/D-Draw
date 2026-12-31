'use strict'
const standard=require('./scene-values.cjs')
const portable=require('./scene-arithmetic.cjs')(standard)
const library=require('./scene-library.cjs')
const {args}=require('./lab-api.cjs')()
const name=/^[A-Za-z]\w*$/
const arity={hypot:2,loopSin:2,step:2,atan2:2,sin:1,cos:1,abs:1,sqrt:1,floor:1,'+':2,'-':2,'*':2,'/':2,'%':2,'^':2,mix:3,ease:3,tint:3,pose:4}
const reserved=new Set([...Object.keys(arity),'factorial','at','project','measure','locate','item','fade','point','sum','light','disk','bounds','lit','inside','stop','linear','radial','min','max','join','pick','list','last','size','input','select','texCase','state','scan','drag','observe','tex','camera','asset','load','each','samples','solve','function','circle','ellipse','group','path','stroke','rect','roundRect','stamp','mark','label','mask','clip','crop','when','scrub','poster','start','once','end','program','scene','symbol','handle','dash','marker','mesh','series'])
function check(ok,message){if(!ok)throw TypeError(message)}
function statements(source,write){
 const roots=[],stack=[roots],strings=[],declaredAssets=new Set()
 let machine
 source=source.replace(/"(?:[^"\\\r\n]|\\.)*"/g,token=>'@'+(strings.push(token)-1)+'@')
 for(const [i,s] of source.split(/[;\n]/).entries()){
  const line=s.trim()
  if(write&&line){
   const depth=stack.length-1+(machine?1:0)-(line==='end()'?1:0)
   write('  '.repeat(Math.max(0,depth))+line.replace(/@(\d+)@/g,(token,n)=>strings[n]??token))
  }
  if(!line||line.startsWith('//'))continue
  if(machine){
   if(line==='end()'){roots.at(-1).endLine=i+1;machine=null;continue}
   machine.push(line.replace(/@(\d+)@/g,(token,n)=>strings[n]??token))
   continue
  }
  if(line==='end()'){check(stack.length>1,'Unexpected end at '+(i+1));stack.pop();continue}
  const fn=/^([A-Za-z]\w*)\(([^()]*)\)\s*=\s*(.+)$/.exec(line)
  if(fn){
   stack.at(-1).push({line:i+1,op:'function',id:fn[1],args:fn[2]?args(fn[2]):[],expr:fn[3]})
   continue
  }
  const [,id,expr]=line.match(/^(?:([A-Za-z]\w*)\s*=\s*)?(.+)$/)
  let call=expr.match(/^([A-Za-z]\w*)\((.*)\)$/)
  // f(x)+g(y) is an expression, not a call spanning the whole statement.
  if(call){
   let nesting=0
   for(let j=0;j<expr.length-1;j++){
    if(expr[j]==='(')nesting++
    if(expr[j]===')'&&--nesting===0){call=null;break}
   }
  }
  const row={line:i+1,id,expr,op:call?.[1],args:call?.[2]?args(call[2]):[]}
  row.args=row.args.map(v=>v.replace(/^((?:[A-Za-z]\w*\s*=\s*)?)@(\d+)@$/, (token,prefix,i)=>strings[i]?prefix+strings[i]:token))
  if(row.op==='asset')declaredAssets.add(row.args[0])
  stack.at(-1).push(row)
  if(row.op==='machine'&&!row.args.length&&row.id&&stack.length===1){
   machine=row.graph=[]
   continue
  }
  if((row.id&&((row.op==='execute'&&row.args.length===1)||(row.op==='thread'&&!row.args.length)))||(row.op==='simulate'&&row.id&&row.args.length===4)||(!declaredAssets.has(row.op)&&((row.op==='onClick'&&!row.id)||(row.id&&!row.args.length&&['onHover','onDrag'].includes(row.op))))||(row.op==='derive'&&!row.id&&!row.args.length)||['asset','when','each','samples','scan','scrub','dash','group','mask','clip','handle','stroke','marker','crop','symbol','texture','soften','cache','effect'].includes(row.op)){
   check(stack.length<20,'Too many nested groups')
   stack.push(row.children=[])
  }
 }
 if(stack.length>1){
  const open=stack.at(-2).at(-1)
  check(false,'Missing end() for '+open.op+' at line '+open.line+(open.op==='handle'?'. Wrap the draggable shape in handle(input,x) or handle(input,y), then close with end()':''))
 }
 check(!machine,'Missing end()')
 return roots
}
// Bind supplied arguments in caller order. Defaults are evaluated later in the
// declaration scope, so a default can depend on an earlier parameter.
function suppliedArgs(op,params,values,names){
 if(!names)return values
 const sorted=[]
 let named=false
 for(let i=0;i<values.length;i++){
  const key=names[i]
  if(key)named=true
  else check(!named,'Place positional arguments first in '+op)
  const index=key?params.indexOf(key):i
  check(index>=0&&index<params.length&&!(index in sorted),op+' expects '+params.join(', ')+'. Unknown or repeated argument '+(key||i+1))
  sorted[index]=values[i]
 }
 return sorted
}
// Bind arithmetic once. Constant subexpressions never enter the frame loop.
function expression(source,scope,emit){
 const tokens=source.match(/<=|>=|==|!=|#[\da-fA-F]{6}|\d+\.?\d*|\.\d+|[A-Za-z]\w*(?:\.[A-Za-z]\w*)*|\S/g)||[]
 check(tokens.length<=384,'Expression too long')
 let i=0
 function read(min=0){
  const token=tokens[i++]
  let a
  if(token==='-'||token==='+'){
   a=read(3)
   if(token==='-')a=emit('-',[0,a])
  }else if(token==='('){
   a=read()
   check(tokens[i++]===')','Expected )')
  }else if(/^#/.test(token))a=token
  else if(Number.isFinite(Number(token)))a=Number(token)
  else if(tokens[i]==='('){
   i++
   const list=[]
   let names
   if(tokens[i]!==')')for(;;){
    if(tokens[i+1]==='='&&name.test(tokens[i])){
     names??=[]
     names[list.length]=tokens[i]
     i+=2
    }
    list.push(read())
    if(tokens[i]!==',')break
    i++
   }
   check(tokens[i++]===')','Expected ) after '+token)
   check(!['join','pose'].includes(token),'Reserved scene operation')
   const fn=scope.get(token)
   check(!names||fn?.params,'Named arguments require an authored function or asset')
   a=fn?.invoke?fn.invoke(suppliedArgs(token,fn.params,list,names)):emit(token,list)
  }else{
   check(token,'Missing expression')
   const [key,...fields]=token.split('.')
   a=scope.get(key)
   for(const field of fields)a=a instanceof Map?a.get(field):undefined
   check(a!==undefined,'Unknown scene reference '+token)
  }
  while(tokens[i]==='.'){
   i++
   const field=tokens[i++]
   check(a instanceof Map&&a.has(field),'Unknown result field '+field)
   a=a.get(field)
  }
  while(i<tokens.length){
   const op=tokens[i],power={'<':0,'>':0,'<=':0,'>=':0,'==':0,'!=':0,'+':1,'-':1,'*':2,'/':2,'%':2,'^':4}[op]
   if(!(power>=min))break
   i++
   a=emit(op,[a,read(power+(op==='^'?0:1))])
   if(power===0)check(!['<','>','<=','>=','==','!='].includes(tokens[i]),'Compare each pair separately')
  }
  return a
 }
 const result=read()
 check(i===tokens.length,'Unexpected input in '+source)
 return result
}
function parse(source,allowProgram=false,legacyArithmetic=false,colors){
 let usesPalette=false
 const rows=statements(source)
 // Fold with the same arithmetic as the portable player. Old scenes
 // retain their original scalar evaluator. Reparse only when an older
 // operation would actually have rounded a literal differently.
 let refold=false
 function evaluate(op,args){
  if(legacyArithmetic)return standard(op,args)
  const result=portable(op,args)
  if(!scheduled&&(op==='^'||op==='hypot')&&!Object.is(result,standard(op,args)))refold=true
  return result
 }
 const head=rows.shift()
 const program=allowProgram&&head?.op==='program'
 if(program){
  check(!head.id&&head.args.length<=1,'Use program() or program(seconds)')
  head.op='scene'
  head.args=['1','1',head.args[0]??'1']
 }
 check(head?.op==='scene'&&head.args.length===3,'Use scene(width,height,seconds)')
 const [width,height,seconds]=head.args.map(Number)
 check([width,height].every(x=>x>=1&&x<=4096)&&seconds>0&&seconds<=120,'Invalid scene bounds or duration')
 const space={paths:[],layers:[]}
 let record,machines=0,scanCost=0,scanCells=0,operands=0
 let extended=rows.some(r=>r.op==='handle'&&r.args.length>=5),budget=0
 function runtime(op,args,type='number'){
  check(!record,'Spatial operations are not allowed in a scan')
  extended=true
  check(code.length<32000,'Scene instruction limit')
  return {r:code.push([op,args]),type}
 }
 const tables=[],totals=new WeakMap(),lookup=new WeakMap(),components=new WeakMap();let cyclic=false,reads=0,returned=0,scheduled=program,linearHandle=false
 let sharedGlyphs=false,actions=false
 const resources=new Map()
 const assets=new Map(),code=[],controls=[],anchors={},signals={},root=[],defs=[]
 const scope=new Map([['duration',seconds],['t',{r:0,type:'number'}],['pi',Math.PI],['none','none']])
 let frameCount,accelerated=false
 let serial=0,work=0,sampled=0,poster=0,once=false,start=0,invocations=0,callDepth=0
 const type=v=>typeof v==='object'?v?.type:typeof v
 const isPoint=v=>v instanceof Map&&type(v.get('x'))==='number'&&type(v.get('y'))==='number'
 const pair=v=>isPoint(v)?[v.get('x'),v.get('y')]:[v]
 function coordinates(column){
  if(!components.has(column)){
   check(column.every(isPoint),'Expected a column of points')
   components.set(column,['x','y'].map(key=>column.map(p=>p.get(key))))
  }
  return components.get(column)
 }
 // The table is stored by columns. A contiguous slice can be emitted as
 // one operation instead of repeating two register references per vertex.
 function contiguous(column){
  const first=column[0]
  return first?.cell!==undefined&&column.every((v,i)=>v.r===first.r&&v.cell===first.cell+i)
 }
 function instruction(op,args,kind='number'){
  check((operands+=args.length)<=180000,'Scene operand limit')
  if(record){
   check(kind==='number','Only numeric instructions are allowed in a scan')
   return record(op,args)
  }
  check(code.length<(extended?32000:16000),'Scene instruction limit')
  return {r:code.push([op,args]),type:kind}
 }
 function emit(op,a){
  const n=a.length
  if(op==='quantity'||op==='inUnit'||a.some(v=>type(v)==='quantity'))return require('./scene-units.cjs')(op,a,emit,type,check)
  if(n>=2&&['+','-','*','/','mix'].includes(op)&&(isPoint(a[0])||isPoint(a[1]))){
   const left=isPoint(a[0]),right=isPoint(a[1])
   scheduled=true
   const valid=op==='*'?left!==right:op==='/'?left&&!right:left&&right
   check(valid&&n===(op==='mix'?3:2),'Use point ± point, point times a scalar, point / scalar or mix(P,Q,fraction)')
   return new Map(['x','y'].map(k=>[k,emit(op,[left?a[0].get(k):a[0],right?a[1].get(k):a[1],...a.slice(2)])]))
  }
  if(['<','>','<=','>=','==','!='].includes(op)){
   scheduled=true
   check(n===2&&a.every(v=>type(v)==='number'),'Compare two numbers')
   const [x,y]=a
   const ge=()=>emit('step',[y,x]),le=()=>emit('step',[x,y])
   if(op==='>=')return ge()
   if(op==='<=')return le()
   if(op==='>')return emit('-',[1,le()])
   if(op==='<')return emit('-',[1,ge()])
   const equal=emit('*',[le(),ge()])
   return op==='=='?equal:emit('-',[1,equal])
  }
  if(op==='select'){
   const [test,yes,no]=a
   check(n===3&&type(test)==='number','Use select(test,yes,no)')
   const zero=emit('step',[emit('abs',[test]),0])
   if(isPoint(yes)&&isPoint(no))return new Map(['x','y'].map(key=>[key,emit('pick',[zero,yes.get(key),no.get(key)])]))
   return emit('pick',[zero,yes,no])
  }
  if(op==='factorial'){
   check(n===1&&Number.isInteger(a[0])&&a[0]>=0&&a[0]<=100,'factorial requires a constant integer from 0 to 100')
   let f=1
   for(let i=2;i<=a[0];i++)f*=i
   return f
  }
  if(op==='concat'){
   check(n>0&&a.every(Array.isArray)&&(reads+=a.reduce((k,v)=>k+v.length,0))<=80000&&a.every(row=>row.every(v=>type(v)==='number')),'Use concat with bounded numeric columns')
   return a.flat()
  }
  if(op==='searchTree'){
   const [keys,balanced]=a
   check(n===2&&Array.isArray(keys)&&keys.length<=64&&keys.length&&keys.every(Number.isFinite)&&new Set(keys).size===keys.length&&[0,1].includes(balanced),'Use searchTree(distinct constant keys,0 or 1)')
   check((scanCells+=2*keys.length**2+4*keys.length)<=40000,'Tree expansion limit')
   return require('./search-tree.cjs')(keys,balanced)
  }
  if(['map','filter','reduce'].includes(op)){
   const column=a[0],fn=a.at(-1),fold=op==='reduce'
   check(n===(fold?3:2)&&Array.isArray(column)&&fn?.invoke&&column.every(v=>type(v)==='number'),op+' requires a numeric column, '+(fold?'an initial value, ':'')+'and a named function')
   check((reads+=column.length)<=80000,'Too many column operations')
   const apply=(...values)=>{
    const result=fn.invoke(values)
    check(type(result)==='number',op+' callback must return a number')
    return result
   }
   if(fold){
    check(type(a[1])==='number','Expected a numeric initial value')
    return column.reduce((state,x)=>apply(state,x),a[1])
   }
   if(op==='map')return column.map(x=>apply(x))
   return column.filter(x=>{
    const keep=apply(x)
    check(Number.isFinite(keep),'filter needs a constant predicate result. Use map with select for a changing mask')
    return keep!==0
   })
  }
  if(op==='list'){
   check(n>0&&a.every(v=>type(v)==='number'),'Use list with at least one numeric value')
   return a
  }
  if(op==='size'||op==='last'){
   check(n===1&&Array.isArray(a[0])&&(op==='size'||a[0].length),'Expected a nonempty column')
   return op==='size'?a[0].length:a[0].at(-1)
  }
  if(op==='at'&&Array.isArray(a[0])){
   const [column,index]=a
   check(n===2&&type(index)==='number'&&column.length,'Use at(column,index)')
   if(isPoint(column[0]))return emit('point',coordinates(column).map(c=>emit('at',[c,index])))
   if(!lookup.has(column)){
    check((reads+=column.length)<=80000,'Too many column samples')
    check(column.every(v=>type(v)==='number'),'Use at(column,index) with numeric samples')
    lookup.set(column,null)
   }
   if(typeof index==='number'){
    const q=Math.min(column.length-1,Math.max(0,index)),i=Math.floor(q)
    return q===i?column[i]:emit('mix',[column[i],column[i+1],q-i])
   }
   scheduled=true
   if(contiguous(column))return instruction('rangeAt',[{r:column[0].r},column[0].cell,column.length,index])
   if(!lookup.get(column)){
    check(!record||!column.some(v=>v?.local!==undefined),'Use pick for row-dependent choices')
    check(code.length<32000,'Scene instruction limit')
    lookup.set(column,{r:code.push(['column',column])})
   }
   check(code.length<32000,'Scene instruction limit')
   return instruction('lookup',[lookup.get(column),index])
  }
  if(op==='at'){
   check(n===2&&space.paths[a[0]?.path]&&type(a[1])==='number','Use at(solution,time)')
   return new Map(['x','y','z'].map((key,i)=>[key,runtime('sampleAt',[a[0].path,a[1],i])]))
  }
  if(op==='project'){
   const xyz=n===1&&a[0] instanceof Map?['x','y','z'].map(k=>a[0].get(k)):a
   check(space.camera&&xyz.length===3&&xyz.every(v=>type(v)==='number'),'Use project(x,y,z) after camera')
   return new Map(['x','y','z'].map((key,i)=>[key,runtime('projection',[...xyz,i])]))
  }
  if(op==='measure'){
   const weights=a[0]
   check(n===1&&Array.isArray(weights)&&weights.length&&weights.every(v=>Number.isFinite(v)&&v>0),'measure requires positive constant weights')
   const c=[0]
   for(const v of weights)c.push(c.at(-1)+v)
   const sorted=c.map(v=>v/c.at(-1))
   check(tables.length<32&&sorted.every((v,i)=>!i||v>sorted[i-1]),'Invalid cumulative measure')
   return {table:tables.push(sorted)-1}
  }
  if(op==='locate'){
   check(n===2&&Number.isInteger(a[0]?.table)&&type(a[1])==='number','Use locate(measure,fraction)')
   const pair=[a[0].table,a[1]]
   if(typeof a[1]==='number')return require('./scene-tracks.cjs').measured(evaluate,tables)(op,pair)
   check(code.length<(extended?32000:16000),'Scene instruction limit')
   return instruction(op,pair)
  }
  if(op==='item'&&type(a[1])==='number'&&typeof a[1]==='object'){
   check(n===2&&Array.isArray(a[0])&&a[0].length,'Use item(column,i) with numeric or point samples')
   scheduled=true
   if(isPoint(a[0][0]))return emit('point',coordinates(a[0]).map(c=>emit('item',[c,a[1]])))
   return instruction('index',[a[1],emit('at',a),a[0].length])
  }
  if(op==='item'){check(n===2&&Array.isArray(a[0])&&Number.isInteger(a[1])&&a[1]>=0&&a[1]<a[0].length,'Invalid item index');return a[0][a[1]]}
  if(op==='fade'){
   check(n===5,'Use fade(clock,start,inEnd,outStart,end)')
   return emit('*',[emit('ease',[a[1],a[2],a[0]]),emit('-',[1,emit('ease',[a[3],a[4],a[0]])])])
  }
  if(op==='point'){
   check(n===2&&a.every(x=>type(x)==='number'),'point(x,y) expects coordinates')
   return new Map([['x',a[0]],['y',a[1]]])
  }
  if(['min','max','sum'].includes(op)&&Array.isArray(a[0])&&n===1){
   // An enclosing column is constant within one scan, even if its
   // values change on the next frame. Compute each reduction once.
   const column=a[0]
   if(!totals.has(column))totals.set(column,new Map())
   const memo=totals.get(column)
   if(!memo.has(op)){
    const outer=record
    if(record&&!column.some(v=>v?.local!==undefined))record=undefined
    try{memo.set(op,emit(op,column))}finally{record=outer}
   }
   return memo.get(op)
  }
  if(op==='light'||op==='disk'||op==='bounds'){
   const [center,radius,color,intensity]=a
   check(center instanceof Map&&center.has('x')&&center.has('y')&&typeof radius==='number'&&radius>0,'Expected a center and positive radius or width')
   if(op==='light')check(n===4&&type(color)==='string'&&type(intensity)==='number','Use light(point,radius,color,intensity)')
   if(op==='bounds')check(n===3&&typeof color==='number'&&color>0,'Use bounds(point,width,height)')
   if(op==='disk')check(n===2,'Use disk(point,radius)')
   return {shape:op,center,radius,color,intensity}
  }
  if(op==='lit'||op==='inside'){
   const [color,p,region]=op==='lit'?a:[null,...a]
   check(p instanceof Map&&p.has('x')&&p.has('y')&&region?.shape,'Expected point and region or light')
   const dx=emit('-',[p.get('x'),region.center.get('x')])
   const dy=emit('-',[p.get('y'),region.center.get('y')])
   const r=region.radius
   if(op==='inside'){
    check(n===2&&region.shape!=='light','Use inside(point,region)')
    if(region.shape==='bounds')return emit('*',[emit('step',[emit('abs',[dx]),r/2]),emit('step',[emit('abs',[dy]),region.color/2])])
    return emit('step',[emit('hypot',[dx,dy]),r])
   }
   check(n===3&&region.shape==='light','Use lit(color,point,light)')
   const distance=emit('hypot',[dx,dy])
   const amount=emit('*',[region.intensity,emit('ease',[r,0,distance])])
   return emit('tint',[color,region.color,amount])
  }
  if(op==='stop'){
   check((n===2||n===3)&&type(a[0])==='number'&&type(a[1])==='string'&&type(a[2]??1)==='number','Use stop(offset,color,opacity)')
   return {stop:a}
  }
  if(['linear','radial'].includes(op)){
   const size=op==='linear'?4:3,id='p'+serial++
   check(a.length>=size+2&&a.slice(size).every(v=>v?.stop)&&a.slice(0,size).every(v=>type(v)==='number'),'Expected gradient geometry and stops')
   const attrs=Object.fromEntries((size===4?['x1','y1','x2','y2']:['cx','cy','r']).map((k,i)=>[k,a[i]]))
   defs.push({tag:op+'Gradient',attrs:{id,...attrs},children:a.slice(size).map(({stop:[offset,color,alpha=1]})=>({tag:'stop',attrs:{offset,'stop-color':color,'stop-opacity':alpha}}))})
   return 'url(#'+id+')'
  }
  check(n>0&&(['min','max','join','sum'].includes(op)||op==='pick'&&n>=2||Object.hasOwn(arity,op)&&arity[op]===n),'Unknown scene operation or arity '+op)
  let kind='number'
  if(op==='tint'){
   check(a.slice(0,2).every(v=>type(v)==='string')&&type(a[2])==='number','Use tint(color,color,amount)')
   kind='string'
  }else if(op==='pick'){
   kind=type(a[1])
   check(type(a[0])==='number'&&['number','string'].includes(kind)&&a.slice(1).every(v=>type(v)===kind),'pick needs an index and matching choices')
  }else if(op==='join'){
   check(a.every(v=>['number','string'].includes(type(v))),'Invalid path')
   kind='string'
  }else{
   check(a.every(v=>type(v)==='number'),op+' needs numbers')
   if(op==='pose')kind='string'
  }
  if(op==='loopSin')a.push(seconds)
  if(a.every(v=>typeof v!=='object')){
   const value=evaluate(op,a)
   check(typeof value==='string'?value.length<=(op==='join'?32768:8192):Number.isFinite(value),'Invalid constant in '+op)
   return value
  }
  check(code.length<(extended?32000:16000),'Scene instruction limit')
  return instruction(op,a,kind)
 }
 function register(row){
  const [key,...fields]=row.args
  const defaults=new Map()
  const params=fields.map(field=>{
   const match=field.match(/^([A-Za-z]\w*)\s*=(?!=)\s*(.+)$/)
   if(match){defaults.set(match[1],match[2]);return match[1]}
   check(!defaults.size,'Place optional parameters last in '+key)
   return field
  })
  check(row.op==='asset'&&!!key&&name.test(key)&&params.every(v=>name.test(v))&&new Set(params).size===params.length&&!assets.has(key),'Invalid or duplicate asset '+key)
  check(!reserved.has(key),'Reserved asset name '+key)
  check(!scope.get(key)?.invoke,'Function and asset name conflict '+key)
  assets.set(key,{...row,params,defaults,functions:[...scope].filter(([,v])=>v?.invoke)})
 }
 function block(rows,env,out,depth=0,numeric=false){
  check(depth<20,'Recursive asset or nesting limit')
  const exports=new Map()
  for(const row of rows){
   if(numeric)check(++sampled<=(extended?40000:8192)&&row.id&&!row.children&&!['drag','observe','load','start','once','poster','stamp','tex','label','mark','circle','rect','roundRect','ellipse','path'].includes(row.op),'Expected bounded sample expressions')
   else check(++work<=(extended?12000:4096),'Scene expansion limit')
   const {id,op,args:a,children}=row
   const value=s=>expression(s,env,emit)
   function bind(v){
    check(id&&(!env.has(id)||depth&&env.get(id)?.invoke&&!exports.has(id)),'Expected a new name, got '+id)
    env.set(id,v);exports.set(id,v)
   }
   try{
    check(op||id,'Expected a call or assignment')
    if(op==='shareGlyphs'&&!env.has(op)){
     check(!depth&&!id&&!a.length&&!program&&!sharedGlyphs,'Use shareGlyphs() once at scene level')
     sharedGlyphs=true
     continue
    }
    if(op==='execute'&&children){
     check(!depth&&id,'Declare a named execution at top level')
     scheduled=true
     bind(require('./scene-execution.cjs')(row,value,check,(expr,regs)=>expression(expr,regs,(op,params)=>{
      check(['+','-','*','/','%','<','>','<=','>=','==','!=','min','max','abs','floor'].includes(op),'Use integer register arithmetic')
      return emit(op,params)
     }),cells=>check((scanCells+=cells)<=40000&&(scanCost+=cells*4)<=600000,'Execution expansion limit')))
     continue
    }
    if(op==='simulate'&&children){
     check(!depth&&id,'Declare a named simulation at top level')
     scheduled=true
     bind(require('./scene-simulation.cjs')(row,value,check,(cells,cost)=>{
      check((scanCells+=cells)<=40000&&(scanCost+=cost)<=600000,'Simulation expansion limit')
     }))
     continue
    }
    if(op==='derive'&&children){
     check(!numeric&&children.length>0&&children.length<=128,'Use 1 to 128 assignments in derive()')
     scheduled=true
     const pending=new Map(),trail=[]
     for(const child of children){
      check(child.id&&!child.children&&child.op!=='function','Expected expression assignments in derive() at '+child.line)
      check(!pending.has(child.id)&&!env.has(child.id),'Duplicate name '+child.id+' at '+child.line)
      pending.set(child.id,child)
     }
     // Reuse expression() for reference discovery, including record fields.
     // Resolve once during compilation. No dependency walker in the SVG.
     const scope={get(key){
      const child=pending.get(key)
      if(!child)return env.get(key)
      check(!trail.includes(key),'Cyclic definition '+[...trail,key].join(' -> ')+' at '+child.line)
      check(trail.length<48,'Too many nested definitions')
      check(++work<=(extended?12000:4096),'Scene expansion limit')
      trail.push(key)
      const result=expression(child.expr,scope,emit)
      trail.pop()
      pending.delete(key)
      env.set(key,result)
      exports.set(key,result)
      return result
     }}
     for(const key of pending.keys())scope.get(key)
     continue
    }
    if(row.graph){
     scheduled=true
     check(!depth&&!a.length&&++machines<=8,'Use up to eight name=machine() blocks at the top level')
     bind(require('./machine-columns.cjs')(row.graph.join(';')))
     continue
    }
    if(op==='function'){
     scheduled=true
     const params=a.map(k=>k.split(/\s*=\s*/)),keys=params.map(p=>p[0])
     const first=params.findIndex(p=>p.length>1),required=first<0?a.length:first
     check(!depth&&id&&a.length<=12&&keys.every(k=>name.test(k))&&new Set(keys).size===a.length,'Define a function with distinct parameters at the top level')
     check(params.slice(required).every(p=>p.length===2&&p[1]),'Place optional parameters last')
     check(!assets.has(id)&&!reserved.has(id),'Reserved function name '+id)
     // Capture earlier bindings, never the loop or asset calling the function.
     const closure=new Map(env)
     bind({params:keys,invoke(values){
      check(values.length>=required&&values.length<=a.length&&keys.slice(0,required).every((_,i)=>i in values),id+' expects '+(required===a.length?'':required+' to ')+a.length+' arguments')
      check(++invocations<=16000&&callDepth<24,'Scene function expansion limit')
      const local=new Map(closure)
      keys.forEach((key,i)=>local.set(key,i in values?values[i]:expression(params[i][1],local,emit)))
      callDepth++
      try{return expression(row.expr,local,emit)}
      catch(e){throw TypeError(id+' (line '+row.line+'): '+e.message)}
      finally{callDepth--}
     }})
     continue
    }
    if(!id&&op==='expect'&&!assets.has(op)){
     check(a.length===2&&/^"[^"\x00-\x1f]{1,160}"$/.test(a[1]),'Use expect(constant condition,"message")')
     const condition=value(a[0])
     check(Number.isFinite(condition),'expect requires a constant condition')
     check(condition!==0,a[1].slice(1,-1))
     continue
    }
    if(op==='when'){
     const condition=value(a[0])
     check(a.length===1&&Number.isFinite(condition),'when requires a constant condition')
     if(condition)block(children,new Map(env),out,depth+1)
     continue
    }
    if(op==='asset'){check(!depth,'Define assets at top level');register(row);continue}
    if(op==='palette'&&!assets.has(op)&&!env.has(op)){
     check(!depth&&id&&!a.length,'Use P=palette() at scene level')
     const {defaults,tokens}=require('./palette.cjs')
     const current=colors??defaults.dark
     const fields=new Map()
     for(const key of tokens){
      check(/^#[a-f0-9]{6}$/i.test(current[key]),'Invalid palette role '+key)
      fields.set(key,current[key])
     }
     usesPalette=true
     bind(fields)
     continue
    }
    if(op==='load'){
     check(!depth,'Load at top level')
     for(const key of a){
      check(Object.hasOwn(library.assets,key),'Unknown asset '+key)
      block(statements(library.assets[key].source),env,out)
     }
     continue
    }
    if(op==='start'){start=Number(a[0]);check(start>=0&&start<=seconds,'Invalid start time');continue}
    if(op==='poster'){poster=Number(a[0]);check(poster>=0&&poster<=seconds,'Invalid poster time');continue}
    if(op==='accelerate'&&!assets.has(op)){
     check(!depth&&!id&&!accelerated&&(!a.length||a.length===1&&a[0]==='worker'),'Use accelerate() or accelerate(worker) once at scene level')
     accelerated=a[0]||true
     continue
    }
    if(op==='frames'&&!id&&!assets.has(op)){
     const n=Number(a[0])
     check(!depth&&!program&&frameCount===undefined&&a.length===1&&Number.isInteger(n)&&n>=2&&n<=900,'Use frames(count) once with 2 to 900 script-free poses')
     frameCount=n
     continue
    }
    if(op==='once'){once=true;continue}
    if(op==='camera'){
     const [yaw,pitch,...base]=a.map(value)
     check(!depth&&!space.camera&&a.length===6&&[yaw,pitch,...base].every(Number.isFinite)&&base[0]>0&&Math.abs(pitch)<=1.57,'Use camera(yaw,pitch,scale,x,y,z)')
     space.camera=[...base,width/2,height/2]
     space.orbit=[controls.push({initial:yaw,lo:-1e6,hi:1e6})-1,controls.push({initial:pitch,lo:-1.57,hi:1.57})-1]
     runtime('camera',space.orbit.map(i=>({r:-1-i,type:'number'})))
     continue
    }
    if(op==='solve'){
     const [x,y,z,start,end,n]=a.slice(3).map(value)
     check(!record&&id&&a.length===9&&Number.isInteger(n)&&n>0&&(budget+=n)<=24000,'Expected bounded solve(dx,dy,dz,x,y,z,start,end,steps)')
     const solution=require('./ode.cjs').solve(a.slice(0,3),[x,y,z],start,end,n)
     check(solution.stepsCompleted===n,'Incomplete trajectory')
     bind({path:space.paths.push({points:solution.points,start,step:(end-start)/n})-1});continue
    }
    if(op==='series'||op==='mesh'||op==='particles'||op==='links3'){
     check(space.camera&&!numeric,'Declare camera before spatial layers')
     let layer
     const values=a.map(value)
     if(op==='links3'){
      const [x,y,z,r,role,from,to,width,color,...palette]=values
      const valid=c=>typeof c==='string'&&/^(#[0-9a-f]{6}|url\(#p[0-9]+\))$/i.test(c)
      check(Array.isArray(x)&&x.length>0&&x.length<=512&&[x,y,z,r,role].every(v=>Array.isArray(v)&&v.length===x.length&&v.every(Number.isFinite))&&r.every(v=>v>0&&v<=256),'Expected equal constant coordinate, radius and role columns')
      check(palette.length&&palette.length<=32&&palette.every(valid)&&valid(color)&&role.every(i=>Number.isInteger(i)&&i>=0&&i<palette.length),'Invalid links3 palette or role')
      check(Array.isArray(from)&&Array.isArray(to)&&from.length===to.length&&[from,to].every(v=>v.every(i=>Number.isInteger(i)&&i>=0&&i<x.length))&&from.every((v,i)=>v!==to[i])&&Number.isFinite(width)&&width>0&&width<=128,'Invalid links3 edges or width')
      check((budget+=x.length+12*from.length)<=40000,'Scene layer limit')
      layer={links:true,x,y,z,r,role,from,to,width,color,palette,gain:1}
      scheduled=true
     }else if(op==='particles'){
      const [x,y,h,rate,weight,gain,radius,color]=values
      check(values.length===8&&Array.isArray(x)&&x.length>0&&[x,y,h,rate,weight].every(col=>Array.isArray(col)&&col.length===x.length&&col.every(Number.isFinite))&&weight.every(w=>w>=0&&w<=1)&&type(gain)==='number'&&Number.isFinite(radius)&&radius>0&&radius<=64&&/^#[a-f0-9]{6}$/i.test(color),'Expected particles(X,Y,Z,rates,weights,phase,radius,color) with equal constant columns and weights in [0,1]')
      check((budget+=x.length*3)<=40000,'Scene layer limit')
      layer={particles:true,x,y,h,rate,weight,gain,radius,color}
      scheduled=true
     }else if(op==='series'){
      const [path,first,last,stride,...style]=values
      check(space.paths[path?.path]&&[first,last,stride].every(Number.isInteger)&&first>=0&&first<last&&last<space.paths[path.path].points.length&&stride>0&&stride<=256&&style.length===11&&style.every(Number.isFinite)&&style[2]>style[1],'Invalid series range or palette')
      check((budget+=last-first)<=40000,'Scene layer limit')
      layer={path:path.path,first,last,stride,style,gain:1}
     }else{
      const [x,y,h,u,v,gain,...style]=values
      check([x,y,h,u,v].every(col=>Array.isArray(col)&&col.every(Number.isFinite))&&u.length>1&&v.length>1&&[x,y,h].every(col=>col.length===u.length*v.length)&&type(gain)==='number','Expected rectangular mesh(x,y,z,columnStyles,rowStyles,gain,...)')
      const world=style.length===16&&style[15]===1
      if(world){style.pop();scheduled=true}
      check(style.length===15&&style.slice(0,13).every(Number.isFinite)&&style[3]>0&&style.slice(13).every(c=>typeof c==='string'&&/^#[a-f0-9]{6}$/i.test(c)),'Invalid mesh light or palette')
      check((budget+=x.length*8)<=40000,'Scene layer limit')
      layer={x,y,h,cols:u.length,u,v,gain,style,...world?{world:true}:{}}
     }
     out.push({layer:space.layers.push(layer)-1});continue
    }
    if(op==='follow'&&!assets.has(op)){
     const follow=controls.findIndex(c=>c.id===a[0])
     const [omega,ratio]=a.slice(1).map(value)
     check(!depth&&a.length===3&&follow>=0&&Number.isFinite(omega)&&omega>0&&omega<=100&&ratio>=.01&&ratio<=1,
      'Use follow(control,angularFrequency,dampingRatio) with frequency in (0,100] and damping ratio in [.01,1]')
     scheduled=true
     controls.push({follow,omega,ratio,initial:controls[follow].initial})
     bind({r:-controls.length,type:'number'});continue
    }
    if(op==='drag'||op==='input'||op==='choice'&&id&&!env.has(op)&&!assets.has(op)){
     if(op==='input')check(program,'Use input in a program or drag in a scene')
     if(a.some(x=>!Number.isFinite(Number(x))))scheduled=true
     check(!depth,'Declare controls at top level')
     const [initial,lo,hi]=a.map(v=>v.trim()&&Number.isFinite(Number(v))?Number(v):value(v))
     check(a.length===3&&[initial,lo,hi].every(Number.isFinite)&&lo<=initial&&initial<=hi&&lo<hi,'Use '+op+'(initial,min,max)')
     if(op==='choice'){
      check([initial,lo,hi].every(Number.isSafeInteger),'Use integer choice(initial,min,max)')
      scheduled=true
      controls.push({id,initial,lo,hi,discrete:true,choice:true})
     }else controls.push({id,initial,lo,hi})
     bind({r:-controls.length,type:'number'});continue
    }
    if(op==='scan'){
     scheduled=true
     bind(require('./scene-series.cjs')(row,env,{type:v=>isPoint(v)?'point':type(v),check,read:(expr,local)=>expression(expr,local,emit),
      spend:(n,cost)=>check((scanCells+=n)<=40000&&(scanCost+=cost)<=600000,'Scan expansion limit'),
      step:(compile,build)=>{record=compile;try{build()}finally{record=null}},
      store:(captures,plan)=>{
       const inst=['scan',captures,plan]
       if(!captures.length){
        const vm=require('./scene-kernel.cjs')([inst],[],tables.length?require('./scene-tracks.cjs').measured(evaluate,tables):evaluate)
        vm.run(0)
        return i=>vm.regs[1][i]
       }
       check(code.length<16000,'Scene instruction limit')
       const r=code.push(inst)
       return cell=>({r,cell,type:'number'})
      }}))
     continue
    }
    if(op==='each'||op==='samples'){
     const [index,count]=a,n=value(count)
     const limit=op==='samples'?(extended?4096:1024):256
     check(name.test(index)&&Number.isInteger(n)&&n>=1&&n<=limit,'Use '+op+'(i,count) with 1 to '+limit+' entries')
     if(op==='samples')check(id,'samples requires a binding')
     const columns=new Map()
     for(let i=0;i<n;i++){
      const local=new Map(env);local.set(index,i)
      for(const [key,v] of block(children,local,out,depth+1,op==='samples')){
       if(!columns.has(key))columns.set(key,[])
       columns.get(key).push(v)
      }
     }
     if(id)bind(columns)
     continue
    }
    if(assets.has(op)){
     const def=assets.get(op),{params,defaults}=def
     let names
     const positional=a.map((arg,i)=>{
      const pair=arg.match(/^([A-Za-z]\w*)\s*=(?!=)\s*(.+)$/)
      if(!pair)return arg
      names??=[]
      names[i]=pair[1]
      return pair[2]
     })
     const supplied=suppliedArgs(op,params,positional,names)
     check(supplied.length<=params.length,op+' expects '+params.join(', '))
     const local=new Map([['duration',seconds],['t',scope.get('t')],['pi',Math.PI],['none','none']])
     for(const [key,fn] of def.functions)local.set(key,fn)
     for(const [i,p] of params.entries()){
      const arg=supplied[i]??defaults.get(p)
      check(arg!==undefined,op+' expects '+params.join(', ')+'. Missing '+p)
      local.set(p,/^".+"$/.test(arg)?{tex:arg.slice(1,-1)}:expression(arg,i in supplied?env:local,emit))
     }
     const fields=block(def.children,local,out,depth+1,numeric)
     if(id){
      bind(fields)
      if(!depth)for(const [k,v] of fields)if(isPoint(v))anchors[id+'.'+k]=[v.get('x'),v.get('y')]
     }
     continue
    }
    if(op==='observe'){
     check(name.test(a[0])&&a.length===2,'Use observe(name,value)')
     const v=value(a[1])
     if(isPoint(v)){
      check(!Object.hasOwn(signals,a[0]),'Repeated observation '+a[0])
      signals[a[0]]=pair(v)
      continue
     }
     if(program&&Array.isArray(v))check((returned+=v.length)<=16384&&v.every(x=>type(x)==='number'),'Expected a bounded numeric result column')
     else check(['number','string'].includes(type(v)),'Observe a scalar')
     if(program)check(!Object.hasOwn(signals,a[0]),'Repeated observation '+a[0])
     signals[a[0]]=v;continue
    }
    if(id&&children&&['onHover','onDrag'].includes(op)){
     check(!program&&!numeric&&children.length&&controls.length<256,'Use a bounded interaction block in a scene')
     scheduled=actions=true
     const index=controls.length,key=op==='onHover'?'data-hover':'data-held'
     controls.push({initial:0,lo:0,hi:1,discrete:true})
     bind({r:-1-index,type:'number'})
     const target={tag:'g',attrs:{[key]:index},children:[]}
     out.push(target)
     block(children,new Map(env),target.children,depth+1)
     continue
    }
    if(id&&!['mask','clip','marker','symbol'].includes(op)){bind(value(row.expr));continue}
    const node=(tag,attrs,where=out)=>{
     check(Object.values(attrs).every(v=>['number','string'].includes(type(v))),'Expected a scalar attribute on '+tag)
     const item={tag,attrs,children:[]};where.push(item);return item
    }
    const group=attrs=>block(children,new Map(env),node('g',attrs).children,depth+1)
    function pose(args){
     const values=args.map(value)
     if(!isPoint(values[3]))return emit('pose',values)
     const [x,y,angle,scale]=values
     return emit('join',[emit('pose',[x,y,angle,1]),'scale(',...pair(scale),')'])
    }
    if(op==='symbol'){
     const key='p'+serial++
     block(children,new Map(env),node('g',{id:key},defs).children,depth+1)
     bind({symbol:key})
    }else if(op==='stamp'){
     const target=value(a[0])
     check(target?.symbol&&a.length===6,'Use stamp(symbol,x,y,angle,scale,opacity)')
     node('use',{href:'#'+target.symbol,transform:pose(a.slice(1,5)),opacity:value(a[5])})
    }else if(op==='marker'){
     check(a.length===4,'Use marker(width,height,refX,refY)')
     const key='p'+serial++
     resources.set('url(#'+key+')',op)
     bind('url(#'+key+')')
     const [markerWidth,markerHeight,refX,refY]=a.map(value)
     block(children,new Map(env),node('marker',{id:key,orient:'auto',markerUnits:'userSpaceOnUse',markerWidth,markerHeight,refX,refY},defs).children,depth+1)
    }else if(op==='stroke'){
     check(['round','butt','square'].includes(a[0])&&['round','bevel','miter'].includes(a[1]),'Use stroke(cap,join[,endMarker])')
     if(a[2])check(resources.get(value(a[2]))==='marker','Use a marker as the third stroke argument')
     group({'stroke-linecap':a[0],'stroke-linejoin':a[1],...a[2]?{'marker-end':value(a[2])}:{}})
    }else if(op==='effect'){
     check(!id&&a.length===1&&/^[a-z][a-z0-9-]{0,31}$/.test(a[0]),'Use effect(name) with a lowercase identifier')
     group({'data-effect':a[0],'pointer-events':'none'})
    }else if(op==='cache'){
     const box=a.map(value)
     check(box.length===4&&box.every(Number.isFinite)&&box[2]>0&&box[3]>0,'Use cache(x,y,width,height) around a fixed layer')
     group({'data-cache':box.join(' ')})
    }else if(op==='soften'){
     const sigma=value(a[0])
     check(a.length===1&&Number.isFinite(sigma)&&sigma>0&&sigma<=64,'Use soften(radius) with radius in (0,64]')
     check(defs.filter(v=>v.tag==='filter').length<16,'Too many texture layers')
     const key='p'+serial++
     const effects=node('filter',{id:key,x:'-50%',y:'-50%',width:'200%',height:'200%'},defs).children
     node('feGaussianBlur',{stdDeviation:sigma},effects)
     group({filter:'url(#'+key+')'})
    }else if(op==='texture'){
     const [fx,fy,octaves,seed,warp,threshold,contrast]=a.map(value)
     check((a.length===5||a.length===7)&&[fx,fy].every(v=>v>0&&v<=2&&Number.isFinite(v))&&Number.isInteger(octaves)&&octaves>=1&&octaves<=6&&Number.isSafeInteger(seed)&&Math.abs(seed)<=65535&&Number.isFinite(warp)&&Math.abs(warp)<=256&&(a.length===5||Number.isFinite(threshold)&&threshold>=0&&threshold<=1&&Number.isFinite(contrast)&&contrast>0&&contrast<=128),'Use texture(fx,fy,octaves,seed,warp[,threshold,contrast])')
     check(defs.filter(v=>v.tag==='filter').length<16,'Too many texture layers')
     const key='p'+serial++
     const fxNodes=node('filter',{id:key,x:'-25%',y:'-25%',width:'150%',height:'150%','color-interpolation-filters':'sRGB'},defs).children
     node('feTurbulence',{type:'fractalNoise',baseFrequency:fx+' '+fy,numOctaves:octaves,seed,result:'noise'},fxNodes)
     node('feDisplacementMap',{in:'SourceGraphic',in2:'noise',scale:warp,xChannelSelector:'R',yChannelSelector:'G',result:'warped'},fxNodes)
     if(a.length===7){
      node('feColorMatrix',{in:'noise',type:'matrix',values:'0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 '+contrast+' 0 '+(-threshold*contrast),result:'density'},fxNodes)
      node('feComposite',{in:'warped',in2:'density',operator:'in'},fxNodes)
     }
     group({filter:'url(#'+key+')'})
    }else if(op==='crop'){
     check(a.length===1&&resources.get(value(a[0]))==='clip','Use crop(clip). A mask belongs in group')
     group({'clip-path':value(a[0])})
    }else if(op==='mask'||op==='clip'){
     const key='p'+serial++
     resources.set('url(#'+key+')',op)
     bind('url(#'+key+')')
     block(children,new Map(env),node(op==='mask'?'mask':'clipPath',{id:key},defs).children,depth+1)
    }else if(op==='group'){
     check(a.length===5||a.length===6,'Use group(x,y,angle,scale,opacity[,mask])')
     if(a[5])check(resources.get(value(a[5]))==='mask','Use a mask as the sixth group argument or crop(clip)')
     group({transform:pose(a.slice(0,4)),opacity:value(a[4]),...a[5]?{mask:value(a[5])}:{}})
    }else if(op==='scrub'){
     const span=value(a[1])
     check(a.length===2&&['x','y'].includes(a[0])&&Number.isFinite(span)&&span!==0,'Use scrub(axis,signedTravel)')
     cyclic=true
     group({'data-span':span,'data-axis':a[0],cursor:a[0]==='x'?'ew-resize':'ns-resize'})
    }else if(op==='dash'){
     const parts=a.map(value)
     check(parts.length&&parts.every(v=>Number.isFinite(v)&&v>0),'Invalid dash pattern')
     group({'stroke-dasharray':parts.join(' ')})
    }else if(op==='onClick'){
     const special=['undo','reset'].includes(a[0])&&a.length===2
     const target=env.get(a[0]),index=-1-target?.r
     check(!program&&children.length&&(special||controls[index]?.choice&&a.length===3),'Use onClick(choice,next,"label"), onClick(undo,"label") or onClick(reset,"label") around artwork')
     const token=a.at(-1),label=env.get(token)?.tex!==undefined?JSON.stringify(env.get(token).tex):token
     check(/^"[^"<>&\\\x00-\x1f]{1,80}"$/.test(label),'Use a short plain button label')
     const attrs={'data-action':special?a[0]:index,cursor:'pointer'}
     if(!special){
      const next=value(a[1]),{lo,hi}=controls[index]
      check(type(next)==='number'&&(typeof next!=='number'||Number.isSafeInteger(next)&&next>=lo&&next<=hi),'Expected an integer within the choice range')
      attrs['data-next']=next
     }
     actions=scheduled=true
     group({...attrs,tabindex:0,role:'button','aria-label':label.slice(1,-1)})
    }else if(op==='handle'){
     const control=controls.findIndex(c=>c.id===a[0])
     if(a.length===4&&['along','between','steps'].includes(a[1])){
      check(control>=0,'Use handle(name,along,start,unitEnd)')
      const origin=value(a[2]),target=value(a[3])
      check(isPoint(origin)&&isPoint(target),'Expected two points for a directional handle')
      const d=emit('-',[target,origin])
      check(d.get('x')!==0||d.get('y')!==0,'Expected a nonzero direction for a directional handle')
      scheduled=true
      linearHandle=true
      const axis=a[1],c=controls[control]
      if(axis==='steps'){
       check([c.initial,c.lo,c.hi].every(Number.isSafeInteger),'Use integer values for a steps handle')
       c.discrete=true
      }
      group({'data-control':control,'data-axis':axis,'data-dx':d.get('x'),'data-dy':d.get('y'),
       ...axis==='along'?{}:{'data-ox':origin.get('x'),'data-oy':origin.get('y')},cursor:axis==='steps'?'pointer':'grab'})
      continue
     }
     if(a.length>=5){
      const other=controls.findIndex(c=>c.id===a[1]),region=a.slice(2).map(value)
      check(control>=0&&other>=0&&other!==control&&region.length<=4&&region.every(Number.isFinite)&&region[2]>0&&Math.hypot(controls[control].initial-region[0],controls[other].initial-region[1])<=region[2],'Expected handle(xDrag,yDrag,cx,cy,radius[,gap])')
      extended=true
      Object.assign(controls[control],{region,other})
      group({'data-control':control+','+other,cursor:'grab',tabindex:0,role:'button','aria-label':a[0]+' '+a[1]})
      continue
     }
     if(a.length>=3){
      const axis=a[1],angular=axis==='angle',center=angular?value(a[2]):null
      const gain=a.length===(angular?4:3)?value(a.at(-1)):1
      check(control>=0&&(angular?a.length<=4&&isPoint(center)&&pair(center).every(Number.isFinite):a.length===3&&['x','y'].includes(axis))&&Number.isFinite(gain)&&gain!==0,'Use handle(name,x or y,gain) or handle(name,angle,fixedPoint[,gain])')
      scheduled=true
      linearHandle=true
      group({'data-control':control,'data-axis':axis,'data-gain':gain,...angular?{'data-ox':center.get('x'),'data-oy':center.get('y')}:{},cursor:angular?'grab':axis==='x'?'ew-resize':'ns-resize'})
      continue
     }
     check(control>=0&&a.length===2&&['x','y'].includes(a[1]),'Use handle(dragName,x or y)')
     group({'data-control':control,'data-axis':a[1],cursor:a[1]==='x'?'ew-resize':'ns-resize'})
    }else if(op==='texCase'){
     check(a.length>=6&&a.length<=36,'Use texCase(index,point,size,color,"first","second",...) with 2 to 32 cases')
     const index=value(a[0]),at=value(a[1]),size=value(a[2]),color=value(a[3]),labels=a.slice(4)
     check(type(index)==='number'&&isPoint(at)&&type(size)==='number'&&type(color)==='string','Invalid texCase anchor or style')
     scheduled=true
     const selected=typeof index==='number'?index:instruction('index',[index,index,labels.length])
     check(typeof index!=='number'||Number.isInteger(index)&&index>=0&&index<labels.length,'Invalid texCase index')
     const group=node('g',{transform:emit('pose',[...pair(at),0,emit('/',[size,1000])]),color})
     labels.forEach((s,j)=>{
      check(/^".+"$/.test(s),'Use quoted TeX cases')
      const glyph=require('./typeset.cjs')(s.slice(1,-1)).body
      if(sharedGlyphs&&typeof selected==='number'&&selected!==j)return
      const draw=node('g',{opacity:emit('==',[selected,j])},group.children)
      draw.glyph=glyph
     })
    }else if(op==='tex'){
     const token=a[0]
     const raw=/^".+"$/.test(token)?token.slice(1,-1):env.get(token)?.tex
     const v=raw===undefined?value(token):null
     const label=raw??(Number.isFinite(v)?String(v):null)
     check([4,5].includes(a.length)&&label,'Use tex("expression",point,size,color) or tex("expression",x,y,size,color)')
     const at=a.length===4?value(a[1]):emit('point',[value(a[1]),value(a[2])])
     check(at instanceof Map&&at.has('x')&&at.has('y'),'Expected a TeX anchor point')
     const scale=emit('/',[value(a.at(-2)),1000])
     const el=node('g',{transform:emit('pose',[at.get('x'),at.get('y'),0,scale]),color:value(a.at(-1))})
     el.glyph=require('./typeset.cjs')(label).body
    }else if(op==='label'||op==='mark'){
     check(a.length===5&&/^[A-Za-z0-9_+^-]{1,32}$/.test(a[0]),'Use label(symbol,x,y,size,color)')
     const glyphs=op==='mark'?library.marks:library.labels
     const chemical=Object.hasOwn(glyphs,a[0])
     check(op!=='mark'||chemical,'Unknown typeset mark '+a[0])
     const scale=emit('/',[value(a[3]),chemical?1000:23])
     const el=node('g',{transform:emit('pose',[value(a[1]),value(a[2]),0,scale]),color:value(a[4])})
     el.glyph=chemical?glyphs[a[0]]:require('./model-mark-type.cjs')(a[0],serial++)
    }else{
     const geometry={circle:['cx','cy','r'],ellipse:['cx','cy','rx','ry'],rect:['x','y','width','height']}
     let tag=op,attrs={},rest
     if(op==='roundRect'){
      tag='rect'
      geometry.roundRect=['x','y','width','height','rx']
     }
     if(op==='path'){
      const d=[]
      for(const cmd of a.slice(4)){
       const slice=cmd.match(/^slice[(](.*)[)]$/)
       if(slice){
        const [p,l,h]=args(slice[1]).map(value)
        check(space.camera&&space.paths[p?.path]&&[l,h].every(x=>type(x)==='number'),'Use slice(solution,start,end) after camera')
        d.push(runtime('slice',[p.path,l,h],'string'));continue
       }
       const trace=cmd.match(/^(trace|reverse)\((.*)\)$/)
       if(trace){
        const argsList=args(trace[2]).map(value)
        const arr=isPoint(argsList[0]?.[0])?[...coordinates(argsList[0]),...argsList.slice(1)]:argsList
        const [xs,ys]=arr
        check((arr.length===2||arr.length===3&&arr[2].length===xs.length)&&arr.every(v=>Array.isArray(v)&&v.every(k=>type(k)==='number'))&&xs.length===ys.length,'Expected paired numeric columns')
        check(d.length+3*xs.length<=8192,'Path sample limit')
        if(arr.length===2&&contiguous(xs)&&contiguous(ys)&&xs[0].r===ys[0].r){
         d.push(instruction('polyline',[{r:xs[0].r},xs[0].cell,ys[0].cell,xs.length,Number(trace[1]==='reverse'),Number(!d.length)],'string'))
         continue
        }
        for(let i=0;i<xs.length;i++){
         const j=trace[1]==='reverse'?xs.length-1-i:i
         if(arr.length===3){
          const prev=j+(trace[1]==='reverse'?1:-1)
          d.push(runtime('pen',[xs[j],ys[j],arr[2][j],arr[2][prev]??0],'string'));continue
         }
         d.push(d.length?'L':'M',xs[j],ys[j])
        }
        continue
       }
       const m=cmd.match(/^([MLlCQAZ])\((.*)\)$/)
       check(m,'Expected path commands M,L,l,C,Q,A,Z')
       const coords=m[2]?args(m[2]).map(value).flatMap(pair):[]
       check(coords.length==={M:2,L:2,l:2,C:6,Q:4,A:7,Z:0}[m[1]]&&coords.every(v=>type(v)==='number'),'Invalid path coordinates')
       d.push(m[1],...coords)
      }
      check(d[0]==='M'||d[0]?.type==='string','Start a path with M')
      attrs.d=emit('join',d);rest=a.slice(0,4).map(value)
     }else{
      check(Object.hasOwn(geometry,op),'Unknown scene instruction '+op)
      const keys=geometry[op]
      const values=pair(value(a[0])).concat(a.slice(1,keys.length).map(value))
      keys.forEach((k,i)=>attrs[k]=values[i])
      check(keys.every(k=>type(attrs[k])==='number'),'Expected numeric coordinates on '+tag)
      rest=values.slice(keys.length).concat(a.slice(keys.length).map(value))
     }
     check(rest.length>=1&&rest.length<=4,'Expected fill[,stroke,width,opacity]')
     const [fill,stroke='none',width=0,opacity=1]=rest
     check(type(fill)==='string'&&type(stroke)==='string'&&type(width)==='number'&&type(opacity)==='number','Invalid paint')
     node(tag,{...attrs,fill,stroke,'stroke-width':width,opacity})
    }
   }catch(e){throw TypeError('Scene line '+row.line+': '+e.message)}
  }
  return exports
 }
 try{block(rows,scope,root)}catch(error){
  if(!scheduled&&refold)return parse(source,allowProgram,true,colors)
  throw error
 }
 if(!scheduled&&refold)return parse(source,allowProgram,true,colors)
 if(program)check(!root.length&&!defs.length&&Object.keys(signals).length,'A program returns observations without artwork')
 // Preserve the original paint order, dynamic color and transforms on each instance.
 if(sharedGlyphs){
  const copies=new Map()
  function collect(nodes){
   for(const node of nodes){
    if(node.glyph){
     if(!copies.has(node.glyph))copies.set(node.glyph,[])
     copies.get(node.glyph).push(node)
    }
    if(node.children)collect(node.children)
   }
  }
  collect(root);collect(defs)
  for(const [glyph,nodes] of copies){
   if(nodes.length<2||glyph.length*(nodes.length-1)<80+48*nodes.length)continue
   const id='p'+serial++
   defs.push({tag:'g',attrs:{id},glyph,children:[]})
   for(const node of nodes){
    delete node.glyph
    node.children.unshift({tag:'use',attrs:{href:'#'+id,opacity:1},children:[]})
   }
  }
 }
 check(!actions||(!extended&&!cyclic&&!controls.some(c=>c.follow!==undefined)),'Click actions require planar controls without scrub or follow')
 const cameraHandles=linearHandle&&space.camera&&!space.layers.length&&!controls.some(c=>c.region)
 check(!controls.some(c=>c.follow!==undefined)||(!extended&&!controls.some(c=>c.region)),'Use follow with planar scalar handles')
 check(!linearHandle||!extended||cameraHandles,'Scaled and angular handles require a planar scene or projected points without mesh layers or paired controls')
 check(!cyclic||(!controls.length&&!once&&!extended),'scrub requires a looping scene without scalar handles')
 return {spec:{...usesPalette&&!colors?{paletteSource:source}:{},...actions?{actions:true}:{},...accelerated?{accelerated}: {},...frameCount?{frameCount}:{},...cameraHandles?{cameraHandles:true}:{},...scheduled?{scheduled:true}:{},...extended?{space}:{},tables,cyclic,kind:'scene',width,height,seconds,root,defs,code,controls,anchors,signals,poster,start,once},seconds}
}
function composeScene(main,libraries){
 check(typeof main==='string'&&Array.isArray(libraries)&&libraries.every(s=>typeof s==='string'),'Expected source and an array of library sources')
 const header=/^\s*((?:scene|program)\([^;\n]*?\))\s*(?:;|\n)/.exec(main)
 check(header,'Begin with a scene or program declaration on its own line')
 const source=[header[1],...libraries.map(s=>s.trim()),main.slice(header[0].length)].join('\n')
 check(source.length<=8192,'Bundled source exceeds 8192 characters')
 for(const lib of libraries){
  const defs=statements(lib)
  check(defs.length&&defs.every(r=>['asset','function'].includes(r.op)),'Libraries may contain only asset and function declarations')
 }
 parse(source,true)
 return source
}
// Reuse the parser's statement boundaries, including quoted semicolons.
// Editing one machine must leave comments and all other blocks untouched.
function separatorsOf(source){
 check(source.length<=8192,'Expected a source of at most 8192 characters')
 const mask=source.replace(/"(?:[^"\\\r\n]|\\.)*"/g,token=>' '.repeat(token.length))
 return [...mask.matchAll(/[;\n]/g)]
}
function statementSpan(source,line){
 const separators=separatorsOf(source)
 if(!Number.isInteger(line)||line<1||line>separators.length+1)return
 const offset=line===1?0:separators[line-2].index+1
 const raw=source.slice(offset,separators[line-1]?.index??source.length)
 const text=raw.trim()
 if(!text||text.startsWith('//'))return
 const start=offset+raw.length-raw.trimStart().length
 return {start,end:start+text.length}
}
function authored(source){
 const separators=separatorsOf(source)
 return statements(source).map(row=>({
  ...row,start:row.line===1?0:separators[row.line-2].index+1,end:separators[row.line-1]?.index??source.length,
  ...(row.graph?{bodyEnd:separators[row.endLine-2].index}:{})
 }))
}
function machineBlock(source,id){
 const rows=authored(source).filter(r=>r.graph&&(id===undefined||id===r.id))
 check(rows.length===1,id===undefined?'Expected one machine block. Choose a machine by name.':'Expected one machine named '+id)
 const [{end,bodyEnd,graph}]=rows
 return {source:'graph();'+graph.join(';'),start:end+1,end:bodyEnd}
}
function formatScene(source){
 check(typeof source==='string'&&source.length<=8192,'Expected a scene or program of at most 8192 characters')
 const lines=[]
 statements(source,line=>lines.push(line))
 const formatted=lines.join('\n')+'\n'
 check(formatted.length<=8192,'Formatted source exceeds 8192 characters')
 parse(formatted,true)
 return formatted
}
// The drawing parser runs before a theme is selected. Resolve palette fields
// in the same lexical scope as other scene constants, including tints and
// gradient stops. No palette lookup or source parser enters the SVG player.
const renderScene=require('./scene-renderer.cjs')
function renderer(spec,design){
 const colors=design?.palette?.[design.theme]
 if(spec.paletteSource&&colors)spec=parse(spec.paletteSource,false,false,colors).spec
 return renderScene(spec,design)
}
module.exports={parse,formatScene,authored,statementSpan,machineBlock,composeScene,renderer,listAssets:()=>Object.entries(library.assets).map(([name,{source,...meta}])=>({name,...meta}))}
