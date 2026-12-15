const assert=require('node:assert/strict')
const path=require('node:path')
const sdk=require(path.resolve('output/150/candidate/package'))
const substitutions=[
 s=>s.replace('P=(4,0)','P=(5,0)'),
 s=>s.replace('],1)','],-1)').replace('read(1,','read(-1,'),
 s=>s.replace('pendulum(40,','pendulum(55,'),
 s=>s.replace('time(6)','time(8)'),
 s=>s.replace('cos,-1,1)','cos,-1,1.5)'),
 s=>s.replace(',90)',',180)')
]
for(const author of ['terra','luna']){
 const load=name=>require(path.resolve('output/150/qualification',author,name+'.json'))
 const source=(phase,i)=>load('fix-'+phase)[i+1]??load(phase)[i]
 const counts={local:0,recovered:0,unrelated:[],failed:[]}
 substitutions.forEach((change,i)=>{
  const a=source('first',i),b=source('edit',i)
  const normalize=s=>s.replace(/;$/,'')
  if(normalize(change(a))===normalize(b)&&a!==b)counts.local++
  else counts.unrelated.push(i+1)
  const format=['static','interactive','animated','animated','static','interactive'][i]+'-svg'
  for(const s of [a,b]){
   let revision
   try{revision=sdk.createRevision(s,{format})}catch{counts.failed.push(i+1);break}
   assert.equal(sdk.recoverRevision(sdk.shareRevision(revision.manifest,revision.artifact)).manifest.source.input,s)
   if(s===b)counts.recovered++
  }
 })
 console.log(author,counts)
}
