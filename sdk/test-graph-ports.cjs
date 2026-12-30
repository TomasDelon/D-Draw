'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const both='graph();mathjax();layer(A);layer(B);set(I,A,B);initial(I);final(B);A->B("a");nfa("a")'
test('a transition and the second initial marker have distinct tips',()=>{
 const {svg,observations}=sdk.sampleDrawing(both,0)
 const tips=[...svg.matchAll(/<path d="M[^"]+? L([\d.]+ [\d.]+) L[^"]+" fill="none" stroke="[^"]+" stroke-width="1.3"/g)].map(m=>m[1])
 assert.equal(new Set(tips).size,3)
 assert.deepEqual(observations.activeStates,['A','B'])
})
test('proof input shares graph TeX and fits wide nodes',()=>{
 const s=String.raw`graph();mathjax();premise(A,"(x : int) \in \Gamma");infer(B,"\Gamma \vdash x : int","var",A)`
 const {svg}=sdk.sampleDrawing(s,0)
 const height=+svg.match(/viewBox="0 0 [\d.]+ ([\d.]+)"/)[1]
 const circles=[...svg.matchAll(/<circle cx="[^"]+" cy="([\d.]+)" r="([\d.]+)"/g)]
 assert.ok(circles.length>=2)
 for(const [,y,r] of circles)assert.ok(y-r>=1&&+y+ +r<=height-1)
})
test('previous port placement also survives nested panel recovery',()=>{
 const previous=require('./generation.cjs').graphPorts
 const panels='panels()\n'+both+'\n---\n'+both
 const options={format:'static-svg'}
 assert.notEqual(previous(panels,options).svg,sdk.generateDiagram(panels,options).svg)
})
