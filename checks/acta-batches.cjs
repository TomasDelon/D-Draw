'use strict'
// Reconstruct membership from the two historical catalog deltas. Use the
// current compiler and sources without changing the current iteration.
const {execFileSync}=require('node:child_process')
const assert=require('node:assert/strict')
const {inventory,build}=require('../gallery/full.cjs')
const {diff}=require('../gallery/iteration.cjs')
const catalog=rev=>JSON.parse(execFileSync('git',['show',rev+':sdk/examples/author-index.json'],{cwd:__dirname,maxBuffer:16000000}))
const start=catalog('a07bd36'),middle=catalog('aee6849'),end=catalog('8b67f3f')
const first=diff(start,middle,'acta-01'),second=diff(middle,end,'acta-02')
assert.equal(first.added.length,24)
assert.equal(second.added.length,8)
const rows=inventory()
for(const batch of [first,second]){
 const ids=new Set(batch.added)
 const selected=rows.filter(r=>ids.has(r.id))
 assert.equal(selected.length,ids.size)
 for(const r of selected){
  const entry=end.find(e=>e.id===r.id)
  const source=entry.source||execFileSync('git',['show','8b67f3f:sdk/examples/'+entry.file],{cwd:__dirname,encoding:'utf8'}).trim()
  assert.equal(r.source,source,r.id)
 }
 console.log(batch.name,selected.length,'original sources verified')
}
if(process.argv.includes('--build-first'))build('latest',undefined,{...diff([],rows,first.name),added:first.added})
