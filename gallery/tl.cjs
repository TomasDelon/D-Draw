'use strict'
const fs=require('node:fs'),path=require('node:path')
const groups={
 foundations:'Language foundations',words:'Patterns and scanning',finite:'Finite constructions',
 grammar:'Grammars and parsing',semantics:'Attributes and environments',proofs:'Types and inference',types:'Type constraints'
}
const titles={
 balanced:'Equal counts by induction',descent:'Recursive descent and error recovery',
 table:'Parity of b and the transition table',ambiguity:'Two parse trees for one expression',
 'slr-conflict':'Shift or reduce on the same lookahead',slr:'SLR parsing with a left-recursive rule',
 application:'Unifying the argument and result types','self-application':'Self application and the occurs check',
 cyk:'CYK chart for a sentence',cnf:'Chomsky normal form',useful:'Pruning nonproductive grammar paths',
 'first-follow':'FIRST and FOLLOW with a nullable tail',directors:'Overlapping LL(1) prediction sets',
 'from-machine':'From transitions to right-linear rules',regular:'From regular rules to a machine',
 'parse-tokens':'Leftmost derivation with empty leaves',association:'Left and right association, first parse',
 'bottom-up':'Bottom-up reductions, second parse',precedence:'Multiplication binds before addition',
 'live-variables':'Liveness at a control-flow join',attributes:'Attributes before and after removing left recursion',
 'fixed-point':'Transitive closure by iteration',hierarchy:'The Chomsky hierarchy',closure:'Language closure properties',
 prefix:'Prefix invariant of a binary word','paired-pumping':'Pumping two pieces of a context-free word',
 'suffix-witness':'Distinguishing prefixes by a suffix',compiler:'From source tokens to machine code'
}
function entries(){
 const rows=[]
 for(const [dir,group] of Object.entries(groups)){
  const folder=path.join(__dirname,'../sdk/examples/tl',dir)
  if(!fs.existsSync(folder))continue
  for(const name of fs.readdirSync(folder).filter(n=>n.endsWith('.dd')).sort()){
   const source=fs.readFileSync(path.join(folder,name),'utf8').trim()
   const slug=name.slice(0,-3)
   const title=source.match(/\btitle\("([^"]+)"\)/)?.[1]??titles[slug]??slug.replaceAll('-',' ').replace(/^./,x=>x.toUpperCase())
   rows.push({id:'tl-'+dir+'-'+slug,file:'tl/'+dir+'/'+name,source,title,group,discipline:'Graphs and automata'})
  }
 }
 return rows
}
module.exports={entries}
