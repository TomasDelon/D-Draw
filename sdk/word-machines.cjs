'use strict'
const {graphCommands,readArgs,parseGraph}=require('./graph.cjs')

function literal(token,limit){
 if(!token?.startsWith('"'))throw SyntaxError('Use a quoted string')
 const value=JSON.parse(token)
 if(value.length>limit||!/^[a-zA-Z0-9]*$/.test(value))throw RangeError('Use up to '+limit+' ASCII letters and digits')
 return value
}

function kmp(out,args){
 if(args.length!==2)throw SyntaxError('Use kmp("pattern","text")')
 const pattern=literal(args[0],14),word=literal(args[1],64)
 if(!pattern)throw SyntaxError('Use a nonempty pattern')
 const alphabet=[...new Set(pattern+word)]
 if(alphabet.length>8)throw RangeError('KMP supports at most eight distinct symbols')
 // failure[i] is the length of the longest proper border of pattern[0..i).
 const failure=[0,0]
 function advance(i,symbol){
  const fallback=[]
  while(i&&pattern[i]!==symbol){
   i=failure[i]
   fallback.push(i)
  }
  return {next:i+Number(pattern[i]===symbol),fallback}
 }
 for(let i=1;i<pattern.length;i++)failure.push(advance(failure[i],pattern[i]).next)
 out.push('mathjax()','initial(Q0)','final(Q'+pattern.length+')')
 const transitions=[]
 for(let i=0;i<=pattern.length;i++){
  out.push('layer(Q'+i+')','node(Q'+i+',"q_{'+i+'}")')
  const routed=new Set()
  const row=alphabet.map((symbol,j)=>{
   const step=advance(i,symbol)
   const role=step.fallback.length?'tertiary,dashed':step.next?'secondary':'muted'
   const route=i-step.next>1&&i%2&&!routed.has(step.next)?',55':''
   routed.add(step.next)
   out.push('e'+i+'_'+j+':Q'+i+'->Q'+step.next+'("'+symbol+'",'+role+route+')')
   return step
  })
  transitions.push(row)
 }
 out.push('alphabet("'+alphabet.join('')+'")','run("'+word+'")','trace()')
 const matches=[],steps=[]
 let state=0
 for(const [index,symbol] of [...word].entries()){
  const step=transitions[state][alphabet.indexOf(symbol)]
  steps.push({index,symbol,from:state,...step})
  state=step.next
  if(state===pattern.length)matches.push(index+1-state)
 }
 return {operation:'kmp',pattern,word,alphabet,failure,transitions,steps,matches,accepted:state===pattern.length}
}

function lexer(out,args,declarations){
 if(args.length!==1||!declarations.length||declarations.length>16)
  throw SyntaxError('Use lexer("text") and one to sixteen token(Name,"regex") declarations')
 const word=literal(args[0],64)
 const names=new Set()
 const rules=declarations.map(([name,pattern,...extra])=>{
  if(extra.length||!pattern?.startsWith('"')||!/^([A-Za-z][A-Za-z0-9]{0,11})$/.test(name)||names.has(name))
   throw SyntaxError('Use distinct token names of up to twelve letters and digits')
  names.add(name)
  const {walk}=parseGraph('graph();regex('+pattern+');nfa("")')
  if(walk.accepted)throw TypeError('Token '+name+' accepts the empty word')
  return {name,walk}
 })
 const tokens=[]
 let cursor=0
 out.push('mathjax()','layer(T0)','node(T0,"0",muted)')
 while(cursor<word.length){
  const candidates=[]
  for(const {name,walk} of rules){
   let row=walk.subsets[0],end=cursor
   for(let i=cursor;i<word.length;i++){
    const j=walk.alphabet.indexOf(word[i])
    if(j<0)break
    row=walk.subsets[row.next[j]]
    if(row.accepting)end=i+1
    if(!row.states.length)break
   }
   if(end>cursor)candidates.push({name,end})
  }
  if(!candidates.length)break
  // Strict comparison keeps declaration order on ties.
  const {name,end}=candidates.reduce((a,b)=>a.end>=b.end?a:b)
  const lexeme=word.slice(cursor,end)
  const i=tokens.length
  if(i>=32||lexeme.length>48)throw RangeError('Display at most 32 tokens of up to 48 symbols')
  tokens.push({name,start:cursor,end,lexeme,candidates})
  out.push('layer(T'+(i+1)+')','node(T'+(i+1)+',"\\mathrm{'+name+'}",'+(i%2?'tertiary':'secondary')+')',
   'T'+i+'->T'+(i+1)+'("'+lexeme+'",ink)')
  cursor=end
 }
 const accepted=cursor===word.length
 if(!accepted)out.push('annotation(bottom,"\\mathrm{No\\ token\\ at\\ offset}\\ ' +cursor+'",warning)')
 return {operation:'lexer',word,tokens,accepted,errorOffset:accepted?null:cursor}
}

function transform(source){
 const commands=graphCommands(source)
 if(!commands.some(s=>/^(kmp|lexer|token)\(/.test(s)))return null
 const out=['graph()'],tokens=[]
 let operation,args
 for(const command of commands){
  const call=/^(\w+)\((.*)\)$/.exec(command)
  if(!call)throw SyntaxError('Use a word machine declaration')
  const [,op,raw]=call
  if(op==='title'||op==='id')out.push(command)
  else if(op==='token')tokens.push(readArgs(raw))
  else if(!operation&&(op==='kmp'||op==='lexer')){
   operation=op
   args=readArgs(raw)
  }else throw SyntaxError('Choose one kmp or lexer operation')
 }
 if(!operation||operation==='kmp'&&tokens.length)throw SyntaxError('Use token declarations with lexer only')
 const observations=operation==='kmp'?kmp(out,args):lexer(out,args,tokens)
 const output=out.join('\n')
 parseGraph(output)
 return {source:output,observations}
}

module.exports={transform}
