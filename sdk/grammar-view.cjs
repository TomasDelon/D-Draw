'use strict'
const measure=require('./typeset.cjs')
const ink='#e5ebee',mint='#79d8be',blue='#90caff',amber='#ffc078',muted='#a3afbf'
function token(x){
 if(x==='\\')return '\\backslash'
 if(x==='"')return '\\prime\\prime'
 if(x==='$')return '\\$'
 if(x===',')return '\\mathtt{[,]}'
 if(x==='ε')return x
 if(/[\\"]/.test(x))throw SyntaxError('Use grammar symbols without backslashes or quotes')
 const s=x.replace(/[{}%_&#]/g,'\\$&').replace(/\^/g,'\\wedge ').replace(/~/g,'\\sim ')
 return x.length>1?'\\mathrm{'+s+'}':s
}
const seq=a=>a.length?a.map(token).join('\\,'):'ε'
const set=a=>a.length?'\\{'+a.map(token).join(',\\,')+'\\}':'∅'
const rule=p=>token(p.lhs)+' → '+seq(p.rhs)
const bool=x=>x?'\\checkmark':'-'
const {picture,table}=require('./tex-table.cjs')
function chart(g){
 const cells=g.rows.flat(),n=Math.max(1,g.word.length)
 const label=c=>c.symbols.map(token).join(',')||'∅'
 const pitch=Math.ceil(38+20*Math.max(...cells.map(c=>measure(label(c)).width),...g.word.map(s=>measure(token(s)).width)))
 const {add,tex,source}=picture(36+pitch*n,90+n*57)
 const at=(a,b)=>[18+(a+b)*pitch/2,43+(n-(b-a))*57]
 if(cells.length>1)add(`cell=choice(${cells.length-1},0,${cells.length-1})`)
 for(const [i,c] of cells.entries()){
  const [x,y]=at(c.start,c.end||1)
  const parents=[]
  cells.forEach((p,j)=>{
   if(p.splits.some(s=>p.start===c.start&&s.at===c.end||s.at===c.start&&p.end===c.end))parents.push(j)
  })
  const color=i===cells.length-1?(g.accepted?mint:amber):c.symbols.length?ink:muted
  if(cells.length>1){
   const selected=[i,...parents].map(j=>'(cell=='+j+')').join('+')
   add(`onClick(cell,${i},"Span ${c.start} to ${c.end}")`,`roundRect(${x-pitch/2+3},${y-24},${pitch-6},48,5,${color},none,0,.05+.13*(${selected}))`)
  }
  tex(label(c),x,y,color)
  if(cells.length>1)add('end()')
 }
 for(const [i,s] of (g.word.length?g.word:['ε']).entries())tex(token(s),18+(i+.5)*pitch,38+n*57,blue)
 return source()
}
function view(g){
 switch(g.kind){
 case 'cyk':return chart(g)
 case 'firstFollow':return table(['X','\\mathrm{FIRST}(X)','\\mathrm{FOLLOW}(X)'],g.symbols.map(s=>[[token(s.name)],[set(s.first),mint],[set(s.follow)]]))
 case 'directors':return table(['p','\\mathrm{Dir}(p)','\\mathrm{Conflict}'],g.productions.map(p=>[[rule(p)],[set(p.directors)],[set(p.conflicts),p.conflicts.length?amber:muted]]))
 case 'useful':return table(['X','\\mathrm{Reach}_{G_{prod}}','\\mathrm{Productive}','\\mathrm{Useful}'],g.symbols.map(s=>[[token(s.name)],[bool(s.reachable)],[bool(s.productive)],[bool(s.useful),s.useful?mint:muted]]))
 case 'predict':return table(['\\mathrm{Stack}','\\mathrm{Input}','\\mathrm{Action}'],g.steps.map(s=>{
  const p=g.productions.find(p=>p.text===s.action)
  const action=p?rule(p):s.action.startsWith('match ')?'\\mathrm{match}\\;'+token(s.action.slice(6)):'\\mathrm{'+(s.action==='accept'?'accept':s.action.startsWith('conflict')?'conflict':'reject')+'}'
  return [[seq(s.stack)],[seq(s.input)],[action,p?ink:s.action==='accept'||s.action.startsWith('match ')?mint:amber]]
 }),true)
 default:{
  const row=(p,i)=>p?[rule(p),i===0?mint:ink]:['\\cdot',muted]
  return table(['G',"G'"],Array.from({length:Math.max(g.productions.length,g.transformed.length)},(_,i)=>[row(g.productions[i],i),row(g.transformed[i],i)]))
 }
 }
}
function transform(source){
 const grammar=require('./cfg.cjs').analyse(source)
 return {source:view(grammar),observations:{grammar}}
}
module.exports={transform,token}

// Keep the editable intermediate grammar separate from the displayed relation.
function fromMachine(input){
 const converted=require('./machine-grammar.cjs').transform(input)
 if(!converted)throw SyntaxError('Use toGrammar() without arguments')
 const {source,observations}=converted
 const m=observations.machineGrammar
 m.source=source
 const names=new Map(m.states.map(s=>[s.variable,token(s.id)]))
 const rows=m.productions.map(p=>{
  const [last]=p.rhs.slice(-1)
  const event=p.rhs.length===2?token(p.rhs[0]):'ε'
  const from=names.get(p.lhs)
  const edge=p.origin.initial?'\\to '+names.get(last):p.origin.final?from+'\\in F':
   p.origin.dead?'\\delta('+from+',\\cdot)=∅':from+'\\overset{'+event+'}{\\longrightarrow}'+names.get(last)
  return [[edge],[rule(p),mint]]
 })
 return {source:table(['\\mathcal A','G'],rows),observations}
}
module.exports.fromMachine=fromMachine
