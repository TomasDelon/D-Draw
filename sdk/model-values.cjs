'use strict'
// A bounded, simultaneous recurrence over numbers and immutable lists.
// All expressions use the same arithmetic grammar as plotted functions.
const {expr,args}=require('./lab-api.cjs')()
const finite=x=>{
 if(!Number.isFinite(x)||Math.abs(x)>1e12)throw RangeError('Expected finite value within 1e12')
 return x
}
const integer=(x,min,max,label)=>{
 if(!Number.isSafeInteger(x)||x<min||x>max)throw RangeError(label+' must be an integer in '+min+'..'+max)
 return x
}
function solve(f,l,r){
 if(!(l<r))throw RangeError('Choose an increasing bracket')
 let a=finite(f(l)),b=finite(f(r))
 // Count exact sample zeros once, without counting the adjacent sign
 // change again. Keep the original bounds for reproducible bisection.
 let previous=a,roots=a===0?1:0
 for(let i=1;i<=32;i++){
  const value=i===32?b:finite(f(l+(r-l)*(i/32)))
  if(value===0||(previous!==0&&Math.sign(previous)!==Math.sign(value)))roots++
  if(roots>1)throw RangeError('Ambiguous bracket. Narrow the interval to isolate one root')
  previous=value
 }
 if(!a)return l
 if(!b)return r
 if(Math.sign(a)===Math.sign(b))throw RangeError('Choose a sign-changing bracket')
 for(let i=0;i<64;i++){
  const m=l+(r-l)/2,v=finite(f(m))
  if(!v)return m
  if(Math.sign(v)===Math.sign(a))l=m
  else r=m
 }
 const x=(l+r)/2
 if(Math.abs(finite(f(x)))>1e-8)throw RangeError('Root residual exceeds 1e-8')
 return x
}
const extra={find:2,item:2,total:1,size:1,floor:1,ceil:1,less:2,equal:2,choose:3,least:2,greatest:2}
function expression(source,env,depth=0){
 if(/\b__\d+\b/.test(source))throw TypeError('Internal numeric placeholders are reserved')
 if(depth>16)throw RangeError('Too many nested calls')
 const calls=[]
 const out=source
 let body='',start=0
 const rx=/\b(find|item|total|size|floor|ceil|less|equal|choose|least|greatest)\(/g
 for(let m;m=rx.exec(out);){
  let j=rx.lastIndex,level=1
  for(;level&&j<out.length;j++)level+=Number(out[j]==='(')-Number(out[j]===')')
  if(level)throw TypeError('Missing )')
  const op=m[1],a=args(out.slice(rx.lastIndex,j-1))
  if(a.length!==extra[op])throw TypeError(op+' expects '+extra[op]+' arguments')
  const list=['find','total','size','item'].includes(op)?a.shift():null
  if(list!==null&&!Array.isArray(env[list]))throw TypeError('Expected an earlier list')
  const f=a.map(s=>expression(s,env,depth+1))
  body+=out.slice(start,m.index)+'__'+calls.length
  calls.push(()=>{
   if(op==='choose')return f[0]()?f[1]():f[2]()
   if(list!==null){
    const v=env[list]
    if(op==='find')return v.indexOf(f[0]())
    if(op==='total')return v.reduce((x,y)=>x+y,0)
    if(op==='size')return v.length
    return v[integer(f[0](),0,v.length-1,'List index')]
   }
   const x=f[0](),y=f[1]?.()
   return op==='floor'?Math.floor(x):op==='ceil'?Math.ceil(x):op==='less'?+(x<y):op==='equal'?+(x===y):op==='least'?Math.min(x,y):Math.max(x,y)
  })
  start=rx.lastIndex=j
 }
 body+=out.slice(start)
 const names=Object.keys(env).filter(k=>typeof env[k]==='number')
 const evaluate=expr(body,[...names,...calls.map((_,i)=>'__'+i)])
 return ()=>finite(evaluate(...names.map(k=>env[k]),...calls.map(f=>f())))
}
module.exports=function lower(source){
 const env=Object.create(null),output=[]
 let work=0
 const parse=s=>expression(s,env)
 const literal=n=>Number.isInteger(n)?String(n):n.toFixed(15).replace(/0+$/,'').replace(/\.$/,'')
 for(const [i,row] of source.split(';').entries()){
  try{
   const condition=/^ensure\((.*)\)$/.exec(row)
   if(condition){
    if(!parse(condition[1])())throw RangeError('Condition failed')
    continue
   }
   const match=/^(?:([a-z]\w*)\s*=\s*(calc|list|indices|orderBy|root)|(advance))\((.*)\)$/.exec(row)
   if(!match){
    output.push(row.replace(/[A-Za-z_]\w*/g,(id,j)=>Object.hasOwn(env,id)&&typeof env[id]==='number'&&row[j+id.length]!=='('&&!module.exports.isLabel(row,j)? '('+literal(env[id])+')':id))
    continue
   }
   const [,name,op,,body]=match,a=args(body)
   if(!name){
    const count=integer(parse(a.shift())(),0,256,'Iteration count')
    if(!a.length||a.length>16||(work+=count*body.length)>262144)throw RangeError('Use 1–16 updates within the recurrence budget')
    const seen=new Set(),locals=[]
    while(a[0]?.startsWith('let(')){
     const [key,value,...rest]=args(a.shift().slice(4,-1))
     if(!/^[a-z]\w*$/.test(key)||['pi','e','x','y','z'].includes(key)||Object.hasOwn(env,key)||!value||rest.length)throw TypeError('Use let(freshName,expression) before updates')
     locals.push([key,parse(value)])
     env[key]=0
     seen.add(key)
    }
    if(!a.length)throw TypeError('Expected an update after let')
    const updates=a.map(s=>{
     const action=/^(set|swap|put|replace)\((.*)\)$/.exec(s)
     if(!action)throw TypeError('Use set(name,value) or swap(list,i,j) or put(list,i,value) or replace(list,old,new)')
     const [key,...v]=args(action[2]),list=action[1]!=='set'
     if(seen.has(key)||!Object.hasOwn(env,key)||list!==Array.isArray(env[key])||v.length!==(list?2:1))throw TypeError('Invalid or repeated update for '+key)
     seen.add(key)
     const f=v.map(parse)
     return ()=>{if(!list)return [key,f[0]()]
      if(action[1]==='replace'){
       const [from,to]=f.map(g=>g())
       return [key,env[key].map(v=>v===from?to:v)]
      }
      const copy=env[key].slice()
      const index=g=>integer(g(),0,copy.length-1,action[1]==='swap'?'Swap index':'Write index')
      const i=index(f[0])
      if(action[1]==='put')copy[i]=f[1]()
      else{
       const j=index(f[1])
       ;[copy[i],copy[j]]=[copy[j],copy[i]]
      }
      return [key,copy]}
    })
    for(let k=0;k<count;k++){
     for(const [key,read] of locals)env[key]=read()
     Object.assign(env,Object.fromEntries(updates.map(f=>f())))
    }
    for(const [key] of locals)delete env[key]
   }else{
    if(Object.hasOwn(env,name)||['pi','e','x','y','z'].includes(name)||Object.keys(env).length>=48)throw TypeError('Use up to 48 unique nonreserved values')
    if(op==='indices'||op==='orderBy'){
     if(a.length!==1||!Array.isArray(env[a[0]]))throw TypeError('Use '+op+'(listName)')
     env[name]=Array.from(env[a[0]].keys())
     if(op==='orderBy')env[name].sort((i,j)=>env[a[0]][i]-env[a[0]][j])
    }else if(op==='list'){
     if(a.length>128)throw RangeError('List exceeds 128 values')
     env[name]=a.map(s=>parse(s)())
    }else if(op==='root'&&a.length===3){
     const l=parse(a[1])(),r=parse(a[2])()
     env.x=0
     const f=parse(a[0])
     env[name]=solve(x=>{env.x=x;return f()},l,r)
     delete env.x
    }else if(op==='calc'&&a.length===1)env[name]=parse(a[0])()
    else throw TypeError('Use calc(expression) or root(expression,lo,hi)')
   }
  }catch(e){throw Object.assign(TypeError('Model statement '+(i+1)+' ('+row+'): '+e.message),{binding:/^(\w+)\s*=/.exec(row)?.[1]})}
 }
 return {source:output.join(';'),values:env}
}

// A literal palette may share names with numeric controls or derived values.
// Count only direct arguments, even when an offset contains a nested call.
module.exports.isLabel=function isLabel(source,index){
 const prefix=source.slice(0,index)
 if(/\b(?:tag|screenTag)\([^,;]+,\s*$/.test(prefix))return true
 const start=prefix.lastIndexOf('symbolTag(')
 if(start<0||start<prefix.lastIndexOf(';'))return false
 let depth=0,argument=0
 for(let i=start+10;i<index;i++){
  if(source[i]==='(')depth++
  if(source[i]===')'&&--depth<0)return false
  if(depth===0&&source[i]===',')argument++
 }
 return depth===0&&argument>=4
}
