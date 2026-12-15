const assert=require('node:assert/strict')
const path=require('node:path')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const before=require(path.resolve(process.argv[2]||'output/150/release-895a7d1/build/package'))
const cases=[
 'r=1; S=surface(r*cos(u),r*sin(u),v,0,2*pi,-1.25,1.25); C=curve3(r*cos(t),r*sin(t),t/(2*pi)-1.25,0,5*pi); show(S,C)',
 'sphere(1).perspective(4,.2)','surface(x*y).normal(1,.5,1.5).wireframe',
 'cut(sphere(1),.6).linked','gaussian(0,1).symbols()','region(lens,1,1,2)',
 'implicit(x^2+y^2,1,2,2)','fn(x^2).tangent(0)','A=drag(0,0);B=(1,1);segment(A,B);move(A,.5,.5);trace(A)'
]
for(const source of cases)for(const format of ['static-svg','interactive-svg','animated-svg']){
 const old=before.createRevision(source,{format})
 const rebuilt=sdk.rebuildRevision(old.manifest)
 assert.equal(rebuilt.manifest.revisionId,old.manifest.revisionId,source)
 assert.ok(rebuilt.artifact===old.artifact,source)
}
console.log(cases.length*3,'historical revisions matched')
