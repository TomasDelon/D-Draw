'use strict'

// A clock advances between timestamped events. A counter changes only
// on an edge. Parse fixed precision times once, before doing arithmetic.
function number(token,timed){
 if(!/^\d{1,6}$/.test(token)&&!(timed&&/^\d{0,6}\.\d{1,3}$/.test(token)))
  throw RangeError(timed?'Use nonnegative times below one million with up to three decimals':'Use nonnegative integers below one million')
 if(!timed)return Number(token)
 const [whole,fraction='']=token.split('.')
 return Number(whole)*1000+Number(fraction.padEnd(3,'0'))
}

function query(algorithm,args,readLabel){
 const word=readLabel(args[0],64)
 if(word.includes('ε'))throw TypeError('A silent step is not an input symbol')
 if(algorithm==='timed'){
  const times=args.slice(1).map(token=>number(token,true))
  if(times.length!==[...word].length||times.some((t,i)=>i&&t<times[i-1]))
   throw RangeError('Give one nondecreasing timestamp per input symbol')
  return {algorithm,args:[word,times]}
 }
 const start=number(args[1]??'0',false),limit=number(args[2]??'96',false)
 if(args.length>3||limit<1||limit>96)throw RangeError('Use counter("word",start,limit) with a step limit of 1 through 96')
 return {algorithm,args:[word,start,limit]}
}

// The displayed tests and assignments are generated from the same
// declarations as the executable guards. TeX itself never runs a guard.
function prepareEdges(spec){
 const timed=spec.query.algorithm==='timed'
 for(const edge of spec.edges){
  const parts=[edge.tex||edge.label]
  if(edge.guard!==undefined)
   parts.push(edge.guard.replaceAll(' ','').replaceAll('<=','\\leq ').replaceAll('>=','\\geq '))
  if(edge.update==='reset')parts.push((timed?'x':'n')+'\\gets 0')
  else if(edge.update!==undefined){
   const token=edge.update
   if(timed||!/^[-+]?\d+$/.test(token))throw SyntaxError('Use update(edge,reset) or a signed integer on a counter')
   const change=number(token.replace(/^[-+]/,''),false)*(token.startsWith('-')?-1:1)
   if(!change)throw RangeError('Use a nonzero change or reset')
   edge.update=change
   parts.push('n\\gets n'+(change>0?'+':'')+change)
  }
  edge.tex=parts.join(',\\;')
 }
}

// Work with inclusive intervals in integer counts or clock ticks. A
// strict bound excludes one endpoint, even when two timestamps coincide.
function transition(edge,timed){
 const {id,label,directed,guard,update}=edge
 if(!directed||[...label].length!==1||timed&&label==='ε')
  throw TypeError(timed?'Use one input symbol per directed timed edge':'Use one symbol or ε per directed counter edge')
 let lo=0,hi=Infinity,openLower=false,openUpper=false
 if(guard!==undefined){
  const variable=timed?'x':'n'
  const single=/^ *([xn]) *(<=|>=|=|<|>) *([.\d]+) *$/.exec(guard)
  const pair=/^ *([.\d]+) *(<=?) *([xn]) *(<=?) *([.\d]+) *$/.exec(guard)
  if((single?.[1]??pair?.[3])!==variable)
   throw SyntaxError('Use a guard on '+variable+', such as "'+variable+'>0" or "1<='+variable+'<4"')
  if(single){
   const op=single[2],v=number(single[3],timed)
   openLower=op==='>'
   openUpper=op==='<'
   if(op[0]!=='<')lo=v+Number(openLower)
   if(op[0]!=='>')hi=v-Number(openUpper)
  }else{
   openLower=pair[2]==='<'
   openUpper=pair[4]==='<'
   lo=number(pair[1],timed)+Number(openLower)
   hi=number(pair[5],timed)-Number(openUpper)
  }
 }
 // Preserve the authored interval separately from the executable tick
 // limits and the requirement that a decrement must not underflow.
 const scale=timed?1000:1
 const bounds={lower:(lo-Number(openLower))/scale,openLower:+openLower}
 if(Number.isFinite(hi))Object.assign(bounds,{upper:(hi+Number(openUpper))/scale,openUpper:+openUpper})
 if(typeof update==='number')lo=Math.max(lo,-update)
 if(lo>hi)throw RangeError('No possible value at edge '+id)
 return {edge,lo,hi,bounds}
}

function execute(spec){
 const {algorithm,args:[word,initial,limit]}=spec.query
 const timed=algorithm==='timed',start=spec.nodes.find(n=>n.initial)
 if(!start)throw TypeError('Declare an initial state')
 if(spec.alphabet&&[...word,...spec.edges.map(e=>e.label)].some(c=>c!=='ε'&&!spec.alphabet.includes(c)))
  throw RangeError('Symbol outside alphabet')
 const accepting=new Set(spec.nodes.filter(n=>n.final).map(n=>n.id))
 const outgoing=new Map(spec.nodes.map(n=>[n.id,[]]))
 for(const edge of spec.edges){
  const row=outgoing.get(edge.from)
  const rule=transition(edge,timed)
  for(const other of row){
   if(other.edge.label!==edge.label&&other.edge.label!=='ε'&&edge.label!=='ε')continue
   if(other.hi>=rule.lo&&rule.hi>=other.lo)
    throw TypeError('Overlapping guards at edges '+other.edge.id+' and '+edge.id)
  }
  row.push(rule)
 }

 const steps=[],input=[...word],seen=new Set()
 let state=start.id,cursor=0,now=0,value=timed?0:initial
 function frame(kind,extra={}){
  const memory=timed?{time:now/1000,clock:value/1000}:{counter:value}
  steps.push({kind,cursor,states:[state],edges:[],...memory,...extra})
 }
 function done(stop){
  steps.at(-1).stop=stop
  return {algorithm,word,...timed?{times:initial.map(t=>t/1000)}:{},steps,stop,
   accepted:stop==='accept'?true:stop==='reject'?false:null}
 }
 frame('start')
 for(;;){
  if(cursor===input.length&&accepting.has(state))return done('accept')
  if(timed&&cursor<input.length&&initial[cursor]>now){
   const delay=initial[cursor]-now
   now+=delay
   value+=delay
   frame('delay',{elapsed:delay/1000})
  }
  const symbol=input[cursor]
  const move=outgoing.get(state).find(({edge,lo,hi})=>
   (edge.label===symbol||edge.label==='ε')&&lo<=value&&value<=hi)
  if(!move){
   if(symbol!==undefined){
    const candidates=outgoing.get(state).filter(({edge})=>edge.label===symbol)
    frame('blocked',{states:[],attempt:symbol,candidateEdges:candidates.map(({edge})=>edge.id)})
   }
   return done('reject')
  }
  if(!timed){
   const key=state+':'+cursor+':'+value
   if(seen.has(key))return done('cycle')
   if(steps.length>limit)return done('limit')
   seen.add(key)
  }
  const {edge}=move
  if(edge.label!=='ε')cursor++
  value=edge.update==='reset'?0:value+(edge.update??0)
  state=edge.to
  frame('move',{edges:[edge.id]})
 }
}

module.exports={query,prepareEdges,execute,transition}
