// Run the unmodified direct submission in installed browser engines.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {writeFileSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const require=createRequire(import.meta.url),pw=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fixture=fileURLToPath(new URL('./artifact.svg',import.meta.url));
const results={artifactSha256:createHash('sha256').update(readFileSync(fixture)).digest('hex')};
assert.equal(results.artifactSha256,'8df8826e2d8b8a59a701ce253e3f6b76681e796fb501da9fb153f5a8c148b2b9');
for(const name of process.argv.slice(2).length?process.argv.slice(2):['chromium','firefox','webkit']){
 let browser;
 try{
  browser=await pw[name].launch({headless:true});const context=await browser.newContext({offline:true,viewport:{width:900,height:700}}),page=await context.newPage(),errors=[],network=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())});
  await page.goto(pathToFileURL(fixture).href);await page.waitForFunction(()=>!!document.documentElement.mathDiagram);
  const read=()=>page.evaluate(()=>document.documentElement.mathDiagram.snapshot()),initial=await read(),b=await page.locator('#D').boundingBox();
  await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();let count=0;
  for(let i=1;i<=16;i++){
   await page.mouse.move(b.x+b.width/2+40*i/16,b.y+b.height/2+28*i/16);const s=await read(),p=s.points;
   const area=ks=>Array.from(ks).reduce((sum,k,j)=>{const a=p[k],q=p[ks[(j+1)%ks.length]];return sum+a[0]*q[1]-a[1]*q[0]},0)/2;
   assert(Math.abs(area('ABCD')-2*area('EFGH'))<1e-10);assert(Math.abs(s.area-area('ABCD'))<1e-10);count++;
  }
  await page.mouse.up();assert.notDeepEqual(await read(),initial);await page.evaluate(()=>document.documentElement.mathDiagram.undo());assert.deepEqual(await read(),initial);
  const svg=await page.evaluate(()=>document.documentElement.mathDiagram.exportSVG());assert(!svg.includes('<script'));assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
  results[name]={passed:true,version:browser.version(),dragSamples:count,errors,network};
 }catch(e){results[name]={passed:false,error:String(e.message||e).slice(0,2000)}}finally{await browser?.close()}
}
writeFileSync(new URL('./cross-browser-run.json',import.meta.url),JSON.stringify(results,null,2));console.log(JSON.stringify(results,null,2));
if(Object.values(results).some(r=>r?.passed===false))process.exitCode=1;
