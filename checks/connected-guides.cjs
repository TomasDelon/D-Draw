const root=process.env.DDRAW_SDK||require('node:path').resolve('sdk')
const sdk=require(root)
const fs=require('node:fs'),assert=require('node:assert/strict')
const examples=[]
const out='output/dd/science'
fs.mkdirSync(out,{recursive:true})
const html=['<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>D Draw · Scientific studies</title><style>body{background:#101010;max-width:900px;margin:auto}iframe{display:block;max-height:80vh;width:100%;margin:1rem auto;border:0}</style>']

for(const name of ['mechanics','physical','coordinates','outlines','model-algebra','connected','kinematics','complexes','response','logic','molecules','graph','series','independent','branches','numerical','methods','motion-forces','fields-light','molecular-geometry']){
 const doc=fs.readFileSync(root+'/skills/math-diagrams/references/'+name+'.md','utf8')
 for(const match of doc.matchAll(/```(?:text)?\n([\s\S]*?)\n```/g)){
  const lines=match[1].trim().split(/\n(?=(?:graph|molecule)\(\))/)
  for(const s of lines){
   if(!/^(?:graph\(\)|molecule\(\)|model\(\)|u=drag)/.test(s))continue
   try{
    const rev=sdk.createRevision(s,{format:'static-svg',theme:'dark'})
    assert.equal(sdk.recoverRevision(sdk.shareRevision(rev.manifest,rev.artifact)).manifest.source.input,s)
    const id=String(examples.length+1).padStart(2,'0')+'-'+name
    const interactive=sdk.createRevision(s,{format:'interactive-svg',theme:'dark'})
    const embedded=sdk.shareRevision(interactive.manifest,interactive.artifact)
    assert.equal(sdk.recoverRevision(embedded).manifest.source.input,s)
    const [,w,h]=embedded.match(/viewBox="0 0 ([.0-9]+) ([.0-9]+)"/)
    fs.writeFileSync(out+'/'+id+'.dd',s)
    fs.writeFileSync(out+'/'+id+'.svg',embedded)
    const moving=/time\(|parameter\(|^u=drag|steps\(|orbitCamera\(|^graph\(\).*?(?:run|nfa|flow|matching|spanning|shortest|stack|tape|parse|expand|infer|truth|forall|exists)\(/s.test(s)
    if(moving){
     const movie=sdk.createRevision(s,{format:'animated-svg',theme:'dark'})
     assert.doesNotMatch(movie.artifact,/<script/)
     fs.writeFileSync(out+'/'+id+'-animated.svg',sdk.shareRevision(movie.manifest,movie.artifact))
    }
    html.push('<iframe loading="lazy" title="'+id+'" style="aspect-ratio:'+w+'/'+h+'" src="data:image/svg+xml;base64,'+Buffer.from(embedded).toString('base64')+'"></iframe>')
    examples.push({id,moving,name,source:s,svg:rev.artifact})
   }catch(e){console.error(name,s.slice(0,90),e.message);process.exitCode=1}
  }
 }
}
console.log(examples.length+' static guide sources exported and recovered')
fs.writeFileSync('output/dd/Science.html',html.join(''))
if(examples.length<115)throw Error('Missing examples')
fs.writeFileSync('output/dd/guides.json',JSON.stringify(examples))
