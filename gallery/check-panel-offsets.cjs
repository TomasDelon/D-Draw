'use strict'
const sdk=require('../sdk')
const {read}=require('./language.cjs')
const assert=require('node:assert/strict')
const source=read('M12-C','atlas')
const pinned={
 'static-svg':'33a356a58e300587a1caa864d671a5abdc8db057a58e55bed496212e8471a192',
 'interactive-svg':'f047d303ad73f5e99f589919c62dc7d1551f19bbbdd3002c8d8b2caa38b96c1a',
 'animated-svg':'747eca84bbdc7dd09b18c258a40a6be0958c04fbb36973317fcf50c7a8c29d62'
}
for(const [format,id] of Object.entries(pinned)){
 const old=sdk.createRevision(source,{format,theme:'dark'},{generateDiagram:require('../sdk/generation.cjs').previousPanelOffsets})
 assert.equal(old.manifest.revisionId,id)
 assert.equal(sdk.rebuildRevision(old.manifest).artifact,old.artifact)
}
const sample=sdk.compileSampler(source)
for(const phase of [.13,.37,0,.5,.75,.93,1,.13]){
 const {svg}=sample(phase)
 const attr=(name,key)=>Number(svg.match(new RegExp('<[^>]*data-object="'+name+'"[^>]* '+key+'="([^"]+)"'))?.[1])
 for(const [point,label] of [['Q','View1Item4'],['P','Inline1']]){
  assert(Math.abs(attr(label,'x')-attr(point,'cx')-17)<.01,point+' x offset')
  assert(Math.abs(attr(label,'y')-attr(point,'cy')+16)<.01,point+' y offset')
 }
}
console.log('Both panels held their authored offsets, three previous revisions recovered')
