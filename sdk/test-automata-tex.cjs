'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {sampleDrawing}=require('./index.cjs')
const sample=(s,t=1)=>sampleDrawing(s,t)
const math=String.raw
test('measured labels and named transitions preserve the input alphabet',()=>{
 const src=math`graph();mathjax();layer(q_0);layer(q_1);initial(q_0);final(q_1);e:q_0->q_1("a");run("a");table()`
 const a=sample(src),b=sample(src+math`;tex(e,"a,\; \frac{1}{2}\leq x\leq \sqrt{10}")`)
 assert.ok(b.observations.walk.accepted)
 assert.equal(b.observations.transition.symbol,'a')
 assert.ok(b.observations.nodes[1].at[0]>a.observations.nodes[1].at[0])
 assert.match(b.svg,/data-mml-node="mfrac"/)
 assert.doesNotMatch(b.svg,/<text|<script|foreignObject/)
})
test('silent closure starts from all scoped members, with Cartesian expansion',()=>{
 const src=math`graph();mathjax();layer(A.q_0,B.q_0);layer(A.q_1,B.q_1);set(I,A.q_0,B.q_0);set(F,A.q_1,B.q_1);initial(I);final(F);I->F("\varepsilon");nfa("")`
 const obs=sample(src).observations
 assert.equal(obs.edges.length,4)
 assert.equal(obs.activeStates.length,4)
 assert.ok(obs.walk.accepted)
 assert.deepEqual(obs.nodes.map(n=>n.label),['q_0','q_0','q_1','q_1'])
 assert.throws(()=>sample(src.replace('nfa','run')),/one initial/)
 assert.throws(()=>sample(src.replace('I,A.q_0','I,Z')),/Invalid state set/)
 assert.ok(sample(src.replace('varepsilon','epsilon')+';subsets()').observations.walk.accepted)
})
test('word paths work between states and around loops but never consume a letter',()=>{
 const src='graph();mathjax();layer(A);layer(B);initial(A);final(B);A~>B("a");A~>A("y")'
 const {svg,observations}=sample(src)
 assert.ok(observations.edges.every(e=>e.wordPath))
 assert.match(svg,/id="graph-edge-A-B"[^>]*><path [^>]*( L[^"]+){10}/)
 assert.throws(()=>sample(src+';nfa("a")'),/word path/)
})
test('diagonal trim and TeX transfer outside automata',()=>{
 const src=math`scene(400,300,1);load(notation,drafting);ink=#ffffff;D=drafting(ink);P=roundSite(50,50,18,0,ink);Q=point(200,250);E=joinSites(P.center,Q,20,10,ink,D.arrow);tex("\mathcal{P}(A,B)\;\cap C",E.mid,18,ink)`
 const {svg,observations}=sample(src)
 assert.deepEqual(observations.anchors['E.start'],[62,66])
 assert.deepEqual(observations.anchors['E.finish'],[194,242])
 assert.match(svg,/data-mml-node="math"/)
 assert.doesNotMatch(svg,/<text/)
})
test('unsupported macros and invalid TeX fail before producing a drawing',()=>{
 for(const bad of [math`\unknown`,math`\href{x}{y}`,math`\def\a{x}`,math`\frac{`]){
  assert.throws(()=>sample('graph();mathjax();layer(A);node(A,"'+bad+'")'),/TeX/)
 }
})
test('a shared ellipse closes both sections, with one inset only on the accepting side',()=>{
 for(const [rx,ry] of [[95,60],[108,79],[209,121]]){
  const {svg,observations:{anchors}}=sample('scene(540,346,1);load(notation);A=twoEnds(270,173,'+rx+','+ry+',#ffffff)')
  assert.deepEqual(anchors['A.left'],[270-rx,173])
  assert.deepEqual(anchors['A.right'],[270+rx,173])
  assert.equal(svg.match(/<ellipse /g).length,1)
  const paths=Array.from(svg.matchAll(/<path d="([^"]+)"/g),m=>m[1])
  assert.equal(paths.length,2)
  const ends=Array.from(paths[0].matchAll(/[ML] ([\d.]+) ([\d.]+)/g),m=>[+m[1],+m[2]])
  assert.equal(ends.length,4)
  for(const [x,y] of ends)assert.ok(Math.abs(((x-270)/rx)**2+((y-173)/ry)**2-1)<1e-8)
  assert.equal(ends[0][0],ends[1][0])
  assert.equal(ends[2][0],ends[3][0])
  assert.ok(ends[0][0]<270&&ends[2][0]>270)
  assert.match(paths[1],/^M .* A .* Z$/)
  assert.ok(Number(paths[1].split(' ')[1])>ends[2][0])
 }
})
