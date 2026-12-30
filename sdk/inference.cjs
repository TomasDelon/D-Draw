'use strict'

// Textbook proof trees share graph statements and dependency checks. A shared
// premise is drawn once per use, so bound the unfolded tree before painting.
const {graphCommands,readArgs}=require('./graph.cjs')

function label(token){
 if(!token?.startsWith('"')||token.length<3||token.slice(1,-1).includes('"')||token.at(-2)==='\\')
  throw SyntaxError('Expected a nonempty quoted TeX expression without embedded quotes or a trailing backslash')
 return token.slice(1,-1).replace(/\\\\/g,'\\')
}

function parse(commands){
 let bars=false,mathjax=false,separator
 const rows=[]
 for(const command of commands){
  const [,op,raw]=command.match(/^(\w+)\((.*)\)$/)||[]
  const args=readArgs(raw)
  if(op==='mathjax'&&!args.length&&!mathjax){mathjax=true;continue}
  if(op==='bars'&&!bars&&args.length<=1){
   bars=true
   if(args.length)separator=label(args[0])
   continue
  }
  const [id,formula,...parents]=args
  const rule=op==='infer'&&parents[0]?.startsWith('"')?label(parents.shift()):undefined
  if(!(op==='premise'&&args.length===2||op==='infer'&&parents.length))
   throw SyntaxError('Use premise(A,"P"), infer(B,"Q",["rule",]A,...) and bars()')
  if(![id,...parents].every(v=>/^\w{1,32}$/.test(v??'')))throw SyntaxError('Expected a proof identifier')
  rows.push({id,label:label(formula),parents,...rule&&{rule}})
 }
 const {walk}=require('./graph-grammar.cjs').proof(rows)
 const used=new Set(rows.flatMap(r=>r.parents))
 const roots=rows.filter(r=>!used.has(r.id)).map(r=>r.id)
 if(separator&&roots.length<2)throw SyntaxError('A separator requires multiple proof roots')
 return {rows,roots,...separator&&{separator},validity:walk.validity}
}

function measure(text,size){
 const g=require('./typeset.cjs')(text)
 return {text,size,width:g.width*size,ascent:g.ascent*size,depth:g.depth*size}
}

// All extents are relative to the midpoint of the conclusion baseline.
// Keep sibling subtrees apart, then center the rule under just the immediate
// premises. This keeps a broad upper derivation from stretching a unary bar.
function layout({rows,roots,separator}){
 const byId=new Map(rows.map(r=>[r.id,r]))
 let count=0
 function tree(id){
  if(++count>128)throw RangeError('Proof expands to more than 128 occurrences')
  const row=byId.get(id),formula=measure(row.label,25)
  const half=formula.width/2
  const node={id,formula,left:half,right:half,top:formula.ascent,bottom:formula.depth}
  if(!row.parents.length)return node
  const children=row.parents.map(tree)
  let cursor=0
  for(const c of children){
   c.x=cursor+c.left
   cursor=c.x+c.right+35
  }
  const first=children[0],last=children.at(-1)
  const start=first.x-first.formula.width/2,end=last.x+last.formula.width/2
  for(const c of children)c.x-=(start+end)/2
  const span=Math.max(half,(end-start)/2)+8
  const rule=row.rule?measure(/^[a-zA-Z0-9 -]+$/.test(row.rule)?'\\text{'+row.rule+'}':row.rule,17):null
  const barY=-formula.ascent-10
  const childY=barY-10-Math.max(...children.map(c=>c.bottom))
  const radius=rule?(rule.ascent+rule.depth)/2:0
  return {...node,children,rule,span,barY,childY,
   top:Math.max(-barY+radius,...children.map(c=>c.top-childY)),
   bottom:Math.max(formula.depth,barY+radius),
   left:Math.max(span,first.left-first.x),
   right:Math.max(span+(rule?10+rule.width:0),last.x+last.right)}
 }
 const trees=roots.map(tree),join=separator?measure(separator,26):null
 let x=25
 for(const t of trees){
  t.x=x+t.left
  x=t.x+t.right+50+(join?.width||0)
 }
 const baseline=24+Math.max(join?.ascent||0,...trees.map(t=>t.top))
 const width=Math.ceil(trees.at(-1).x+trees.at(-1).right+25)
 const height=Math.ceil(baseline+Math.max(join?.depth||0,...trees.map(t=>t.bottom))+24)
 if(Math.max(width,height)>4096)throw RangeError('Proof exceeds 4096 scene units. Split the derivation.')
 return {trees,join,width,height,baseline}
}

function transform(source){
 if(!source.startsWith('graph()')||!source.includes('bars('))return
 const commands=graphCommands(source)
 if(!commands.some(c=>c.startsWith('bars(')))return
 const proof=parse(commands)
 const {trees,join,width,height,baseline}=layout(proof)
 const out=['scene('+width+','+height+',1)','rect(0,0,'+width+','+height+',#101010)']
 const occurrences=[]
 const n=x=>Math.round(x*100)/100
 function tex(g,x,y,color){
  out.push('tex("'+g.text+'",'+[n(x),n(y),g.size,color]+')')
 }
 function draw(t,x,y,root=false){
  const {formula:f,span,rule}=t
  const mark={id:t.id,x:n(x),baseline:n(y)}
  occurrences.push(mark)
  tex(f,x,y+(f.depth-f.ascent)/2,root?'#90caff':'#e5ebee')
  if(!t.children)return
  const bar=y+t.barY
  mark.bar=[n(x-span),n(bar),n(x+span)]
  out.push('rect('+[n(x-span),n(bar-.8),n(2*span),1.6,'#a1b7c7']+')')
  if(rule)tex(rule,x+span+10+rule.width/2,bar,'#79d8be')
  for(const c of t.children)draw(c,x+c.x,y+t.childY)
 }
 for(const t of trees){
  draw(t,t.x,baseline,true)
  if(join&&t!==trees.at(-1))tex(join,t.x+t.right+25+join.width/2,baseline+(join.depth-join.ascent)/2,'#79d8be')
 }
 return {source:out.join('\n'),observations:{proof:{...proof,occurrences}}}
}
module.exports={transform}
