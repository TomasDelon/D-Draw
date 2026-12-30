'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const sdk=require('./index.cjs')
const dir=__dirname+'/examples/tl/foundations/'
const load=name=>fs.readFileSync(dir+name+'.dd','utf8')
const run=name=>sdk.compileProgram(load(name))
test('foundation examples render offline',()=>{
 for(const file of fs.readdirSync(dir).filter(s=>s.endsWith('.dd'))){
  const source=load(file.slice(0,-3))
  const {svg}=sdk.compileSampler(source)(0)
  assert.match(svg,/<path/)
  assert.doesNotMatch(svg,/NaN|Infinity|<text/)
  if(source.includes('drag('))assert.match(sdk.generateDiagram(source,{format:'interactive-svg'}).svg,/<script/)
 }
})
test('paired pumping keeps both blocks in step and both regular cuts preserve (ab)*',()=>{
 const pair=run('paired-pumping'),regular=run('regular-pumping')
 for(let i=0;i<5;i++){
  assert.deepEqual(pair(0,{d:260+i*100}),{exponent:i,left:i+3,right:i+3})
  for(const a of [0,1]){
   const w='ababab'
   const pumped=w.slice(0,a)+w.slice(a,a+2).repeat(i)+w.slice(a+2)
   assert.match(pumped,/^(ab)*$/)
   assert.deepEqual(regular(0,{d:320+i*100,cut:130+a*100}),{prefix:a,exponent:i,length:pumped.length})
  }
 }
})
test('prefix invariant, witnesses and quantified choices',()=>{
 const prefix=run('prefix'),quant=run('quantifiers'),suffix=run('suffix-witness')
 for(let i=0;i<=8;i++){
  const count=[...'10110010'.slice(0,i)].filter(x=>x==='1').length
  assert.deepEqual(prefix(0,{d:85+i*70}),{prefix:i,parity:count%2})
 }
 for(let i=0;i<4;i++){
  const {candidate,counterexample,witness}=quant(0,{d:142+46*i})
  assert.equal(candidate+witness,3)
  assert.notEqual(candidate+counterexample,3)
  assert.deepEqual(suffix(0,{d:180+65*i}),{position:i+1,suffix:i,acceptU:Number('1101'[i])})
 }
})
test('new pairs stabilize in a cyclic graph and tree attributes propagate',()=>{
 const step=run('fixed-point'),tree=run('tree-induction')
 for(let i=0;i<=4;i++)assert.deepEqual(step(0,{cursor:340+80*i}),{iteration:i,newPairs:[0,4,4,1,0][i]})
 for(let i=0;i<3;i++)assert.deepEqual(tree(0,{d:70+120*i}),{level:i,newNodes:i?1:3,height:2,nodes:5})
})
