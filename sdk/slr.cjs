'use strict'
const {analyse}=require('./cfg.cjs')
const {token}=require('./grammar-view.cjs')
const {table}=require('./tex-table.cjs')

// The augmented production has index zero. Closure only needs a symbolic
// start distinct from every user token, so reserve the empty name internally.
function construct({start,symbols,productions}){
 const rules=[{lhs:'',rhs:[start],id:0},...productions]
 const follow=new Map(symbols.map(s=>[s.name,s.follow]))
 const states=[],index=new Map(),conflicts=[]
 function intern(kernel){
  const items=[],seen=new Set()
  function add(rule,dot){
   const key=rule+':'+dot
   if(seen.has(key))return
   seen.add(key)
   items.push({rule,dot})
  }
  for(const item of kernel)add(item.rule,item.dot)
  for(const {rule,dot} of items){
   const symbol=rules[rule].rhs[dot]
   if(follow.has(symbol))for(const p of productions)if(p.lhs===symbol)add(p.id,0)
  }
  const key=[...seen].sort().join(',')
  if(index.has(key))return index.get(key)
  if(states.length>=128)throw RangeError('SLR construction exceeds 128 item sets')
  const id=states.length
  states.push({id,items,transitions:[],actions:[]})
  index.set(key,id)
  return id
 }
 intern([{rule:0,dot:0}])
 for(const state of states){
  const kernels=new Map(),actions=new Map()
  function enter(lookahead,action){
   if(!actions.has(lookahead))actions.set(lookahead,[])
   actions.get(lookahead).push(action)
  }
  for(const {rule,dot} of state.items){
   const p=rules[rule],next=p.rhs[dot]
   if(next!==undefined){
    if(!kernels.has(next))kernels.set(next,[])
    kernels.get(next).push({rule,dot:dot+1})
   }else if(!rule)enter('$',{kind:'accept'})
   else for(const t of follow.get(p.lhs))enter(t,{kind:'reduce',rule})
  }
  for(const [symbol,kernel] of kernels){
   const to=intern(kernel)
   state.transitions.push({symbol,to})
   if(!follow.has(symbol))enter(symbol,{kind:'shift',to})
  }
  for(const [lookahead,choices] of actions){
   const cell={state:state.id,lookahead,actions:choices}
   state.actions.push(cell)
   if(choices.length>1)conflicts.push(cell)
  }
 }
 return {states,conflicts,slr1:!conflicts.length}
}

function execute({word,productions,states}){
 const stack=[],path=[0],steps=[]
 let cursor=0
 while(steps.length<96){
  const state=states[path.at(-1)],lookahead=word[cursor]??'$'
  const choices=state.actions.find(cell=>cell.lookahead===lookahead)?.actions??[]
  const action=choices.length===1?choices[0]:choices.length?{kind:'conflict',choices}:{kind:'reject'}
  steps.push({state:state.id,path:[...path],stack:[...stack],input:word.slice(cursor),lookahead,action})
  if(action.kind==='shift'){
   stack.push(word[cursor++])
   path.push(action.to)
  }else if(action.kind==='reduce'){
   const {lhs,rhs}=productions[action.rule-1]
   stack.length-=rhs.length
   path.length-=rhs.length
   const target=states[path.at(-1)].transitions.find(t=>t.symbol===lhs)
   stack.push(lhs)
   path.push(target.to)
  }else return {steps,accepted:action.kind==='conflict'?null:action.kind==='accept'}
 }
 throw RangeError('SLR trace exceeds 96 actions')
}

function draw({steps,productions,conflicts}){
 const mint='#79d8be',amber='#ffc078',blue='#90caff'
 const seq=a=>a.length?a.map(token).join('\\,'):'ε'
 const state=i=>'q_{'+i+'}'
 function describe(action){
  switch(action.kind){
   case 'shift':return '\\mathrm{shift}\\;'+state(action.to)
   case 'reduce':{
    const p=productions[action.rule-1]
    return '\\mathrm{reduce}\\;'+token(p.lhs)+' → '+seq(p.rhs)
   }
   case 'conflict':return action.choices.map(describe).join('\\; / \\;')
   default:return '\\mathrm{'+action.kind+'}'
  }
 }
 const rows=steps.map(({path,stack,input,action})=>{
  const symbols=[state(0)]
  stack.forEach((s,i)=>symbols.push(token(s),state(path[i+1])))
  const color=['conflict','reject'].includes(action.kind)?amber:action.kind==='accept'?mint:blue
  return [[symbols.join('\\,')],[seq([...input,'$'])],[describe(action),color]]
 })
 // An example can accept while another ACTION cell still has a conflict.
 for(const cell of conflicts){
  if(steps.some(s=>s.state===cell.state&&s.lookahead===cell.lookahead))continue
  rows.push([[state(cell.state),amber],[token(cell.lookahead),amber],
   [describe({kind:'conflict',choices:cell.actions}),amber]])
 }
 return table(['\\mathrm{Stack}','\\mathrm{Input}','\\mathrm{Action}'],rows,true,steps.length)
}

function transform(source){
 const data=analyse(source)
 if(data.kind!=='slr')throw SyntaxError('Use slr("word")')
 const {start,word,productions}=data
 const slr={start,word,productions,...construct(data)}
 Object.assign(slr,execute(slr))
 return {source:draw(slr),observations:{slr}}
}

module.exports={transform}
