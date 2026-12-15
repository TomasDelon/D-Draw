const assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'./index.cjs')
const cut=(s,p)=>s.slice(p.start,p.end)
const def='def(ray,A,B);M=mid(A,B);segment(A,M).dsh;end()\r\n# example ✦\r\n'
const calls='A=(0,0); B=drag(2,1); use(ray,R,A,B); use(ray,S,B,A)'
const source=def+calls
const bad=sdk.diagnoseDrawing(source)
assert.equal(cut(source,bad.statement),'use(ray,R,A,B)')
assert.equal(cut(source,bad.definition),'segment(A,M).dsh')
assert.equal(cut(source,bad.span),'.dsh')
assert.equal(bad.suggestion.replacement,'.dash')
const fixed=source.slice(0,bad.span.start)+bad.suggestion.replacement+source.slice(bad.span.end)
for(const format of ['static-svg','interactive-svg']){
 const r=sdk.createRevision(fixed,{format})
 assert.equal(sdk.rebuildRevision(r.manifest).artifact,r.artifact)
}
for(const t of [0,.5,1]){
 const points=sdk.sampleDrawing(fixed,t).observations.points
 assert.deepEqual(points.R_M,[1,.5])
 assert.deepEqual(points.S_M,[1,.5])
}
const missing=fixed.replace('S,B,A','S,B,X')
const error=sdk.diagnoseDrawing(missing)
assert.equal(cut(missing,error.statement),'use(ray,S,B,X)')
assert.equal(cut(missing,error.definition),'M=mid(A,B)')
assert.equal(cut(missing,error.span),'X')
const repeated='A=(0,0); B=mid(X,X); # X'
assert.equal(cut(repeated,sdk.diagnoseDrawing(repeated).statement),'B=mid(X,X)')
assert.equal(sdk.diagnoseDrawing(repeated).span,null)
const invalid='def(line,A,B);segment(A,Q);end()'
assert.equal(cut(invalid,sdk.diagnoseDrawing(invalid).statement),'segment(A,Q)')
const legacy='# point(1,1)\r\nA=point(0,0);B=point(4,0);P=slide(A,B,.5,.1,.9);M=mid(A,P);segment(A,M);move(P,.8)'
for(const format of ['static-svg','interactive-svg','animated-svg']){
 const old=sdk.createRevision(legacy,{format})
 const updated=sdk.reviseDrawing(old.manifest,{op:'upgrade'},old.manifest.revisionId)
 assert.equal(updated.manifest.source.input,legacy.replaceAll('=point(','=('))
 assert.equal(updated.artifact,old.artifact)
 assert.equal(sdk.undoDrawing(updated.manifest,old.manifest).manifest.source.input,legacy)
 assert.throws(()=>sdk.editDrawing(updated.manifest.source.input,{op:'upgrade'}),/unchanged/)
}
const inspect=s=>sdk.inspectDrawing(s,{details:true}).motion
const plane=inspect('O=(0,0);P=drag(3,1,-6,6,-6,6);outside(P,O,2);inside(P,O,5);halfplane(P,0,1,0);M=mid(O,P);L=segment(P,M)')
assert.deepEqual(plane.variables.map(v=>v.name),['P.x','P.y'])
assert.equal(plane.constraints.P.rules.length,3)
assert.deepEqual(plane.dependents.P,['M','L'])
assert.deepEqual(inspect(legacy).variables.map(v=>v.name),['P.fraction'])
assert.throws(()=>inspect('O=(0,0);P=drag(2,1,-2,2,1,1);segment(O,P)'),/increasing range/)
const model=inspect('model();u=parameter(0,-2,2);F=plot(x^2,-2,2);P=at(F,u);T=tangent(F,P);show(F,T,P);handle(P)')
assert.deepEqual(model.variables,[{name:'u',bounds:[-2,2],initial:0,handle:'P'}])
assert.deepEqual(model.dependents.u,['P','T'])
for(const [s,target] of [
 ['model();F=plot(x^2,-2,2);\nP=at(X,0);show(F,P)','P=at(X,0)'],
 ['u=drag(0,-2,2);F=plot(x^2,-2,2);\r\nP=at(X,u);show(F,P);handle(P)','P=at(X,u)'],
 ['model();A=dot(1,0);B=dot(0,0);show(A,segment(A,Q))','show(A,segment(A,Q))'],
 ['style(custom,fill=blue);paint(primary,custom); A=(0,0);segment(A,X)','segment(A,X)'],
 ['f(x,y)=x+y;g(x,y)=bad*x;model();S=graph(f(x,y),-1,1);show(S)','g(x,y)=bad*x']
]){
 const d=sdk.diagnoseDrawing(s)
 assert.equal(d&&d.statement&&cut(s,d.statement),target,JSON.stringify(d))
 assert.equal(d.line,s.slice(0,s.indexOf(target)).split('\n').length)
}
const path=require('node:path')
const cli=(...a)=>require('node:child_process').execFileSync(process.execPath,[path.join(process.env.DDRAW_SDK||__dirname,'generate-cli.cjs'),...a],{encoding:'utf8',stdio:'pipe'})
const fs=require('node:fs')
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'dd-source-'))
try{
 const file=path.join(dir,'source.dd')
 fs.writeFileSync(file,'\r\n  '+source+'\r\n')
 const diagnostic=JSON.parse(cli('diagnose-drawing',file))
 assert.equal(cut(fs.readFileSync(file,'utf8'),diagnostic.span),'.dsh')
 const details=JSON.parse(cli('inspect','O=(0,0);P=on(O,3,20);A=arc(O,2,10,90,35);segment(O,P)','--details'))
 assert.deepEqual(details.motion.variables.map(v=>[v.name,v.initial,v.bounds]),[['P.angle',20,null],['A.angle',35,[10,90]]])
 const before=path.join(dir,'before.svg'),after=path.join(dir,'after.svg'),undo=path.join(dir,'undo.svg')
 cli('draw',legacy,before,'interactive')
 cli('patch',before,after,'{"op":"upgrade"}')
 cli('undo',after,before,undo)
 assert.equal(cli('source',undo).trim(),legacy)
}finally{fs.rmSync(dir,{recursive:true,force:true})}
console.log('Author spans, shared repairs, coordinates, reversible upgrades and CLI passed')
