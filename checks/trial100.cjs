const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('../sdk/node_modules/playwright');
const retest=process.argv.includes('--retest');
const root=path.resolve(retest?'output/100/retest':'output/100/trial'),sdk=require(retest?path.resolve('output/100/build/package'):root+'/package'),output=root+'/anonymous';
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-7,x+' != '+y);
function check(id,edit,s){
 const o=sdk.sampleDrawing(s,id===4?.8:0).observations;
 if(id===1){
  const {A,B,C,I}=o.points;
  assert.deepEqual(A,[-3,0]);assert.deepEqual(B,[3,0]);assert.deepEqual(C,edit?[-1,5]:[1,4]);
  for(const [a,b] of [[A,B],[B,C],[C,A]]){
   const x=b[0]-a[0],y=b[1]-a[1];
   near(Math.abs(x*(I[1]-a[1])-y*(I[0]-a[0]))/Math.hypot(x,y),I[1]);
  }
 }else if(id===2){
  const {P,T,U}=o.points;
  assert.deepEqual(P,[5,1]);assert.notDeepEqual(T,U);
  for(const [x,y] of [T,U]){
   near(Math.hypot(x,y),edit?3:2);near(x*(P[0]-x)+y*(P[1]-y),0);
  }
 }else if(id===3){
  near(o.thetaIncident,(edit?40:25)*Math.PI/180);near(o.thetaIncident,o.thetaReflected);
  assert.equal(o.thetaTransmitted,null);
 }else if(id===4){
  assert.ok(o.spectrumVisible);assert.equal(o.magnitudes.length,edit?7:5);
  o.magnitudes.forEach((v,i)=>near(v,1/(2*i+1)));
 }else if(id===5){
  near(o.x,edit?-2:2);near(o.y,4);near(o.slope,2*o.x);
 }else{
  near(o.radius,edit?3:4);near(o.height,edit?4:3);
  near(o.center[0]*2+o.center[1]+o.center[2]*2,edit?12:9);
 }
}
(async()=>{
 fs.mkdirSync(output,{recursive:true});
 const records=[];
 const prior=fs.existsSync(root+'/scores.json')?JSON.parse(fs.readFileSync(root+'/scores.json','utf8')):[];
 for(const model of (retest?['luna']:['terra','luna']))for(const phase of ['first','edit'])for(let id=1;id<=6;id++){
  const entry=require(root+'/'+model+'/'+phase+'.json')[id],s=entry.source||entry;
  const prefix=root+'/'+model+'/'+(!retest&&phase==='first'&&model==='luna'?'':phase+'-')+id;
  const tokenCount=s.match(/[A-Za-z_]\w*|\d*\.\d+|\d+|\S/g).length;
  const row={model,phase,id,tokenCount};records.push(row);
  if(!fs.existsSync(prefix+'.svg')){
   try{sdk.createRevision(s,{format:['','static-svg','interactive-svg','interactive-svg','animated-svg','static-svg','interactive-svg'][id]})}
   catch(e){row.error=e.message}
   continue;
  }
  const m=require(prefix+'.json'),svg=fs.readFileSync(prefix+'.svg','utf8');
  assert.equal(m.source.input.trim(),s.trim());
  assert.ok(sdk.rebuildRevision(m).artifact===svg);
  check(id,phase==='edit',s);
  row.verified=true;row.file=prefix+'.svg';
 }
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({offline:true});
  for(const row of records.filter(r=>r.verified).sort(()=>Math.random()-.5)){
   const key=prior.find(r=>r.phase===row.phase&&r.model===row.model&&r.id===row.id)?.key||require('node:crypto').randomBytes(4).toString('hex');
   row.key=key;
   for(const width of [365,720]){
    await page.setViewportSize({width,height:Math.round(width*.65)});
    await page.goto(require('node:url').pathToFileURL(row.file).href);
    if(row.id===4)await page.evaluate(()=>{document.documentElement.pauseAnimations();document.documentElement.setCurrentTime(4.8)});
    await page.screenshot({path:output+'/'+key+'-'+width+'.png'});
   }
  }
 }finally{await browser.close()}
 fs.writeFileSync(root+'/scores.json',JSON.stringify(records,null,2));
 console.log(records.filter(r=>r.verified).length,'of',records.length,'artifacts verified');
})().catch(e=>{console.error(e.message.slice(0,240));process.exitCode=1});
