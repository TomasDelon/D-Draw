'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const sdk=require('./index.cjs')
const {defaults}=require('./palette.cjs')

const ball='scene(500,400,2)\nP=palette()\nx=drag(100,50,450)\nhandle(x,x)\n circle(x,160,40,P.primary,P.secondary,2)\nend()'
const grammar='graph()\nrule(E,"E + E","E * E","n")\ncompareTrees("n + n * n",1,2)'
test('the same scene uses profile colors in all formats and keeps its source',()=>{
 for(const theme of ['dark','light'])for(const format of ['static-svg','animated-svg','interactive-svg']){
  const options={format,theme}
  const colors=defaults[theme]
  const plain=sdk.generateDiagram(ball,options).svg
  assert(plain.includes(colors.primary)&&plain.includes(colors.secondary),format+' '+theme)
  const profile={palette:{[theme]:{primary:'#922af2',secondary:'#00abaa'}}}
  const r=sdk.createRevision(ball,{...options,profile})
  assert(r.artifact.includes('#922af2')&&r.artifact.includes('#00abaa'))
  assert(!r.artifact.includes('P=palette()'))
  assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact)).manifest.source.input,ball)
  assert.equal(sdk.rebuildRevision(r.manifest).artifact,r.artifact)
  assert.equal(sdk.generateDiagram(ball,options).svg,plain)
 }
})
test('binds colors before evaluating gradients and tints, independently of literal paints',()=>{
 const scene='scene(240,150,3)\nK=palette()\nc=tint(K.primary,K.secondary,.5)\ng=linear(0,0,1,1,stop(0,c),stop(1,K.tertiary))\nrect(0,0,240,150,g,#abcdef,2)'
 const options={format:'static-svg',theme:'light'}
 const literal=scene.replace('K=palette()\n','').replace(/K\.(\w+)/g,(_,name)=>defaults.light[name])
 assert.equal(sdk.generateDiagram(scene,options).svg,sdk.generateDiagram(literal,options).svg)
 for(const line of ['palette()','P=palette(red)','P=palette()\nP=palette()','each(i,3)\nP=palette()\nend()','P=palette()\nC=P.unknown'])
  assert.throws(()=>sdk.generateDiagram(ball.replace('P=palette()',line),options),line)
})
test('lowered diagrams have the same colors as their editable program and preserve old revisions',()=>{
 const source=sdk.lowerGraph(grammar).source
 assert.match(source,/P=palette\(\)/)
 const options={theme:'light',format:'static-svg',profile:{palette:{light:{paper:'#fff4f4',ink:'#282136'}}}}
 const svg=sdk.generateDiagram(grammar,options).svg
 assert.equal(svg,sdk.generateDiagram(source,options).svg)
 assert(svg.includes('#fff4f4')&&svg.includes('#282136'))
 // Existing light export, 0ecac946. Its scene used fixed inks.
 const historic={
  schemaVersion:1,sdkVersion:'1.3.1',parentRevisionId:null,
  source:{input:grammar,options:{format:'static-svg',theme:'light',mode:'compiled'}},
  sourceSha256:'a70591902c724de6de8c154ad1d2cee25dd6a7ac9510606245ece3aa4e87cc06',
  artifact:{id:'scene',format:'static-svg',theme:'light',profileHash:'eabf3d5701a43f954b424ec7c2e064e6af5059afdf994afe802de811f1166a72',bytes:27351,sha256:'3058c73fa889adb5b75d7fdbe30a1c1f543fbe216f4356e9a731f78bfc10ce6b'},
  revisionId:'2b813ce49455316b02f22863aa2d8a6eec710910cbd2f2069aedf552f7b1009c'
 }
 const rebuilt=sdk.rebuildRevision(historic)
 assert.equal(createHash('sha256').update(rebuilt.artifact).digest('hex'),historic.artifact.sha256)
})

test('projected solids honor custom paper and historic projection revisions',()=>{
 // This previously compiled torus predates support for custom paper in 3D.
 const historic={
   "schemaVersion": 1,
   "sdkVersion": "1.3.1",
   "parentRevisionId": null,
   "source": {
     "input": "torus(2,.7).u(0).v(0)",
     "options": {
       "format": "interactive-svg",
       "profile": {
         "palette": {
           "light": {
             "grid": "#d9e2e1",
             "ink": "#223238",
             "muted": "#647478",
             "paper": "#fffcf5",
             "primary": "#706eea",
             "quaternary": "#7959a1",
             "secondary": "#1c7969",
             "tertiary": "#c09123",
             "warning": "#b34f42"
           }
         }
       },
       "theme": "light",
       "mode": "compiled"
     }
   },
   "sourceSha256": "6aa7448f6cbeb915c2724c05de11ad2d027dd2ee05c8390d0b02d7900a33c6ee",
   "artifact": {
     "id": "torus",
     "format": "interactive-svg",
     "theme": "light",
     "profileHash": "0812eddeff0915c6201ff0f6b0d0990dd601c73a25f64aa45f9aa6b853ca6ecd",
     "bytes": 612089,
     "sha256": "5d7e94f050c1c799f0651745c2784395111021e83b6e7f0aacd793944f88d137"
   },
   "revisionId": "f428fe7daecfcc121edbcc50427c88bd19b2ab6fa549c5ba4d06f8ee60dfe2df"
 }
 const {input,options}=historic.source
 const paper=options.profile.palette.light.paper
 const old=sdk.rebuildRevision(historic)
 assert(!old.artifact.includes(paper))
 for(const format of ['static-svg','interactive-svg','animated-svg']){
  const revision=sdk.createRevision(input,{...options,format})
  assert(revision.artifact.includes('fill="'+paper+'"'))
  assert.equal(sdk.recoverRevision(sdk.shareRevision(revision.manifest,revision.artifact)).manifest.revisionId,revision.manifest.revisionId)
 }
})
