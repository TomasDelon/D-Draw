'use strict'
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict')
const entries=require('./sources.json'),{read}=require('./language.cjs')
const text=file=>fs.readFileSync(__dirname+'/'+file,'utf8')
const coverage=text('COVERAGE.md').split('\n')
const tests=text('test-atlas.cjs').split('\n')
const questions=new Map(text('reference-questions.tsv').trim().split('\n').map(l=>l.split('\t')))
assert.equal(questions.size,57)
const traces={
 'I06-C':'Hysteresis has two histories. Check reversal and both switching thresholds.',
 'M07-C':'Two fixed cycles. Distinguish the return to the first vertex from the change of cycle.',
 'M08-A':'Fixed 8 by 5 dissection. Recomputing for arbitrary integer sides remains open.',
 'M16-B':'Prespecified sample centers. Check the coverage of the mean, including endpoints.',
 'M19-B':'Compare the supporting line with the computed optimum. Multiple maximizers can tie.',
 'C02-A':'One fixed insertion. Audit identity during the lifted step.',
 'C03-B':'Fixed nested pairs. This does not parse arbitrary words.',
 'C03-C':'One example of linked list reversal. Check the unprocessed suffix.',
 'C04-A':'Two valid AVL layouts. Check inorder keys and the change of root.',
 'C04-B':'One trie insertion. Check the prefix remains shared.',
 'C04-C':'Fixed node split. Compare promoted median and residual keys.',
 'C05-A':'Waypoint locates a chosen vertex only. Distance layers are computed.',
 'C05-C':'Fixed edge order. Distinguish the rejected cycle from the spanning tree.',
 'C07-A':'Two parenthesizations. Inspect both expression roots.',
 'C07-C':'Fixed lexical scopes. Check the binding changes at both crossings.',
 'C08-C':'One pair of words. Check increasing indices in both.',
 'C13-B':'Fixed request sequence. Check recency and the evicted page.'
}
const lines=['# Source review index','','This is a queue for title-hidden review. It does not grant approval. Each source link identifies an editable construction. The test link points to a sampled assertion, which may cover only one property. Review fixed labels at rest, allow temporary overlap of dragged labels, and check extremes and reversals. Reference design approval does not transfer to a recompiled or edited version.','','| Source | Subject | Reading task | Inputs | Local marks | Check | Trace review | SHA-256 prefix |','|---|---|---|---|---|---|---|---|']
const found=new Set()
for(const {id,idea,folder='review',title} of entries){
 const s=read(id,folder),sum=crypto.createHash('sha256').update(s).digest('hex').slice(0,12)
 const line=coverage.findIndex(l=>l.startsWith('- '+(idea||id)+' ·'))
 const test=tests.findIndex(l=>l.includes("case '"+id+"'")||l.includes('case "'+id+'"'))
 const inputs=[...s.matchAll(/\b(\w+)\s*=\s*(drag|steps|parameter|choice|time)\(([^)]*)\)/g)].map(m=>m[1]+' '+m[2]+'('+m[3]+')')
 const symbols=[...s.matchAll(/\b(?:tag|integerTag|screenTag)\(\w+,([^,]+)/g)].map(m=>m[1])
 if(s.includes('waypoint(')){assert(traces[id],id);found.add(id)}
 const topic=line>=0?'['+title+'](COVERAGE.md#L'+(line+1)+')':title
 const reading=questions.get(id)||coverage[line]?.split('**').at(-1).trim()
 assert(reading,id+' missing reading task')
 const check=test<0?'[collection](check-collection.cjs)':'[sample](test-atlas.cjs#L'+(test+1)+')'
 const cell=v=>String(v).replaceAll('|','\\|').replaceAll('\n',' ')
 lines.push('| '+['['+id+'](studies/'+folder+'/'+id+'.dd)',topic,reading,inputs.join(', ')||'Inspect source',symbols.join(', ')||'Inspect rendering',check,traces[id]||'—',sum].map(cell).join(' | ')+' |')
}
assert.equal(found.size,Object.keys(traces).length)
const file='REVIEW.md',body=lines.join('\n')+'\n'
if(process.argv.includes('--write'))fs.writeFileSync(__dirname+'/'+file,body)
else assert(text(file)===body,'Refresh the index after reviewing changed sources')
console.log(entries.length+' indexed, '+found.size+' waypoint sources classified')
