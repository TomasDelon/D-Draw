'use strict'
const {readGrammar}=require('./cfg.cjs')
const typeset=require('./typeset.cjs')

// Internal integer symbols share production suffixes. Every successful
// alternative is stored once per span and split, even in a nullable cycle.
function forest({productions,names,start,word,choice}){
 const rules=[]
 let aux=0
 for(const p of productions){
  const rhs=[...p.rhs]
  while(rhs.length>2){
   const tail=rhs.splice(-2)
   rules.push({lhs:aux,rhs:tail})
   rhs.push(aux++)
  }
  rules.push({lhs:p.lhs,rhs,rule:p})
 }
 const n=word.length
 const chart=Array.from({length:n+1},()=>Array.from({length:n+1},()=>new Map()))
 function add(label,i,j,parts,rule){
  const cell=chart[i][j]
  if(!cell.has(label))cell.set(label,{label,i,j,edges:[]})
  cell.get(label).edges.push({parts,rule})
 }
 word.forEach((t,i)=>{if(!names.includes(t))add(t,i,i+1,[])})
 // Interior splits use strictly smaller spans. Boundary splits and units
 // close over the current cell, with its first edge a finite witness.
 for(let len=0;len<=n;len++)for(let i=0;i+len<=n;i++){
  const j=i+len,cell=chart[i][j]
  const seen=new Set(),leftBoundary=new Set(),rightBoundary=new Set()
  let previous=-1
  while(previous!==cell.size){
   const first=previous===-1
   previous=cell.size
   for(const p of rules){
    const [a,b]=p.rhs
    if(a===undefined){
     if(first&&!len)add(p.lhs,i,j,[],p.rule)
    }else if(b===undefined){
     if(cell.has(a)&&!seen.has(p)){
      add(p.lhs,i,j,[cell.get(a)],p.rule)
      seen.add(p)
     }
    }else{
     for(let k=i;k<=j;k++){
      if(!first&&i<k&&k<j)continue
      const left=chart[i][k].get(a),right=chart[k][j].get(b)
      if(!left||!right)continue
      if(k===i||k===j){
       const boundary=k===i?leftBoundary:rightBoundary
       if(boundary.has(p))continue
       boundary.add(p)
      }
      add(p.lhs,i,j,[left,right],p.rule)
     }
    }
   }
  }
 }
 const root=chart[0][n].get(start)
 if(!root)throw RangeError('No parse for the input word')
 // All edges are productive. A reachable cycle can be traversed any
 // number of times before taking the finite witness for the same span.
 function count(node){
  if(node.active)return Infinity
  if(node.total!==undefined)return node.total
  node.active=true
  let sum=0
  for(const edge of node.edges){
   edge.size=edge.parts.reduce((n,part)=>n*count(part),1)
   sum+=edge.size
   if(!Number.isSafeInteger(sum)&&sum!==Infinity)sum=Number.MAX_SAFE_INTEGER+1
  }
  node.active=false
  return node.total=sum
 }
 const total=count(root)
 if(total!==Infinity&&!Number.isSafeInteger(total))throw RangeError('Too many trees to count exactly')
 if(choice>total||total===Infinity&&choice!==1)
  throw RangeError(total===Infinity?'Choose index 1 for the finite witness of an infinite family':'Choose a tree from 1 to '+total)
 const nodes=[]
 function visit(item,rank,depth){
  let edge=item.edges[0]
  if(total!==Infinity){
   for(const candidate of item.edges){
    if(rank<candidate.size){edge=candidate;break}
    rank-=candidate.size
   }
  }
  const main=typeof item.label==='string'
  const node={id:nodes.length,label:item.label,span:[item.i,item.j],depth,children:[]}
  if(main){
   if(nodes.length>=64)throw RangeError('Tree exceeds 64 nodes')
   nodes.push(node)
   if(edge.rule)node.rule=edge.rule.id
  }
  const [a,b]=edge.parts
  if(a){
   const stride=total===Infinity||!b?1:b.total
   node.children.push(...visit(a,Math.floor(rank/stride),depth+Number(main)))
   if(b)node.children.push(...visit(b,rank%stride,depth+Number(main)))
  }else if(edge.rule){
   node.children.push(...visit({label:'ε',i:item.i,j:item.i,edges:[{parts:[],size:1}]},0,depth+1))
  }
  return main?[node.id]:node.children
 }
 visit(root,choice-1,0)
 return {count:total===Infinity?'infinite':total,nodes}
}

function witness(data,nodes){
 const {kind,productions,word}=data
 const steps=[],pending=[0],forest=[],form=[0]
 const labels=ids=>ids.map(id=>nodes[id].label)
 let cursor=0
 function record(node,action){
  const input=word.slice(cursor)
  if(kind==='bottomUp')steps.push({node,action,input,stack:labels(forest),forest:[...forest]})
  else steps.push({node,action,input,stack:labels(pending),form:labels(form)})
 }
 function walk(id){
  const {label,rule,children}=nodes[id]
  if(label==='ε')return
  const p=productions[rule-1]
  if(kind==='bottomUp'){
   for(const child of children)walk(child)
   record(id,p?'reduce '+p.text:'shift '+label)
   if(p)forest.splice(forest.length-p.rhs.length,p.rhs.length,id)
   else {forest.push(id);cursor++}
  }else{
   record(id,p?p.text:'match '+label)
   pending.shift()
   if(p){
    const live=children.filter(k=>nodes[k].label!=='ε')
    form.splice(cursor,1,...live)
    pending.unshift(...live)
   }else cursor++
   for(const child of children)walk(child)
  }
 }
 walk(0)
 record(null,'accept')
 return steps
}

// Restrict interpolation to literal symbols. Never pass a token through as
// an authored TeX command or a piece of scene source.
function formula(s){
 if(!/^[\p{L}\p{N}.,:;!?+*/=<>_()' →|-]+$/u.test(s))
  throw SyntaxError('Use letters, numbers and simple punctuation in grammar tree symbols')
 return s.split(' ').map(t=>t==='ε'||t==='→'?t:'\\mathrm{'+t.replaceAll('_','\\_')+'}').join('\\;')
}

function paint({nodes,steps,kind,count,choice},difference){
 const bottom=kind==='bottomUp'
 const out=[]
 const ink='#e5ebee',accent='#79d8be'
 function tex(f,x,y,size,color=ink){
  out.push('tex("'+f+'",'+[Math.round(x),Math.round(y),size,color]+')')
 }
 function measure(f,size){return Math.ceil(typeset(f).width*size)}
 const levels=Math.max(...nodes.map(n=>n.depth))
 function size(id){
  const node=nodes[id]
  const labels=measure(formula(node.label),20)+26
  return node.width=Math.max(labels,node.children.reduce((w,k)=>w+size(k),0))
 }
 const treeWidth=Math.max(270,size(0)+26)
 function place(id,left){
  const node=nodes[id]
  node.x=Math.round(left+node.width/2)
  node.y=80+56*(node.children.length?node.depth:levels)
  let x=node.x-node.children.reduce((w,k)=>w+nodes[k].width,0)/2
  for(const k of node.children){
   place(k,x)
   const child=nodes[k]
   x+=child.width
   // Branch above the next label row, then descend within the leaf's own column.
   const elbow=child.y>node.y+56?',L('+child.x+','+(node.y+41)+')':''
   out.push('path(none,#8fa7b8,1.5,1,M('+node.x+','+(node.y+15)+')'+elbow+',L('+child.x+','+(child.y-15)+'))')
  }
 }
 place(0,(treeWidth-nodes[0].width)/2)
 const total=count==='infinite'?'\\infty':count
 tex('\\mathrm{Tree}\\;'+choice+'\\;/\\;'+total,treeWidth/2,36,19,'#90caff')
 for(const node of nodes){
  const {id,x,y,label}=node
  const f=formula(label),width=measure(f,20)+15
  const active=steps.findIndex(s=>s.node===id)
  const indices=steps.flatMap((s,i)=>s.forest?.includes(id)?[i]:[])
  function highlight(begin,end,color){
   out.push('roundRect('+[x-Math.floor(width/2),y-15,width,30,7,color,'none',0,
    'step('+begin+',row)-step('+end+',row)']+')')
  }
  if(id===difference)out.push('roundRect('+[x-Math.floor(width/2),y-15,width,30,7,'#735923']+')')
  if(indices.length)highlight(indices[0],indices.at(-1)+1,'#195148')
  if(active>=0)highlight(active,active+1,'#735923')
  tex(f,x,y,20,node.children.length?ink:accent)
 }
 if(difference!==undefined)return {out,width:treeWidth,height:120+levels*56}
 const titles=bottom?['Stack','Input','Action']:['Form','Stack','Input','Action']
 const sequence=tokens=>tokens.join(' ')||'ε'
 const rows=steps.map(s=>[...(bottom?[]:[sequence(s.form)]),sequence(s.stack),sequence(s.input),s.action].map(formula))
 let left=treeWidth+12
 const centers=titles.map((title,i)=>{
  const width=Math.max(measure(formula(title),17),...rows.map(r=>measure(r[i],16)))+30
  left+=width
  return left-width/2
 })
 const width=Math.ceil(left+16),height=Math.max(120+levels*56,68+steps.length*33)
 if(Math.max(width,height)>4096)throw RangeError('Tree and trace exceed 4096 scene units. Use a smaller input.')
 out.push('rect('+treeWidth+',19,1,'+(height-38)+',#394a56)')
 out.push('roundRect('+(treeWidth+12)+',52+row*33,'+(left-treeWidth-12)+',32,6,#46381f)')
 titles.forEach((title,i)=>tex(formula(title),centers[i],32,17,accent))
 rows.forEach((row,i)=>row.forEach((f,j)=>tex(f,centers[j],68+33*i,16)))
 return ['scene('+[width,height,steps.length]+')','once()','poster('+(steps.length-.5)+')',
  'row=min(floor(t),'+(steps.length-1)+')','observe(row,row)','rect(0,0,'+width+','+height+',#101010)',...out].join('\n')
}

function transform(source){
 if(!source.startsWith('graph()')||!/^\s*(parseTokens|bottomUp)\s*\(/.test(require('./graph.cjs').graphCommands(source).at(-1)))return
 const data=readGrammar(source)
 const {kind,word,choice}=data
 const {nodes,count}=forest(data)
 const steps=witness(data,nodes)
 const grammarTree={kind,word,choice,count,nodes,steps}
 return {source:paint(grammarTree),observations:{grammarTree}}
}


// The first tree address with a different rule or split is the witness.
// Compare the actual symbol spans, including zero-length children.
function compare(source){
 const commands=require('./graph.cjs').graphCommands(source)
 const [raw,...choices]=require('./graph.cjs').readArgs(/^compareTrees\((.*)\)$/.exec(commands.pop())?.[1])
 if(choices.length!==2||choices.some(c=>!/^\d+$/.test(c)||!Number.isSafeInteger(+c)||+c<1)||+choices[0]===+choices[1])
  throw SyntaxError('Use compareTrees("word",i,j) with two distinct parse indices')
 const data=readGrammar(['graph()',...commands,'parseTokens('+raw+')'].join('\n'))
 const trees=choices.map(c=>({choice:+c,...forest({...data,choice:+c})}))
 function visit(a,b){
  const u=trees[0].nodes[a],v=trees[1].nodes[b]
  const spans=(i,n)=>n.children.map(k=>trees[i].nodes[k].span.join(':')).join(',')
  if(u.rule!==v.rule||spans(0,u)!==spans(1,v))return [a,b]
  for(let i=0;i<u.children.length;i++){
   const child=visit(u.children[i],v.children[i])
   if(child)return child
  }
 }
 const difference=visit(0,0)
 if(!difference)throw RangeError('Two distinct trees are required')
 const [left,right]=trees.map((t,i)=>paint({...t,steps:[]},difference[i]))
 const w=left.width+right.width,h=Math.max(left.height,right.height)
 const {add,source:finish}=require('./tex-table.cjs').picture(w,h)
 add(...left.out,'rect('+left.width+',18,1,'+(h-36)+',#394a56)','group('+left.width+',0,0,1,1)',...right.out,'end()')
 const span=trees[0].nodes[difference[0]].span
 return {source:finish(),observations:{comparison:{word:data.word,trees,difference,span}}}
}
module.exports={transform,compare}
