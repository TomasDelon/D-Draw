// Count a shared forest of nonempty spans, then materialize only one leftmost
// derivation. A production suffix uses the same chart as a single symbol.
function parse(rules,word,choice){
 const grammar=new Map(rules),chart=new Map()
 const variable=c=>/^[A-Z]$/.test(c)
 if(!rules.length||grammar.size!==rules.length)throw SyntaxError('Use one rule per nonterminal')
 const checked=new Set()
 function check(symbol,path){
  if(!grammar.has(symbol))throw SyntaxError('Missing rule for '+symbol)
  if(path.includes(symbol))throw RangeError('Grammar has a unit cycle at '+symbol)
  if(checked.has(symbol))return
  const rhs=grammar.get(symbol)
  if(new Set(rhs).size!==rhs.length)throw SyntaxError('Duplicate alternative for '+symbol)
  for(const body of rhs){
   for(const c of body)if(variable(c)&&!grammar.has(c))throw SyntaxError('Missing rule for '+c)
   if(variable(body))check(body,path+symbol)
  }
  checked.add(symbol)
 }
 for(const symbol of grammar.keys())check(symbol,'')
 if(rules.reduce((n,[,list])=>n+list.length,0)>32)throw RangeError('Use at most 32 productions')
 function count(seq,i,j){
  if(j-i<seq.length)return 0
  const key=seq+':'+i+':'+j
  if(chart.has(key))return chart.get(key)
  let n=0
  if(seq.length>1){
   for(let k=i+1;k<=j-seq.length+1;k++){
    const left=count(seq[0],i,k)
    if(left)n+=left*count(seq.slice(1),k,j)
   }
  }else if(variable(seq)){
   for(const body of grammar.get(seq))n+=count(body,i,j)
  }else n=Number(j===i+1&&word[i]===seq)
  if(!Number.isSafeInteger(n))throw RangeError('Too many parses to count exactly')
  chart.set(key,n)
  return n
 }
 const start=rules[0][0],total=count(start,0,word.length)
 if(!total)throw RangeError('No parse for the input word')
 if(!Number.isSafeInteger(choice)||choice<1||choice>total)throw RangeError('Choose one of '+total+' parses, starting at 1')
 const layers=[],nodes=[],edges=[],steps=[],frontier=[start]
 function expand(seq,i,j,rank,depth,parent){
  if(seq.length>1){
   for(let k=i+1;k<=j-seq.length+1;k++){
    const a=count(seq[0],i,k)
    if(!a)continue
    const b=count(seq.slice(1),k,j)
    if(rank>=a*b){rank-=a*b;continue}
    expand(seq[0],i,k,Math.floor(rank/b),depth,parent)
    expand(seq.slice(1),k,j,rank%b,depth,parent)
    return
   }
  }
  if(nodes.length===64)throw RangeError('Parse tree exceeds 64 vertices')
  const id='p'+nodes.length
  nodes.push({id,label:seq,span:[i,j]})
  ;(layers[depth]??=[]).push(id)
  if(parent)edges.push({from:parent,to:id,id:parent+'-'+id,directed:false,label:'',role:'muted',style:'solid',bend:null,side:null})
  if(!variable(seq))return
  for(const body of grammar.get(seq)){
   const size=count(body,i,j)
   if(rank>=size){rank-=size;continue}
   steps.push({states:[id],edges:parent?[parent+'-'+id]:[],span:[i,j],form:frontier.join(''),rule:seq+'→'+body})
   frontier.splice(i,1,...body)
   expand(body,i,j,rank,depth+1,id)
   return
  }
 }
 expand(start,0,word.length,choice-1,0)
 steps.push({states:nodes.filter(n=>!variable(n.label)).map(n=>n.id),edges:[],span:[0,word.length],form:word})
 return {layers,nodes,edges,layout:'tree',walk:{algorithm:'parse',steps,word,count:total,choice}}
}
function panel(walk,framed,width,height,colors,text,scale){
 if(walk.algorithm==='expand'){
  const next=height+Math.ceil(54*scale)
  framed=framed.replace('viewBox="0 0 '+width+' '+height+'"','viewBox="0 0 '+width+' '+next+'"')
   .replace('<rect width="'+width+'" height="'+height+'"','<rect width="'+width+'" height="'+next+'"')
  return {framed,marker(i){
   const limited=i===walk.steps.length-1&&walk.stop==='limit'
   const form=walk.steps[i].form+(limited?' …':'')
   return text(form,[width/2,height+22*scale],Math.min(19*scale,(width-24)/form.length),limited?colors.warning:colors.secondary)
  }}
 }
 const cell=Math.min(28*scale,(width-110)/walk.word.length),next=height+Math.ceil(94*scale)
 framed=framed.replace('viewBox="0 0 '+width+' '+height+'"','viewBox="0 0 '+width+' '+next+'"')
  .replace('<rect width="'+width+'" height="'+height+'"','<rect width="'+width+'" height="'+next+'"')
 const left=(width-cell*walk.word.length)/2
 const tokens=[...walk.word].map((c,i)=>text(c,[left+(i+.5)*cell,height+20*scale],cell*.69,colors.ink,'data-token="'+i+'"')).join('')
 const index=walk.count>1?text(walk.choice+'/'+walk.count,[width/2,height+78*scale],14*scale,colors.muted):''
 framed=framed.replace('</svg>',()=>tokens+index+'</svg>')
 function marker(i){
  const {span:[a,b],form,rule}=walk.steps[i]
  const line=rule?form+'    ('+rule+')':form
  return '<path data-span="'+a+':'+b+'" d="M'+(left+a*cell)+' '+(height+35*scale)+'h'+((b-a)*cell)+'" stroke="'+colors.secondary+'" stroke-width="2"/>'+
   text(line,[width/2,height+55*scale],Math.min(17*scale,(width-30)/line.length),colors.secondary)
 }
 return {framed,marker}
}
module.exports={parse,panel}

// A deterministic rewrite expands every live nonterminal in parallel.
module.exports.expand=function expand(rules,limit){
 const grammar=new Map(rules)
 if(!rules.length||grammar.size!==rules.length||rules.some(([,rhs])=>rhs.length!==1))
  throw SyntaxError('Use one alternative per symbol for expansion')
 if(!Number.isInteger(limit)||limit<1||limit>32)throw RangeError('Choose an expansion depth from 1 to 32')
 const nodes=[],layers=[],edges=[],steps=[]
 function node(label,depth,parent){
  if(nodes.length>=64)throw RangeError('Use at most 64 vertices in an expansion')
  if(/^[A-Z]$/.test(label)&&!grammar.has(label))throw SyntaxError('Missing rule for '+label)
  const id='p'+nodes.length
  nodes.push({id,label})
  ;(layers[depth]??=[]).push(id)
  if(parent)edges.push({from:parent,to:id,id:parent+'-'+id,directed:false,label:'',role:'muted',style:'solid',bend:null,side:null})
  return nodes.at(-1)
 }
 let frontier=[node(rules[0][0],0)],stop
 for(let depth=0;depth<=limit;depth++){
  const live=frontier.filter(n=>grammar.has(n.label))
  steps.push({form:frontier.map(n=>n.label).join(''),states:(live.length?live:frontier).map(n=>n.id),edges:[]})
  if(!live.length||depth===limit){stop=live.length?'limit':'terminal';break}
  frontier=frontier.flatMap(n=>grammar.has(n.label)?[...grammar.get(n.label)[0]].map(c=>node(c,depth+1,n.id)):[n])
 }
 return {nodes,edges,layers,layout:'tree',walk:{algorithm:'expand',steps,stop}}
}
module.exports.proof=function proof(lines){
 const byId=new Map(lines.map(row=>[row.id,row]))
 if(lines.length>64||byId.size!==lines.length)throw SyntaxError('Use up to 64 distinct statements')
 const nodes=[],edges=[],layers=[],steps=[],depth=new Map(),path=new Set()
 function visit(id){
  if(depth.has(id))return depth.get(id)
  if(path.has(id))throw TypeError('Proof dependency cycle at '+id)
  const row=byId.get(id)
  if(!row)throw TypeError('Unknown premise '+id)
  path.add(id)
  const {parents,label,rule}=row
  const d=parents.length?1+Math.max(...parents.map(visit)):0
  path.delete(id)
  depth.set(id,d)
  nodes.push({id,label})
  ;(layers[d]??=[]).push(id)
  if(parents.length){
   const links=parents.map((from,i)=>{
    const key=from+'-'+id
    edges.push({from,to:id,id:key,directed:true,label:i?'':rule,role:'muted',style:'solid',bend:null,side:null})
    return key
   })
   steps.push({states:[...parents,id],edges:links,conclusion:id,rule})
  }
  return d
 }
 for(const row of lines)visit(row.id)
 if(!steps.length||edges.length>256)throw RangeError('Use at least one inference and up to 256 links')
 return {nodes,layers,edges,layout:'down',walk:{algorithm:'proof',steps,validity:'asserted'}}
}

// These operators are missing from some offline serif fonts. Keep variable
// letters as selectable text and draw the connectors in local em units.
const operators={
 '∘':'M-1.6 0a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0','≠':'M-3 -1.3H3M-3 1.3H3M-2 3L2 -3',
 '∨':'M-3 -3L0 3L3 -3','∧':'M-3 3L0 -3L3 3',
 '→':'M-4 0H4M1 -2.5L4 0L1 2.5','↔':'M-4 0H4M1 -2.5L4 0L1 2.5M-1 -2.5L-4 0L-1 2.5',
 '¬':'M-3 -1H3V2','∀':'M-3 -3L0 3L3 -3M-2 -1H2','∃':'M-3 -3H3V3H-3M-2 0H3',
 '⊢':'M-3 -3V3M-3 0H3','⊥':'M0 -3V3M-3 3H3','⊤':'M0 3V-3M-3 -3H3'
}
module.exports.formula=function formula(value,[cx,cy],size,color,extra,text,escape,measure){
 const parts=[...value].map(c=>({c,w:operators[c]?size:measure(c,size)}))
 let x=cx-parts.reduce((n,p)=>n+p.w,0)/2
 const body=parts.map(({c,w})=>{
  const mid=x+w/2
  x+=w
  if(!operators[c])return text(c,[mid,cy],size,color)
  return '<path data-operator="'+c+'" d="'+operators[c]+'" transform="translate('+mid+' '+cy+') scale('+size/10+')" stroke="'+color+'" stroke-width=".76" stroke-linejoin="round" fill="none"/>'
 }).join('')
 return '<g aria-label="'+escape(value)+'" '+extra+'>'+body+'</g>'
}
