// Exercise the packaged UI with its real controls and exported SVG timelines.
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const {chromium}=require('../sdk/node_modules/playwright');
const {pathToFileURL}=require('node:url');
async function run(){
 const root=path.resolve(process.argv[2]);
 const problems=require(path.join(root,'sdk/examples/studies/problems.json'));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  const page=await browser.newPage({offline:true});
  const errors=[],warnings=[],continuity=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  await page.goto(pathToFileURL(path.join(root,'index.html')).href);
  await page.fill('#search','case-47');
  assert.equal(await page.locator('#library button:visible').count(),1);
  await page.click('#library button:visible');
  await page.waitForSelector('#portable[href]');
  await page.fill('#source',await page.inputValue('#source')+'\nstyle(H,warning)');
  await page.waitForSelector('#portable[href]');
  const source=await page.evaluate(async()=>dd.recover(await (await fetch(document.querySelector('#portable').href)).text()));
  assert.match(source.input,/style\(H,warning\)$/);
  await page.click('#reset');
  await page.fill('#search','');
  for(const {key,mode} of problems){
   await page.selectOption('#example',key);
   await page.waitForSelector('#portable[href]');
   assert.equal(await page.locator('[data-mode][aria-pressed=true]').getAttribute('data-mode'),mode);
   const msg=await page.textContent('#status');
   if(msg!=='Ready to export')warnings.push([key,msg]);
   assert.equal(await page.inputValue('#source'),fs.readFileSync(path.join(root,'sdk/examples/studies',key+'.dd'),'utf8').trim());
  }
  for(const {key,mode} of problems.filter(p=>p.mode==='animated-svg')){
   await page.goto(pathToFileURL(path.join(root,'drawings/light',key+'-animated.svg')).href);
   const stats=await page.evaluate(()=>{
    const svg=document.documentElement;
    svg.pauseAnimations();
    const text=Array.from(svg.querySelectorAll('text')).filter(el=>el.previousElementSibling?.localName==='circle');
    const duration=svg.querySelector('animate,animateTransform').getSimpleDuration();
    let max=0,previous=[];
    for(let i=0;i<=384;i++){
     svg.setCurrentTime(duration*i/384);
     previous=text.map((el,j)=>{
      const p=el.previousElementSibling;
      const a=el.getBoundingClientRect(),b=p.getBoundingClientRect();
      const dx=(a.x-b.x+(a.width-b.width)/2)/svg.getScreenCTM().a;
      const dy=(a.y-b.y+(a.height-b.height)/2)/svg.getScreenCTM().d;
      if(i)max=Math.max(max,Math.hypot(previous[j].dx-dx,previous[j].dy-dy));
      return {dx,dy};
     });
    }
    return {labels:text.length,maxStep:max};
   });
   if(stats.labels)continuity.push({key,...stats});
  }
  console.log(JSON.stringify({selected:problems.length,warnings,continuity,errors}));
  assert.deepEqual(errors,[]);
  assert.ok(continuity.length>0&&continuity.every(row=>row.maxStep<4));
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
