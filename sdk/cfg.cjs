'use strict'

function readGrammar(source) {
 const {graphCommands,readArgs}=require('./graph.cjs')
 const commands=graphCommands(source).map(command=>{
  const match=/^(\w+)\s*\((.*)\)$/.exec(command)
  if(!match)throw SyntaxError('Invalid grammar statement: '+command)
  return [match[1],...readArgs(match[2])]
 })
 const [kind,...args]=commands.pop()||[]
 const parse=['parse','parseTokens','bottomUp'].includes(kind)
 if(![ 'firstFollow','directors','useful','cnf','leftFactor','removeLeftRecursion',
       'parse','parseTokens','predict','cyk','bottomUp','regular','slr' ].includes(kind))
  throw SyntaxError('End with a grammar operation')
 const input=parse||['predict','cyk','bottomUp','regular','slr'].includes(kind)
 if(input ? args.length!==1&&!(parse&&args.length===2) : args.length)
  throw SyntaxError('Use '+kind+'('+(input?'"word"':'')+')')
 const choice=Number(args[1]??1)
 if(!Number.isSafeInteger(choice)||choice<1)throw RangeError('Choose a positive parse index')
 function quoted(token){
  if(!token.startsWith('"'))throw SyntaxError('Quote grammar alternatives and input words')
  const s=JSON.parse(token)
  if(/[\u0000-\u001f\u007f-\u009f\ud800-\udfff\ufffe\uffff]/u.test(s))
   throw SyntaxError('Use printable grammar tokens')
  return s
 }
 const raw=input?quoted(args[0]):'', rules=new Map()
 let spaced=kind==='parseTokens'||/\s/.test(raw)
 for(const [op,lhs,...alternatives] of commands){
  if(op!=='rule'||!lhs||!/^\p{L}[\p{L}\p{N}_']{0,15}$/u.test(lhs)||lhs.includes('ε')||!alternatives.length)
   throw SyntaxError('Use rule(Name,"alternative",...) with names up to 16 characters')
  if(rules.has(lhs))throw SyntaxError('Use one rule per nonterminal: '+lhs)
  const bodies=alternatives.map(quoted)
  if(lhs.length>1||bodies.some(s=>/\s/.test(s)))spaced=true
  rules.set(lhs,bodies)
 }
 if(!rules.size)throw SyntaxError('Declare a rule before '+kind)
 function tokens(s,limit){
  s=s.trim()
  if(!s||s==='ε')return []
  if(s.includes('ε')||s.includes('$'))throw SyntaxError('Use ε alone for empty and omit the reserved $ marker')
  const result=spaced?s.split(/\s+/):[...s]
  if(result.length>limit)throw RangeError('Use at most '+limit+' symbols per '+(limit===8?'alternative':'word'))
  if(result.some(t=>[...t].length>16))throw RangeError('Use at most 16 characters per token')
  return result
 }
 const names=[...rules.keys()],productions=[]
 for(const [lhs,bodies] of rules){
  const seen=new Set()
  for(const body of bodies){
   const rhs=tokens(body,8)
   for(const t of rhs)if(/^[A-Z]$/.test(t)&&!rules.has(t))throw SyntaxError('Missing rule for '+t)
   const text=display(lhs,rhs)
   if(seen.has(text))throw SyntaxError('Duplicate alternative: '+text)
   seen.add(text)
   if(productions.length===32)throw RangeError('Use at most 32 productions')
   productions.push({id:productions.length+1,lhs,rhs,text})
  }
 }
 return {kind,start:names[0],names,productions,word:tokens(raw,20),choice,spaced}
}

function display(lhs,rhs){return lhs+' → '+(rhs.join(' ')||'ε')}

// FIRST includes ε precisely when the entire sequence can disappear.
function firstOf(seq,table){
 const result=new Set()
 for(const t of seq){
  const row=table.get(t)
  if(!row)return result.add(t)
  for(const x of row.first)if(x!=='ε')result.add(x)
  if(!row.first.has('ε'))return result
 }
 return result.add('ε')
}

function lookahead(data){
 const {names,start,productions}=data
 const table=new Map(names.map(name=>[name,{first:new Set(),follow:new Set()}]))
 table.get(start).follow.add('$')
 const iterations=[],reasons=[[]]
 // Each synchronous round reads the previous snapshot, including FOLLOW.
 for(;;){
  iterations.push(names.map(name=>{
   const {first,follow}=table.get(name)
   return {name,nullable:first.has('ε'),first:[...first].sort(),follow:[...follow].sort()}
  }))
  const changes=[]
  function add(name,set,value,rule){changes.push({name,set,value,rule})}
  for(const {lhs,rhs,id} of productions){
   for(const x of firstOf(rhs,table))add(lhs,'first',x,id)
   rhs.forEach((name,i)=>{
    if(!table.has(name))return
    const suffix=firstOf(rhs.slice(i+1),table)
    for(const x of suffix)if(x!=='ε')add(name,'follow',x,id)
    if(suffix.has('ε'))for(const x of table.get(lhs).follow)add(name,'follow',x,id)
   })
  }
  const fresh=changes.filter(({name,set,value})=>{
   const dest=table.get(name)[set]
   if(dest.has(value))return false
   dest.add(value)
   return true
  })
  if(!fresh.length)break
  reasons.push(fresh)
 }
 for(const p of productions){
  const directors=firstOf(p.rhs,table)
  if(directors.delete('ε'))for(const x of table.get(p.lhs).follow)directors.add(x)
  p.directors=[...directors].sort()
 }
 for(const p of productions)p.conflicts=p.directors.filter(x=>
  productions.some(q=>q!==p&&q.lhs===p.lhs&&q.directors.includes(x)))
 data.ll1=productions.every(p=>!p.conflicts.length)
 data.symbols=iterations.at(-1).map(s=>({...s}))
 Object.assign(data,{iterations,reasons})
}

function useful({productions,names,start,symbols}){
 const productive=new Set(),reachable=new Set()
 const generates=p=>p.rhs.every(t=>!names.includes(t)||productive.has(t))
 function close(set,pass){
  let n
  do {n=set.size;pass()}while(n!==set.size)
 }
 close(productive,()=>{
  for(const p of productions)if(generates(p))productive.add(p.lhs)
 })
 // Paths through non-generating productions cannot witness usefulness.
 if(productive.has(start))reachable.add(start)
 close(reachable,()=>{
  for(const p of productions)if(reachable.has(p.lhs)&&generates(p)){
   for(const t of p.rhs)if(names.includes(t))reachable.add(t)
  }
 })
 for(const p of productions)p.useful=reachable.has(p.lhs)&&generates(p)
 for(const s of symbols){
  s.productive=productive.has(s.name)
  s.reachable=reachable.has(s.name)
  s.useful=s.productive&&s.reachable
 }
}

function predict({productions,names,word,start}){
 const stack=[start],input=[...word],steps=[]
 function record(action){steps.push({stack:[...stack],input:[...input],action})}
 while(steps.length<128&&stack.length<=64){
  const top=stack[0],next=input[0]??'$'
  if(!stack.length&&!input.length){
   record('accept')
   return {accepted:true,steps}
  }
  if(names.includes(top)){
   const choices=productions.filter(p=>p.lhs===top&&p.directors.includes(next))
   if(choices.length!==1){
    const reason=choices.length?'conflict '+choices.map(p=>p.id).join(', '):'no rule'
    record(reason+' for '+top+' on '+next)
    return {accepted:choices.length?null:false,steps}
   }
   record(choices[0].text)
   stack.splice(0,1,...choices[0].rhs)
  }else if(top===next){
   record('match '+top)
   stack.shift()
   input.shift()
  }else{
   record('expected '+(top??'$')+', saw '+next)
   return {accepted:false,steps}
  }
 }
 throw RangeError('Prediction exceeds 128 steps or 64 stack symbols')
}

function cyk({productions,names,word,start}){
 const binary=[],leaves=[]
 for(const p of productions){
  const {lhs,rhs}=p
  if(rhs.length===2&&rhs.every(t=>names.includes(t)))binary.push(p)
  else if(rhs.length===1&&!names.includes(rhs[0]))leaves.push(p)
  else if(rhs.length||lhs!==start||productions.some(q=>q.rhs.includes(start)))
   throw SyntaxError('CYK requires binary nonterminal pairs or one terminal per rule. Only an unreferenced start may derive ε: '+p.text)
 }
 const rows=[]
 if(!word.length){
  const accepted=productions.some(p=>!p.rhs.length)
  return {accepted,rows:[[{start:0,end:0,symbols:accepted?[start]:[],splits:[]}]]}
 }
 for(let length=1;length<=word.length;length++){
  const row=[]
  for(let i=0;i+length<=word.length;i++){
   const end=i+length,symbols=new Set(),splits=[]
   if(length===1)for(const p of leaves)if(p.rhs[0]===word[i])symbols.add(p.lhs)
   for(let at=i+1;at<end;at++){
    const a=rows[at-i-1][i],b=rows[end-at-1][at]
    for(const {lhs,rhs:[left,right]} of binary){
     if(!a.symbols.includes(left)||!b.symbols.includes(right))continue
     symbols.add(lhs)
     splits.push({at,lhs,left,right})
    }
   }
   row.push({start:i,end,symbols:[...symbols],splits})
  }
  rows.push(row)
 }
 return {rows,accepted:rows.at(-1)[0].symbols.includes(start)}
}

function transform({kind,start,names,symbols,productions}){
 const used=new Set([...names,...productions.flatMap(p=>p.rhs)])
 const variables=new Set(names)
 function fresh(){
  let i=1
  while(used.has('V'+i))i++
  used.add('V'+i)
  variables.add('V'+i)
  return 'V'+i
 }
 let newStart=start
 const initial=productions.map(({lhs,rhs,id})=>({lhs,rhs,origins:[id]}))
 const from=group=>[...new Set(group.flatMap(p=>p.origins))].sort((a,b)=>a-b)
 const transformed=[]
 function emit({lhs,rhs,origins}){
  if(transformed.length>=128)throw RangeError('Transformation exceeds 128 productions')
  transformed.push({id:transformed.length+1,lhs,rhs,text:display(lhs,rhs),origins})
 }
 if(kind==='leftFactor'){
  function factor(lhs,rules){
   const grouped=new Map()
   for(const p of rules){
    const t=p.rhs[0]
    if(!grouped.has(t))grouped.set(t,[])
    grouped.get(t).push(p)
   }
   for(const group of grouped.values()){
    const [head]=group
    if(group.length===1){emit(head);continue}
    let length=1
    while(length<head.rhs.length&&group.every(p=>p.rhs[length]===head.rhs[length]))length++
    const aux=fresh()
    emit({lhs,rhs:[...head.rhs.slice(0,length),aux],origins:from(group)})
    factor(aux,group.map(p=>({...p,lhs:aux,rhs:p.rhs.slice(length)})))
   }
  }
  for(const name of names)factor(name,initial.filter(p=>p.lhs===name))
 }else if(kind==='removeLeftRecursion'){
  const nullable=new Set(symbols.filter(s=>s.nullable).map(s=>s.name))
  for(const name of names){
   const rules=initial.filter(p=>p.lhs===name)
   const recursive=rules.filter(p=>p.rhs[0]===name)
   if(!recursive.length){rules.forEach(emit);continue}
   const bases=rules.filter(p=>p.rhs[0]!==name)
   if(!bases.length)throw SyntaxError('Direct recursion needs a base alternative for '+name)
   if(recursive.some(p=>p.rhs.slice(1).every(t=>nullable.has(t))))
    throw SyntaxError('Use a non-nullable suffix after recursive '+name)
   const aux=fresh()
   for(const p of bases)emit({...p,rhs:[...p.rhs,aux]})
   for(const p of recursive)emit({...p,lhs:aux,rhs:[...p.rhs.slice(1),aux]})
   emit({lhs:aux,rhs:[],origins:from(recursive)})
  }
 }else{
  // Binarize first so nullable expansion has only two positions to omit.
  const binary=[],aliases=new Map()
  if(initial.some(p=>p.rhs.includes(start))){
   newStart=fresh()
   binary.push({lhs:newStart,rhs:[start],origins:[]})
  }
  for(const p of initial){
   if(p.rhs.length<2){binary.push(p);continue}
   const rhs=p.rhs.map(t=>{
    if(variables.has(t))return t
    if(!aliases.has(t)){
     const alias={lhs:fresh(),rhs:[t],origins:[]}
     aliases.set(t,alias)
     binary.push(alias)
    }
    const alias=aliases.get(t)
    alias.origins=from([alias,p])
    return alias.lhs
   })
   let lhs=p.lhs
   while(rhs.length>2){
    const aux=fresh()
    binary.push({...p,lhs,rhs:[rhs.shift(),aux]})
    lhs=aux
   }
   binary.push({...p,lhs,rhs})
  }
  // Keep one witness per nullable symbol and per unit path.
  const empty=new Map()
  for(let n=-1;n!==empty.size;){
   n=empty.size
   for(const p of binary)if(!empty.has(p.lhs)&&p.rhs.every(t=>empty.has(t)))
    empty.set(p.lhs,{origins:from([p,...p.rhs.map(t=>empty.get(t))])})
  }
  const byName=new Map([...variables].map(t=>[t,[]]))
  for(const p of binary){
   const list=byName.get(p.lhs)
   if(p.rhs.length)list.push(p)
   if(p.rhs.length===2)p.rhs.forEach((t,i)=>{
    if(empty.has(t))list.push({...p,rhs:[p.rhs[1-i]],origins:from([p,empty.get(t)])})
   })
  }
  if(empty.has(newStart))emit({lhs:newStart,rhs:[],...empty.get(newStart)})
  const productive=new Set()
  for(let n=-1;n!==productive.size;){
   n=productive.size
   for(const [name,rules] of byName){
    if(rules.some(p=>p.rhs.every(t=>!variables.has(t)||productive.has(t))))productive.add(name)
   }
  }
  const reachable=new Set([newStart])
  for(const lhs of reachable){
   const paths=new Map([[lhs,{origins:[]}]]),seen=new Set()
   for(const [name,path] of paths){
    for(const p of byName.get(name)){
     if(p.rhs.some(t=>variables.has(t)&&!productive.has(t)))continue
     const [t]=p.rhs
     if(p.rhs.length===1&&variables.has(t)){
      if(!paths.has(t))paths.set(t,{origins:from([path,p])})
      continue
     }
     const key=p.rhs.join(' ')
     if(seen.has(key))continue
     seen.add(key)
     emit({...p,lhs,origins:from([path,p])})
     if(p.rhs.length===2)for(const child of p.rhs)reachable.add(child)
    }
   }
  }
 }
 return {newStart,transformed}
}

function analyse(source){
 const data=readGrammar(source)
 lookahead(data)
 useful(data)
 if(data.kind==='predict')Object.assign(data,predict(data))
 if(data.kind==='cyk')Object.assign(data,cyk(data))
 if(['cnf','leftFactor','removeLeftRecursion'].includes(data.kind))Object.assign(data,transform(data))
 return data
}

module.exports={analyse,readGrammar}
