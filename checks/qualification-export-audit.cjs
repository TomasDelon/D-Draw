// Audit a completed trial without touching its original outputs or scores.
// Separately check all animated sources against the extracted delivery.
const fs=require('node:fs'),path=require('node:path');
const compare=require('./compare-decoded.cjs');
const root=path.resolve('output/speed');
(async()=>{
 const arm=process.argv[2];
 if(!['candidate','reference'].includes(arm))throw Error('Choose a frozen trial');
 let rendered=0,wrongSize=0,replayed=0,worst=0;
 for(const model of ['sol','terra']){
  const dir=path.join(root,'grading',arm,model);
  const {records}=JSON.parse(fs.readFileSync(path.join(dir,'evidence.json')));
  for(const {mode,source,id,phase,rendered:ok} of records){
   if(mode!=='animated'||!ok)continue;
   const name=id+'-'+phase;
   const gif=fs.readFileSync(path.join(dir,name,'movie.gif'));
   rendered++;
   if(gif.readUInt16LE(6)!==366)wrongSize++;
   if(arm==='candidate'){
    const result=await compare(path.join(root,'delivery/package'),source,path.join(root,'delivery-replay',name),[],366,{reuse:process.argv.includes('--reuse')});
    worst=Math.max(worst,result.worst);
    replayed++;
   }
  }
 }
 console.log(JSON.stringify({arm,rendered,wrongSize,replayed,worst:replayed?worst:null}));
})().catch(err=>{console.error(err.message);process.exitCode=1});
