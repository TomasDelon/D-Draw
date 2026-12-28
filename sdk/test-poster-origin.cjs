'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const sources=['cut(cylinder(1.5),0)','cut(paraboloid(2),0).radius','cut(sphere(4),1)']
const options={format:'animated-svg',theme:'dark'}
test('a centered scene places the reduced-motion image at its actual viewBox origin',()=>{
 for(const source of sources){
  const revision=sdk.createRevision(source,options)
  const [x,y,w,h]=revision.artifact.match(/viewBox="([^"]+)"/)[1].split(' ')
  assert.ok(revision.artifact.includes('<image data-dd-still="" display="none" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'"'))
  assert.equal(sdk.rebuildRevision(revision.manifest).artifact,revision.artifact)
  const prior=sdk.createRevision(source,options,{generateDiagram:require('./generation.cjs').priorPosterOrigin})
  assert.notEqual(prior.manifest.revisionId,revision.manifest.revisionId)
  assert.equal(sdk.rebuildRevision(prior.manifest).artifact,prior.artifact)
 }
})
