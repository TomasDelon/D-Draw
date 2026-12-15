const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const file=path.join(__dirname,'skills/math-diagrams/references/start.md')
const text=fs.readFileSync(file,'utf8')
const rows=text.split('\n').filter(row=>row.startsWith('| ')&&row.includes('`'))
assert.equal(rows.length,9)
for(const row of rows){
 const source=row.split('`')[1]
 const guide=row.match(/\]\(([^)]+)\)/)[1]
 assert.ok(fs.existsSync(path.resolve(path.dirname(file),guide)),guide)
 const rev=sdk.createRevision(source,{format:'static-svg'})
 assert.equal(sdk.recoverRevision(sdk.shareRevision(rev.manifest,rev.artifact)).manifest.source.input,source)
}
const sample=s=>sdk.sampleDrawing('model();'+s,0).observations.objects
for(const [e,v] of [['-2^2',-4],['(-2)^2',4],['2^3^2',512],['1.5*10^(-3)',.0015],['8/2*2',8]]){
 assert.equal(sample('P=dot('+e+',0);show(P)').P.points[0][0],v)
}
for(const s of ['P=dot(1.5e-3,0);show(P)','P=dot(2x,0);show(P)','P=dot(x,1);show(P)','A=dot(1,1);A=dot(0,0);show(A)','B=segment(A,A);A=dot(0,0);show(B)'])assert.throws(()=>sample(s),undefined,s)
console.log('Nine public examples, guide links and expression grammar passed')
