// Alternate the package order on every repeat. Record generation and gesture
// costs separately. The browser test includes layout, excluding display refresh.
const path=require('node:path');
const assert=require('node:assert/strict');
const {chromium}=require('../sdk/node_modules/playwright');
const {execFileSync}=require('node:child_process');
const {getEncoding}=require('js-tiktoken');
const encoder=getEncoding('o200k_base');
const dirs=process.argv.slice(2).map(p=>path.resolve(p));
assert.equal(dirs.length,2);
const packs=dirs.map(dir=>require(dir));
const {readStudy}=require(path.join(dirs[0],'studies.cjs'));
const quantiles=values=>{
 const sorted=values.slice().sort((a,b)=>a-b);
 return {n:sorted.length,median:+sorted[Math.ceil(sorted.length/2)-1].toFixed(3),p95:+sorted[Math.ceil(sorted.length*.95)-1].toFixed(3)};
};
const timings=()=>({warm:[],cold:[],bytes:[],gesture:[]});
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  const page=await browser.newPage({offline:true,viewport:{width:720,height:540}});
  const samples=[['case-07','interactive'],['case-47','animated'],['case-47','interactive'],['case-37','static'],['altitude','interactive'],['case-26','animated']];
  const results=[];
  for(const [key,mode] of samples){
   const source=readStudy(key),format=mode+'-svg';
   const records=[timings(),timings()];
   for(let iteration=0;iteration<=20;iteration++){
    for(const idx of iteration%2?[1,0]:[0,1]){
     const pkg=packs[idx],row=records[idx];
     const t=performance.now();
     const result=pkg.createRevision(source,{format});
     const elapsed=performance.now()-t;
     if(!iteration)continue;
     row.warm.push(elapsed);
     row.bytes.push(Buffer.byteLength(result.artifact));
     if(iteration<=5){
      const start=performance.now();
      execFileSync(process.execPath,['-e','require(process.argv[1]).createRevision(process.argv[2],{format:process.argv[3]})',dirs[idx],source,format]);
      row.cold.push(performance.now()-start);
     }
     if(mode==='interactive'&&iteration===1){
      await page.goto('data:image/svg+xml;base64,'+Buffer.from(result.artifact).toString('base64'));
      const el=key==='case-47'?page.locator('svg').first():page.locator('[data-control]').first();
      await el.focus();
      row.gesture=await page.evaluate(()=>{
       const root=document.documentElement;
       const t=[];
       for(let i=0;i<110;i++){
        const start=performance.now();
        const before=i===0?root.innerHTML:null;
        document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:i%2?'ArrowRight':'ArrowLeft',bubbles:true,cancelable:true}));
        root.getBBox();
        if(i===0&&before===root.innerHTML)throw Error("No keyboard response");
        if(i>=10)t.push(performance.now()-start);
       }
       return t;
      });
     }
    }
   }
   const summary=records.map(record=>Object.fromEntries(Object.entries(record).filter(([,v])=>v.length).map(([k,v])=>[k,quantiles(v)])));
   results.push({key,format,reference:summary[0],release:summary[1]});
  }
  const discovery=dirs.map((dir,i)=>{
   const cli=(...a)=>execFileSync(process.execPath,[path.join(dir,'generate-cli.cjs'),'studies',...a],{encoding:'utf8'}).trim();
   const query='sphere';
   const list=cli('--find',query);
   return {catalogTokens:encoder.encode(cli()).length,queryTokens:encoder.encode(list).length,
    ...(i?{bestTokens:encoder.encode(cli('--best',query)).length}:{})};
  });
  console.log(JSON.stringify({node:process.version,browser:browser.version(),results,discovery},null,2));
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
