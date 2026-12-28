'use strict'
// Snapshot only newly introduced identities. Editing a drawing keeps its ID.
const fs=require('node:fs'),path=require('node:path')
const {createHash}=require('node:crypto')
const file=path.join(__dirname,'latest.json')
const fingerprint=ids=>createHash('sha256').update(JSON.stringify([...ids].sort())).digest('hex')
function diff(previous,current,name){
 if(!/^[a-z0-9][a-z0-9-]*$/.test(name))throw Error('Use a lowercase iteration name')
 const before=new Set(previous.map(r=>r.id))
 const ids=current.map(r=>r.id)
 const added=ids.filter(id=>!before.has(id))
 if(!added.length)throw Error('No new drawings. Keep the existing iteration.')
 return {name,inventory:fingerprint(ids),added}
}
function latest(rows,manifest=require('./latest.json')){
 if(fingerprint(rows.map(r=>r.id))!==manifest.inventory)
  throw Error('Inventory changed. Run node gallery/iteration.cjs BASE_COMMIT NAME before building the atlas.')
 const ids=new Set(manifest.added)
 const selected=rows.filter(r=>ids.has(r.id))
 if(!selected.length||selected.length!==manifest.added.length)throw Error('Invalid latest drawing IDs')
 return selected
}
if(require.main===module){
 const [base,name]=process.argv.slice(2)
 if(!/^[a-f0-9]{7,40}$/.test(base))throw Error('Use the commit hash before this iteration')
 const previous=JSON.parse(require('node:child_process').execFileSync('git',['show',base+':sdk/examples/author-index.json'],{cwd:__dirname,maxBuffer:16000000}))
 const report=diff(previous,require('./full.cjs').inventory(),name)
 fs.writeFileSync(file,JSON.stringify(report,null,2)+'\n')
 console.log(report.added.length,'new drawings')
}
module.exports={diff,latest}
