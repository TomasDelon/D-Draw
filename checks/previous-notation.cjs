const assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const before=require(require('node:path').resolve(process.argv[2]))
const sources=[...require('../sdk/test-network-design.cjs'),
 'S=sphere(2);show(S);F=plot(x^2,-1,1);show(F)',
 'A=(0,0);B=on(A,1,0);segment(A,B);spin(B)',
 'model();F=plot(x^2,-2,2);show(F);orbitCamera(0,360,45)']
let count=0
for(const s of sources)for(const prefix of ['', 'math(.5,.2,"x^2={a}/{b}");']){
 for(const format of ['static-svg','interactive-svg','animated-svg']){
  if(format==='animated-svg'&&s.startsWith('graph'))continue
  for(const profile of [undefined,{vectors:{arrowhead:'filled',arrowSize:13},typography:{scale:1.1},geometry:{strokeScale:1.4}}]){
   const old=before.createRevision(prefix+s,{format,...(profile?{profile}:{})})
   try{
    assert.ok(sdk.rebuildRevision(old.manifest).artifact===old.artifact)
    const recovered=sdk.recoverRevision(before.shareRevision(old.manifest,old.artifact))
    assert.equal(recovered.manifest.revisionId,old.manifest.revisionId)
    count++
   }catch(e){console.error(s.slice(0,16),!!prefix,format,!!profile,e.message.slice(0,120));process.exitCode=1}
  }
 }
}
console.log(count,'pre-notation revisions rebuilt and recovered')
