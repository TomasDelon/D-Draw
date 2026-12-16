'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const sdk=require('../sdk')
const read=n=>fs.readFileSync(path.join(__dirname,'../sdk/examples/verification/automata/'+n+'.dd'),'utf8')
const sample=(input,t=1)=>sdk.sampleDrawing(input,t).observations
const dfa=read('01'),nfa=read('02')
assert.equal(sample(dfa).walk.accepted,true)
assert.equal(sample(dfa.replace('101101','10110')).walk.accepted,false)
assert.deepEqual(sample(nfa,0).activeStates,['A','B','C'])
assert.deepEqual(sample(nfa,.5).activeStates,['B','C'])
assert.deepEqual(sample(nfa).activeStates,['D'])
const graphSources=[dfa,nfa,nfa+'subsets()',nfa+'minimize()']
for(const s of graphSources.slice(2)){
 const {walk}=sample(s)
 assert.equal(walk.subsets.length,4)
 assert.equal(new Set(walk.classes).size,3)
 for(const w of ['','a','aaa','b','c','aaab','aaac','aba','ca']){
  const k=[...w].reduce((i,c)=>walk.subsets[i].next[walk.alphabet.indexOf(c)],0)
  assert.equal(walk.subsets[k].accepting,/^a*[bc]$/.test(w))
  assert.equal(sample(s.replace('aaac',w)).walk.accepted,walk.subsets[k].accepting)
 }
}
assert.equal(sample(graphSources[3]).walk.distinguish[0][1],null)
assert.throws(()=>sample(dfa.replace('initial(E)','initial(E,O)')),/one initial/)
const stack='graph();layer(P);layer(Q);layer(F);initial(P);final(F);a:P->P("a,Z→AZ");b:P->P("a,A→AA");c:P->Q("b,A→ε");d:Q->Q("b,A→ε");e:Q->F("ε,Z→ε");stack("aabb","Z")'
assert.equal(sample(stack).walk.accepted,true)
assert.throws(()=>sample(stack.replace('aabb','(())')),/Use letters, digits or underscore/)
const ids=["07","08","09","10","11","12","13","16"],src=ids.map(read)
const anchors=s=>sample(s).anchors
assert.deepEqual(anchors(src[0])['P.mid'],[269,241])
assert.deepEqual(anchors(src[0].replace('393,241,-1','415,201,-1'))['P.mid'],[280,221])
const shifted=src[4].replace('416,173','410,161')
assert.deepEqual(anchors(shifted)['B.left'],[312,161])
assert.ok(sdk.sampleDrawing(shifted,0).svg.includes('L 318 161'))
for(const [x,y] of [[120,180],[80,40]]){
 const test='scene(400,220,1);load(notation,drafting);D=drafting(#ffffff);P=wavy(point(260,80),point('+x+','+y+'),#ffffff,D.arrow)'
 assert.deepEqual(anchors(test)['P.mid'],[(260+x)/2,(80+y)/2])
}
const out=path.resolve(__dirname,'../output/automata-composition')
fs.mkdirSync(out,{recursive:true})
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const cards=[]
for(const [i,input] of [...src,...graphSources,stack].entries()){
 for(const format of ['static-svg','interactive-svg','animated-svg']){
  const rev=sdk.createRevision(input,{format,theme:'dark'})
  const portable=sdk.shareRevision(rev.manifest,rev.artifact)
  const recovered=sdk.recoverRevision(portable)
  assert.equal(recovered.manifest.source.input,input)
  assert.ok(recovered.artifact===rev.artifact)
  if(i>=src.length||format!=='interactive-svg')continue
  assert.doesNotMatch(rev.artifact,/<text\b|<image\b|foreignObject/)
  fs.writeFileSync(path.join(out,ids[i]+'.svg'),portable)
  cards.push(`<section><iframe title="Study ${ids[i]}" sandbox="allow-scripts" src="data:image/svg+xml;base64,${Buffer.from(portable).toString('base64')}"></iframe><pre hidden>${esc(input)}</pre><button aria-pressed="false" aria-label="Toggle D Draw source">&lt;/&gt;</button></section>`)
 }
}
fs.writeFileSync(path.join(out,'index.html'),`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Automata · Composition</title><style>
*{box-sizing:border-box}body{margin:0;padding:8px;background:#090a0b;color:#e6ebef}main{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;max-width:1220px;margin:auto}
section{position:relative;aspect-ratio:540/346;border-radius:9px;overflow:hidden;background:#101113}
iframe,pre{position:absolute;inset:0;width:100%;height:100%;margin:0;border:0}
pre{overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;padding:35px 15px 15px;font:12px/1.6 monospace}
button{position:absolute;top:6px;right:6px;color:#b9c9d2;background:#101113;border:none;padding:7px;cursor:pointer;opacity:0}
section:hover button,button:focus-visible,button[aria-pressed=true]{opacity:1}
@media(hover:none){button{opacity:1}}@media(max-width:620px){main{grid-template-columns:1fr}}
</style><main>${cards.join('')}</main><script>
for(const b of document.querySelectorAll('button'))b.onclick=()=>{
 const [frame,pre]=b.parentElement.children
 frame.hidden=!frame.hidden;pre.hidden=!frame.hidden;b.setAttribute('aria-pressed',String(frame.hidden))
}
</script></html>`)
console.log('Eight notation studies, five executable probes and 39 portable round trips passed')
