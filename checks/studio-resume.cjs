// Take one independent physical or geometric edit per topic from the extracted
// delivery. Confirm the new math after sharing. No model or network required.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]);
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'studio-resume-'));
const cli=(...args)=>execFileSync(process.execPath,[path.join(root,'sdk/generate-cli.cjs'),...args],{cwd:dir,env:{...process.env,NODE_PATH:''},encoding:'utf8'}).trim();
const cases=[
 ['triangle midline','midline','(3,-1)','(4,-1)',q=>q.points.E[0]-q.points.D[0],3.5],
 ['glide reflection','glide','shift(Q,3,0)','shift(Q,2,0)',q=>q.points.C[0]-q.points.P[0],2],
 ['moving basis','basis','scale(B,.5)','scale(B,1)',q=>Math.hypot(...q.points.C),Math.sqrt(8)],
 ['elliptical polarization','polarization','ellipse(P,3,1)','ellipse(P,3,.5)',q=>q.points.P[1],.5],
 ['stationary maximum','maximum','[2,0,-.5]','[3,0,-.5]',q=>q.points.P[1],3],
 ['crossing a current','river','A=(2,0)','A=(1,0)',q=>q.points.Q[0]-q.points.P[0],1],
 ['conical frustum','frustum','frustum(2)','barrel(2)',q=>q.radius,1.25]
];
const results=[];
try{
 for(const [query,key,before,after,measure,target] of cases){
  const found=cli('studies','--find',query).split('\n');
  assert.ok(found.includes(key));
  const source=cli('studies',key);
  for(const mode of ['static','interactive','animated']){
   const file=path.join(root,'drawings/dark',key+'-'+mode+'.svg');
   const original=fs.readFileSync(file);
   const name=key+'-'+mode;
   const portable=name+'-shared.svg';
   assert.equal(cli('source',file),source);
   cli('edit',file,name+'.svg','replace',before,after);
   cli('revision-share',name+'.json',name+'.svg',portable);
   const edited=cli('source',portable);
   assert.equal(edited,source.replace(before,after));
   assert.deepEqual(fs.readFileSync(file),original);
   const value=measure(JSON.parse(cli('sample',edited,'.25')));
   assert.ok(Math.abs(value-target)<1e-8,key+' '+value+' vs '+target);
  }
  results.push({query,key,before,after,target});
 }
 console.log(JSON.stringify({node:process.version,modes:3,results},null,2));
}finally{fs.rmSync(dir,{recursive:true})}
