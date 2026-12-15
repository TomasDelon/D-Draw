const test=require('node:test'),assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const sample=(s,t=1)=>sdk.sampleDrawing(s,t).observations
const words=['']
for(const w of words)if(w.length<5)words.push(w+'a',w+'b')
test('regular expressions lower to finite machines with language-equivalent prefix states',()=>{
 for(const [pattern,matches] of [['(a|b)*abb',w=>w.endsWith('abb')],['(ε|a)b+',w=>/^a?b+$/.test(w)],['(a?b)*',w=>/^(a?b)*$/.test(w)]]){
  const prefix='graph();regex("'+pattern+'");alphabet("ab");nfa('
  for(const w of words)assert.equal(sample(prefix+JSON.stringify(w)+')').walk.accepted,matches(w),w)
 }
 for(const pattern of ['(ab','a|','a**','a'.repeat(64)])assert.throws(()=>sample('graph();regex("'+pattern+'");nfa("")'),/expression|position/)
})
test('subset and minimized rows follow exactly the same run and witnesses distinguish classes',()=>{
 const s='graph();regex("(a|b)*abb");alphabet("ab");nfa("aabb");minimize()'
 const {walk}=sample(s)
 assert.equal(new Set(walk.classes).size,4)
 const advance=(i,w)=>[...w].reduce((k,c)=>walk.subsets[k].next[walk.alphabet.indexOf(c)],i)
 for(const i of walk.subsets.keys())for(let j=0;j<i;j++){
  const w=walk.distinguish[i][j]
  if(w===null)assert.equal(walk.classes[i],walk.classes[j])
  else assert.notEqual(walk.subsets[advance(i,w)].accepting,walk.subsets[advance(j,w)].accepting)
 }
 for(const cmd of ['subsets','minimize'])for(let i=0;i<5;i++){
  const r=sdk.sampleDrawing(s.replace('minimize',cmd),i/5)
  assert.equal(r.observations.subset,advance(0,'aabb'.slice(0,i)))
  assert.match(r.svg,/data-subset-row=/)
 }
})
test('a matching alternates additions and removals before committing each larger matching',()=>{
 const s='graph();layer(A,B);layer(C,D);f:A--C;g:A--D;h:B--C;matching(paths)'
 const {walk}=sample(s)
 assert.deepEqual(walk.steps[3].path,['h','f','g'])
 assert.deepEqual(walk.steps[3].remove,['f'])
 assert.equal(walk.steps[3].value,1)
 assert.equal(walk.steps[4].value,2)
 assert.deepEqual(walk.steps[4].edges.sort(),['g','h'])
 assert.match(sdk.sampleDrawing(s,.6).svg,/data-augment="remove"/)
})
