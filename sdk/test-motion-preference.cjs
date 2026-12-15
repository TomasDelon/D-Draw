const assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'./index.cjs')
const sources=[
 require('./test-derivation.cjs'),
 require('./test-compact-motion.cjs'),
 'O=(0,0);P=on(O,3,0);segment(O,P);spin(P)',
 'cut(sphere(5),3).linked',
 'pendulum(65,1,.4,4,.04,9.81,1)',
 'proof(pythagorean).details()',
 'graph();layer(E);layer(O);initial(E);final(E);E->O("1");O->E("1");run("11");table()'
]
module.exports=sources
if(require.main===module){
 for(const source of sources)for(const theme of ['light','dark']){
  const options={format:'animated-svg',theme}
  if(source===sources[1])options.compress=true
  const r=sdk.createRevision(source,options)
  assert.ok(r.artifact.includes('prefers-reduced-motion'),source)
  assert.ok(!r.artifact.includes('<script'))
  const poster=r.artifact.match(/data:image\/svg\+xml,([^"]+)/)[1]
  assert.equal(decodeURIComponent(poster),sdk.generateDiagram(source,{format:'static-svg',theme}).svg)
  assert.equal(sdk.rebuildRevision(r.manifest).artifact,r.artifact)
  assert.equal(sdk.createBuildSession().generateDiagram(source,options).svg,r.artifact)
 }
 console.log('14 reduced motion posters matched static output, sessions and revisions')
}
