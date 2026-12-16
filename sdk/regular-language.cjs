// Position automaton. Each literal occurrence owns one state. Its outgoing
// edges lead to every literal that can immediately follow it in a word.
function positions(pattern){
 const symbols=[null],follow=[new Set()],tokens=[...pattern]
 let i=0
 const union=(a,b)=>new Set([...a,...b])
 const link=(ends,starts)=>{for(const end of ends)for(const start of starts)follow[end].add(start)}
 const fail=()=>{throw SyntaxError('Invalid regular expression at position '+(i+1))}
 function sequence(){
  let seq
  while(i<tokens.length&&![')', '|'].includes(tokens[i])){
   let term
   const c=tokens[i++]
   if(c==='('){
    term=choice()
    if(tokens[i++]!==')')fail()
   }else if(c==='ε')term={empty:true,first:new Set(),last:new Set()}
   else{
    if(!/^[\p{L}\p{N}]$/u.test(c))fail()
    if(symbols.length>=64)throw RangeError('Regular expression exceeds 63 literal positions')
    const index=symbols.length
    symbols.push(c);follow.push(new Set())
    term={empty:false,first:new Set([index]),last:new Set([index])}
   }
   if(['*','+','?'].includes(tokens[i])){
    const kind=tokens[i++]
    if(kind!=='?')link(term.last,term.first)
    if(kind!=='+')term.empty=true
   }
   if(!seq)seq=term
   else{
    link(seq.last,term.first)
    seq={empty:seq.empty&&term.empty,first:seq.empty?union(seq.first,term.first):seq.first,
     last:term.empty?union(seq.last,term.last):term.last}
   }
  }
  if(!seq)fail()
  return seq
 }
 function choice(){
  let left=sequence()
  while(tokens[i]==='|'){
   i++
   const right=sequence()
   left={empty:left.empty||right.empty,first:union(left.first,right.first),last:union(left.last,right.last)}
  }
  return left
 }
 const root=choice()
 if(i!==tokens.length)fail()
 follow[0]=root.first
 const edges=[],layers=[['0']],depth=[0],queue=[0]
 for(const u of queue)for(const v of follow[u]){
  if(edges.length===256)throw RangeError('Regular expression exceeds 256 transitions')
  edges.push({from:String(u),to:String(v),id:u+'-'+v,directed:true,label:symbols[v],role:'muted',style:'solid',side:null,bend:null})
  if(depth[v]===undefined){
   depth[v]=depth[u]+1
   ;(layers[depth[v]]??=[]).push(String(v))
   queue.push(v)
  }
 }
 return {layers,edges,final:[...root.last,...root.empty?[0]:[]].map(String)}
}
// A table cell is null until a suffix separates the pair. Propagate
// backwards one character at a time to obtain shortest distinguishing words.
function distinguish({subsets,alphabet}){
 const table=subsets.map(a=>subsets.map(b=>a.accepting===b.accepting?null:''))
 for(let depth=1;depth<subsets.length;depth++){
  const pending=[]
  for(let i=0;i<subsets.length;i++)for(let j=0;j<i;j++){
   if(table[i][j]!==null)continue
   for(const [k,s] of alphabet.entries()){
    const tail=table[subsets[i].next[k]][subsets[j].next[k]]
    if(tail!==null){pending.push([i,j,s+tail]);break}
   }
  }
  if(!pending.length)break
  for(const [i,j,w] of pending)table[i][j]=table[j][i]=w
 }
 return table
}
module.exports={positions,distinguish}

// Keep source state sets visible even when the transition columns refer
// to their equivalence classes. The highlighted row follows the NFA.
module.exports.panel=function panel(walk,minimized,svg,width,height,colors,text,scale,nodes){
 const {subsets,classes,alphabet}=walk
 const labels=nodes?subsets.map(s=>s.states.length?'\\{'+s.states.map(id=>nodes.find(n=>n.id===id).label).join(',')+'\\}':'∅'):subsets.map(s=>s.states.length?'{'+s.states.join(', ')+'}':'∅')
 const size=16*scale,row=Math.ceil(2*size),cell=3*size
 const left=Math.max(...labels.map(s=>nodes?require('./typeset.cjs')(s).width:[...s].length*.84))*size+24
 if(left>1200)throw RangeError('Shorten state identifiers for the subset table')
 const span=left+cell*(alphabet.length+1),w=Math.ceil(Math.max(width,span+32)),x=(w-span)/2
 const h=Math.ceil(height+(subsets.length+1)*row+16)
 const y=i=>height+(i+1.5)*row
 const id=i=>(minimized?'C':'S')+(nodes?'_{':'')+(minimized?classes[i]:i)+(nodes?'}':'')
 const cellX=j=>x+left+(j+1.5)*cell
 function entry(s,cx,cy,color){return text(s,[cx,cy],size,color)}
 let body=entry('Q',x+left/2,y(-1),colors.muted)+entry(minimized?'C':'S',cellX(-1),y(-1),colors.muted)
 alphabet.forEach((s,j)=>{body+=entry(s,cellX(j),y(-1),colors.ink)})
 subsets.forEach((s,i)=>{
  body+='<g data-subset-row="'+i+'">'+entry(labels[i],x+left/2,y(i),colors.ink)
  body+=entry(id(i)+(s.accepting?(nodes?'^{*}':'*'):''),cellX(-1),y(i),s.accepting?colors.secondary:colors.ink)
  s.next.forEach((v,j)=>{body+=entry(id(v),cellX(j),y(i),colors.ink)})
  body+='</g>'
 })
 const active=walk.steps.map(s=>subsets.findIndex(row=>row.states.join(',')===s.states.join(',')))
 const marker=i=>'<rect data-active-subset="'+active[i]+'" x="'+x+'" y="'+(y(active[i])-row/2)+'" width="'+span+'" height="'+row+'" rx="4" fill="'+colors.secondary+'" fill-opacity=".12" stroke="'+colors.secondary+'"/>'
 const framed=svg.replace('viewBox="0 0 '+width+' '+height+'"','viewBox="0 0 '+w+' '+h+'"')
  .replace('<rect width="'+width+'" height="'+height+'"','<rect width="'+w+'" height="'+h+'"')
  .replace('</svg>',()=>'<g font-family="serif">'+body+'</g></svg>')
 return {active,marker,framed}
}
