const fs=require('node:fs'),path=require('node:path')
const dir=path.resolve('output/150/qualification')
const frozen=require(path.resolve('output/150/candidate/package'))
const next=require(process.env.DDRAW_SDK||'../sdk')
for(const name of ['terra','luna'])for(const phase of ['first','edit']){
 const inputs=require(path.join(dir,name,phase+'.json'))
 const fixes={}
 const edit=phase==='edit'
 if(name==='terra'){
  fixes[2]=inputs[1].replace(/read\(-?1,/,'read(x,')
  fixes[4]=inputs[3].replace(';B.hide','').replace(';circle',';B.hide;circle')
 }else{
  fixes[2]=inputs[1].replace('axes();','').slice(0,-1)
  fixes[3]=edit?inputs[2].slice(0,-1):inputs[2]
  fixes[5]=inputs[4]
  fixes[6]=edit?inputs[5].replace('staged','0').slice(0,-1):inputs[5]
 }
 fs.writeFileSync(path.join(dir,name,'fix-'+phase+'.json'),JSON.stringify(fixes,null,2))
 for(const [arm,sdk] of [['initial',frozen],['correction',frozen],['unchanged',next]]){
  const results=inputs.map((input,i)=>{
   const source=arm==='correction'?fixes[i+1]??input:input
   const format=['static','interactive','animated','animated','static','interactive'][i]+'-svg'
   try{
    const rev=sdk.createRevision(source,{format})
    sdk.rebuildRevision(rev.manifest)
    return true
   }catch(e){return e.message}
  })
  console.log(name,phase,arm,results.filter(v=>v===true).length,JSON.stringify(results))
 }
}
