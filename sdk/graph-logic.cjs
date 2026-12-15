// Lower Boolean syntax to the same gates used by the engineering model.
// Each occurrence has a separate tree vertex but shares its input bit.
function build(kind,[source,domain],sets){
 const tokens=source.match(/[A-Za-z]\w*|->|\S/g)||[]
 const names=new Map(),gates=[],nodes=[],layers=[],edges=[]
 let cursor=0
 function fail(){throw SyntaxError('Invalid formula at token '+(cursor+1))}
 function gate(op,...input){
  const key='g'+gates.length
  gates.push('gate('+key+','+op+',0,'+input.join(',')+')')
  return key
 }
 function expression(min=1){
  const token=tokens[cursor++]
  let lhs
  if(token==='('){
   lhs=expression()
   if(tokens[cursor++]!==')')fail()
  }else if(token==='!'){
   const arg=expression(4)
   lhs={label:'¬',bit:gate('not',arg.bit),args:[arg]}
  }else if(token&&/^[a-zA-Z]\w{0,7}$/.test(token)){
   if(!names.has(token))names.set(token,'i'+names.size)
   lhs={label:token,bit:names.get(token),args:[]}
  }else fail()
  while(cursor<tokens.length){
   const op=tokens[cursor],p=['','->','|','&'].indexOf(op)
   if(p<min)break
   cursor++
   const rhs=expression(op==='->'?p:p+1)
   const bit=op==='->'?gate('or',gate('not',lhs.bit),rhs.bit):gate(op==='&'?'and':'or',lhs.bit,rhs.bit)
   lhs={label:['','→','∨','∧'][p],bit,args:[lhs,rhs]}
  }
  return lhs
 }
 const root=expression()
 if(cursor!==tokens.length)fail()
 if(names.size>5||gates.length>48)throw RangeError('Use at most five variables and 48 gates')
 function visit(tree,depth,parent){
  if(nodes.length>=64)throw RangeError('Use at most 64 formula nodes')
  const id='n'+nodes.length
  nodes.push({id,label:tree.label,bit:tree.bit})
  ;(layers[depth]??=[]).push(id)
  if(parent)edges.push({from:parent,to:id,id:parent+'-'+id,directed:false,label:'',role:'muted',style:'solid',bend:null,side:null})
  for(const arg of tree.args)visit(arg,depth+1,id)
 }
 visit(root,0)
 const inputs=[...names.values()].map(bit=>'input('+bit+',0)')
 if(!gates.length)gate('buf',root.bit)
 const table=require('./model-logic.cjs')('logictruth',[...inputs,...gates],{number:Number})
 function step(row,element){
  return {element,bits:[...names.values()].map(n=>row[n]),states:nodes.filter(n=>row[n.bit]).map(n=>n.id),edges:[],value:!!row[root.bit]}
 }
 const walk={algorithm:'logic',kind,source,variables:[...names.keys()]}
 if(kind==='truth')walk.steps=table.rows.map(row=>step(row))
 else{
  if(!Object.hasOwn(sets,domain)||!sets[domain].length||sets[domain].length>32)throw RangeError('Use a universe of 1 through 32 members')
  const universe=sets[domain]
  for(const name of names.keys())if(!Object.hasOwn(sets,name)||sets[name].some(v=>!universe.includes(v)))throw TypeError('Interpret '+name+' as a subset of the universe')
  walk.steps=universe.map(e=>{
   const index=walk.variables.reduce((n,name)=>2*n+Number(sets[name].includes(e)),0)
   return step(table.rows[index],e)
  })
  walk.value=kind==='forall'?walk.steps.every(s=>s.value):walk.steps.some(s=>s.value)
 }
 return {nodes,edges,layers,layout:'tree',walk}
}

function panel(walk,width,height,colors,text,scale){
 const quantified=walk.kind!=='truth'
 const formula=walk.source.replaceAll('->','→').replaceAll('!','¬').replaceAll('&','∧').replaceAll('|','∨')
 const columns=[...quantified?['x']:[],...walk.variables,formula]
 const rows=walk.steps.map(s=>[...quantified?[s.element]:[],...s.bits.map(String),s.value?'1':'0'])
 const sizes=columns.map((c,i)=>Math.max(34,...[c,...rows.map(row=>row[i])].map(v=>v.length*12+16))*scale)
 const total=sizes.reduce((a,b)=>a+b),row=25*scale
 if(total>width-12)throw RangeError('Shorten the formula, element or predicate names to fit the truth table')
 const x=(width-total)/2
 function line(values,i){
  let at=x
  return values.map((value,j)=>{
   const cx=at+sizes[j]/2
   at+=sizes[j]
   return text(value,[cx,height+(i+1)*row],16*scale,i?colors.ink:colors.primary)
  }).join('')
 }
 const statement=(walk.kind==='forall'?'∀':'∃')+'x ('+formula.replace(/[A-Za-z]\w*/g,v=>v+'(x)')+') = '+Number(walk.value)
 const footer=quantified?text(statement,[width/2,height+(rows.length+2)*row],Math.min(16*scale,(width-8)/statement.length),walk.value?colors.secondary:colors.warning):''
 const body=line(columns,0)+rows.map((r,i)=>line(r,i+1)).join('')+footer
 return {height:height+Math.ceil((rows.length+(quantified?3:2))*row),body,marker:i=>'<rect data-truth-row="'+i+'" x="'+x+'" y="'+(height+(i+1.5)*row)+'" width="'+total+'" height="'+row+'" fill="'+(walk.steps[i].value?colors.secondary:colors.warning)+'" fill-opacity=".14"/>'}
}
module.exports={build,panel}
