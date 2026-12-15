'use strict'
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict')
const entries=require('./sources.json'),{read}=require('./language.cjs')
const text=file=>fs.readFileSync(__dirname+'/'+file,'utf8')
const coverage=text('COVERAGE.md').split('\n')
const tests=['atlas','reference-plane','reference-space','reference-applied','review-models','relations','mechanics-language','constructions','local-symbols'].map(name=>{
 const file='test-'+name+'.cjs'
 return {file,lines:text(file).split('\n')}
})
const questions=new Map(text('reference-questions.tsv').trim().split('\n').map(l=>l.split('\t')))
assert.equal(questions.size,57)
// Reading criteria describe the expected mathematics, including failure
// cases to probe through a source edit when a handle cannot reach them.
const criteria=new Map()
for(const line of text('reading-criteria.tsv').trim().split('\n')){
 const [key,...fields]=line.split('\t')
 assert(!criteria.has(key),key+' duplicate review brief')
 assert(fields.length===3&&fields.every(f=>f.trim()===f&&f.length>0),key+' incomplete review brief')
 criteria.set(key,fields)
}
assert.equal(criteria.size,entries.length)
const referenceInputs=new Map()
for(const line of text('reading-inputs.tsv').trim().split('\n')){
 const [id,input,marks]=line.split('\t')
 assert(input&&marks&&!referenceInputs.has(id),id+' invalid reference inputs')
 referenceInputs.set(id,{input,marks})
}
const reviews={
 'F13-B':'The work changes sign with traversal. Check that the four arrows stay on their own edges.',
 'C11-B':'For each left row count every matching right row. A duplicate key creates two extra pairs.',
 'C11-C':'Follow time downwards. Reading before the credit is written loses it on the final debit.',
 'C14-B':'Time runs to the right. Trace each read from the shared line and each write back to it.',
 'C14-C':'The receive event follows the greater of the send and prior local clocks by one tick.',
 'I06-C':'Hysteresis has two histories. Check reversal and both switching thresholds.',
 'M07-C':'Two fixed cycles. Distinguish the return to the first vertex from the change of cycle.',
 'M08-A':'Euclidean dissection. Check square count and area before changing side lengths.',
 'M16-B':'Prespecified sample centers. Check the coverage of the mean, including endpoints.',
 'M19-B':'Compare the supporting line with the computed optimum. Multiple maximizers can tie.',
 'C03-B':'Check the stack top and matching opening index for a balanced word.',
 'C03-C':'One example of linked list reversal. Check the unprocessed suffix.',
 'C04-A':'Two valid AVL layouts. Check inorder keys and the change of root.',
 'C04-B':'One trie insertion. Check the prefix remains shared.',
 'C04-C':'Check split before insertion. Compare promoted median and residual keys.',
 'C05-A':'Check the chosen start vertex. Distance layers are computed.',
 'C05-C':'Check stable order on equal weights. Distinguish the rejected cycle from the spanning tree.',
 'C07-A':'Two parenthesizations. Inspect both expression roots.',
 'C07-C':'Fixed lexical scopes. Check the binding changes at both crossings.',
 'C08-C':'Edit two four-letter words. Check increasing indices in both.',
 'C13-B':'Two cache slots. Check recency and the evicted page.'
}
const lines=['# Source review index','','See [reading criteria](#reading-criteria) for the observation, invariant and boundary of each drawing. See [publication evidence](EVIDENCE.md) for reproduction, mathematics and gesture checks. Inputs include playback instructions. Local marks are source hints. This is a queue for title-hidden review. It does not grant approval. Each source link identifies an editable construction. The test link points to a sampled assertion, which may cover only one property. Review fixed labels at rest, allow temporary overlap of dragged labels, and check extremes and reversals. Reference design approval does not transfer to a recompiled or edited version.','','| Source | Subject | Reading task | Inputs | Local marks | Check | Trace review | SHA-256 prefix |','|---|---|---|---|---|---|---|---|']
const found=new Set()
const probes=['## Reading criteria','','Ask a reader to predict the dependent observation before moving the control. Check the invariant at an ordinary pose, then inspect the boundary. Some boundary cases require a source edit or lie outside the admissible domain. In that case check the stated limitation or rejection. These are review criteria, not measured outcomes. [Recorded outcomes](EVIDENCE.md) distinguish sampled checks from human review.','','| Source | Dependent observation | Invariant to check | Boundary or counterexample |','|---|---|---|---|']
for(const {id,idea,folder='review',title} of entries){
 const s=read(id,folder),sum=crypto.createHash('sha256').update(s).digest('hex').slice(0,12)
 const line=coverage.findIndex(l=>l.startsWith('- '+(idea||id)+' ·'))
 let check='[collection](check-collection.cjs)'
 for(const suite of tests){
  const n=suite.lines.findIndex(l=>l.includes("'"+id+"'")||l.includes('"'+id+'"'))
  if(n>=0){check='[sample]('+suite.file+'#L'+(n+1)+')';break}
 }
 const inputs=[...s.matchAll(/(?:^|[;\n])\s*(?:(\w+)\s*=\s*)?(drag|steps|parameter|choice|time|slide|on|adjust|swing|spin|move)\(([^;\n]*)\)(?:\.\w+)*\s*(?=;|\n|$)/g)].map(m=>(m[1]?m[1]+' ':'')+m[2]+'('+m[3]+')')
 const symbols=[...s.matchAll(/\b(?:tag|symbolTag|integerTag|screenTag|label|symbol)\(\w+,\s*([^,)\n]+)/g)].map(m=>m[1])
 if(/\bnames\(\)/.test(s))symbols.push(...[...s.matchAll(/^(\w+)=(?!.*\.hide|segment\()/gm)].map(m=>m[1]))
 for(const m of s.matchAll(/\b(?:names|labels)\(([^)]+)\)/g))symbols.push(...m[1].split(','))
 assert(!s.includes('waypoint('),'Review waypoint source '+id)
 if(Object.hasOwn(reviews,id))found.add(id)
 const topic=line>=0?'['+title+'](COVERAGE.md#L'+(line+1)+')':title
 const reading=questions.get(id)||coverage[line]?.split('**').at(-1).trim()
 assert(reading,id+' missing reading task')
 const cell=v=>String(v).replaceAll('|','\\|').replaceAll('\n',' ')
 const extra=referenceInputs.get(id)
 if(extra){
  if(extra.input!=='—')inputs.push(extra.input)
  if(extra.marks!=='—')symbols.push(extra.marks)
  referenceInputs.delete(id)
 }
 assert(inputs.length&&symbols.length,id+' missing input or local marks')
 const key=idea||id
 assert(criteria.has(key),id+' missing observation, invariant or boundary')
 probes.push('| '+['['+id+'](studies/'+folder+'/'+id+'.dd)',...criteria.get(key)].map(cell).join(' | ')+' |')
 criteria.delete(key)
 lines.push('| '+['['+id+'](studies/'+folder+'/'+id+'.dd)',topic,reading,inputs.join(', '),symbols.join(', '),check,reviews[id]||'—',sum].map(cell).join(' | ')+' |')
}
assert.equal(criteria.size,0)
assert.equal(referenceInputs.size,0)
lines.push('',...probes)
assert.equal(found.size,Object.keys(reviews).length)
const file='REVIEW.md',body=lines.join('\n')+'\n'
if(process.argv.includes('--write'))fs.writeFileSync(__dirname+'/'+file,body)
else assert(text(file)===body,'Refresh the index after reviewing changed sources')
console.log(entries.length+' indexed, '+found.size+' trace reviews, no waypoints')
