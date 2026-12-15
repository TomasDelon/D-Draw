const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const root=path.resolve(process.env.DDRAW_SDK||'sdk')
const read=file=>fs.readFileSync(path.join(root,file),'utf8')
const originals=require(path.join(root,'original-scenes.cjs')).catalog
const sources=JSON.parse(read('examples/verification/scientific150.json'))
const names=Object.keys(originals).sort()
assert.deepEqual(Object.keys(sources).sort(),names)
const rows=names.map(id=>{
 const choices=sources[id]
 assert.ok(new Set(choices).size>=2,id)
 for(const s of choices)assert.doesNotMatch(s,/\b(?:gallery|proof)\s*\(/,id)
 const operations=[...new Set(choices.flatMap(s=>Array.from(s.replace(/#[^\n]*/g,'').matchAll(/\b([a-zA-Z]\w*)\s*\(/g),m=>m[1])))].sort()
 return '| '+id+' | '+(operations.join(', ')||'coordinate literals')+' |'
})
const report=fs.readFileSync(path.resolve('docs/COMPILER-EXCEPTIONS.md'),'utf8')
const proofs=read('lab-proof.cjs').match(/proof\\\(\\s\*\(([^)]+)\)/)
assert.ok(proofs)
for(const name of proofs[1].split('|'))assert.ok(report.includes('proof('+name+')'),name)
if(process.argv.includes('--print'))console.log(rows.join('\n'))
else assert.deepEqual(report.trimEnd().split('\n').slice(-rows.length),rows)
console.error(names.length+' compatibility entries and '+proofs[1].split('|').length+' named proofs inventoried')
