'use strict'
const assert=require('node:assert/strict')
const test=require('node:test')
const fs=require('node:fs')
const {transform}=require('./inference.cjs')
const typeset=require('./typeset.cjs')
const sdk=require('./index.cjs')
const examples=__dirname+'/examples/tl/proofs/'
const proof=body=>transform('graph();'+body+';bars()')

// Inspect generated marks independently from layout's subtree boxes.
function checkBounds(scene){
 const [head,paper,...marks]=scene.split('\n')
 const [,w,h]=head.match(/^scene\((\d+),(\d+),1\)$/)
 assert.equal(paper,'rect(0,0,'+w+','+h+',#101010)')
 const seen=[]
 for(const mark of marks){
  let x,y,width,height
  if(mark.startsWith('tex(')){
   const [,src,a,b,s]=mark.match(/^tex\("(.+)",([\d.]+),([\d.]+),(\d+),/)
   const glyph=typeset(src)
   width=s*glyph.width
   height=s*glyph.height
   x=a-width/2
   y=b-height/2
  }else [x,y,width,height]=mark.slice(5).split(',').map(Number)
  assert.ok(x>15&&y>15&&x+width<w-15&&y+height<h-15,mark)
  for(const other of seen)assert.ok(x+width<=other.x||y+height<=other.y||x>=other.right||y>=other.bottom,mark+' overlaps '+other.mark)
  seen.push({mark,x,y,right:x+width,bottom:y+height})
 }
}

for(const file of fs.readdirSync(examples).filter(f=>f.endsWith('.dd'))){
 test(file+' fits with disjoint formulas, labels and bars',()=>{
  const source=fs.readFileSync(examples+file,'utf8')
  const result=transform(source)
  checkBounds(result.source)
  const {svg,observations}=sdk.compileSampler(source)(0)
  assert.equal(observations.proof.validity,'asserted')
  assert.doesNotMatch(svg,/<text|<script/)
  assert.match(svg,/<path/)
 })
}

test('repeated references unfold in order and align sibling baselines',()=>{
 const {source,observations:{proof:p}}=proof(String.raw`infer(C,"Q",A,B,A);premise(A,"x");premise(B,"\frac{1}{y}")`)
 checkBounds(source)
 const [root,a,b,c]=p.occurrences
 assert.deepEqual(p.occurrences.map(t=>t.id),['C','A','B','A'])
 assert.equal(a.baseline,b.baseline)
 assert.equal(b.baseline,c.baseline)
 assert.ok(a.x<b.x&&b.x<c.x)
 assert.ok(root.bar[0]<a.x&&root.bar[2]>c.x)
})

test('legacy doubled backslashes and a quoted semicolon',()=>{
 const body='mathjax();premise(A,"\\Gamma");infer(B,"\\Gamma \\vdash x; y","Var",A)'
 assert.equal(proof(body).source,proof(body.replaceAll('\\','\\\\')).source)
 assert.equal(transform('graph();premise(A,"bars()");infer(B,"Q","rule",A)'),undefined)
})

test('parallel derivations with a side condition share a conclusion baseline',()=>{
 const {source,observations:{proof:p}}=transform(String.raw`graph()
premise(A,"P(x)")
infer(B,"\forall x\,P(x)","x \notin \mathrm{FV}(\Gamma)",A)
premise(U,"\frac{a}{b}=t")
infer(V,"a=bt","b\ne 0",U)
bars("\qquad\bullet\qquad")`)
 checkBounds(source)
 assert.deepEqual(p.roots,['B','V'])
 const [b,,v]=p.occurrences
 assert.equal(b.baseline,v.baseline)
 assert.ok(b.bar[2]<v.bar[0])
})

test('reject invalid dependencies, malformed commands and excessive unfolding',()=>{
 assert.throws(()=>proof('infer(A,"P",B)'),/Unknown premise/)
 assert.throws(()=>proof('infer(A,"P",B);infer(B,"Q",A)'),/cycle/)
 assert.throws(()=>proof('premise(A,"P");infer(A,"Q",A)'),/distinct/)
 assert.throws(()=>proof('premise(A,"P");infer(B,"Q")'),/infer/)
 assert.throws(()=>proof('premise(A,"P\\\\");infer(B,"Q",A)'),/trailing backslash/)
 assert.throws(()=>proof('premise(A,"P");infer(B,"Q",A);layout(tree)'),/bars/)
 let body='premise(A0,"P")'
 for(let i=1;i<=7;i++)body+=';infer(A'+i+',"P",A'+(i-1)+',A'+(i-1)+')'
 assert.throws(()=>proof(body),/128 occurrences/)
})
