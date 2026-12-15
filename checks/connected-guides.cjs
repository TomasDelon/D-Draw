const root=process.env.DDRAW_SDK||require('node:path').resolve('sdk')
const sdk=require(root)
const fs=require('node:fs'),assert=require('node:assert/strict')
const examples=[]
for(const name of ['connected','kinematics','complexes','response','logic','molecules','graph']){
 const doc=fs.readFileSync(root+'/skills/math-diagrams/references/'+name+'.md','utf8')
 for(const match of doc.matchAll(/```(?:text)?\n([\s\S]*?)\n```/g)){
  const lines=match[1].trim().split(/\n(?=(?:graph|molecule)\(\))/)
  for(const s of lines){
   if(!/^(?:graph\(\)|molecule\(\)|model\(\)|u=drag)/.test(s))continue
   try{
    const rev=sdk.createRevision(s,{format:'static-svg',theme:'dark'})
    assert.equal(sdk.recoverRevision(sdk.shareRevision(rev.manifest,rev.artifact)).manifest.source.input,s)
    examples.push({name,source:s,svg:rev.artifact})
   }catch(e){console.error(name,s.slice(0,90),e.message);process.exitCode=1}
  }
 }
}
console.log(examples.length+' static guide sources exported and recovered')
if(examples.length<17)throw Error('Missing examples')
fs.writeFileSync('output/dd/guides.json',JSON.stringify(examples))
