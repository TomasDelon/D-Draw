const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require('../sdk/node_modules/playwright');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch();
 try{
  const results=[];
  for(let run=0;run<5;run++)for(const ext of run%2?['svg','html']:['html','svg']){
   const p=await browser.newPage({offline:true,viewport:{width:728,height:440}});
   const session=await p.context().newCDPSession(p);
   await p.goto(pathToFileURL('output/speed/Trefoil.'+ext).href);
   await p.mouse.move(350,204);await p.mouse.down();
   const events=[];
   session.on('Tracing.dataCollected',({value})=>events.push(...value));
   const finished=new Promise(resolve=>session.once('Tracing.tracingComplete',resolve));
   await session.send('Tracing.start',{categories:'devtools.timeline,blink.user_timing',transferMode:'ReportEvents'});
   await p.evaluate(async()=>{
    const svg=document.querySelector('svg');
    for(let i=1;i<=50;i++){
     performance.mark('input-'+i);
     svg.dispatchEvent(new PointerEvent('pointermove',{pointerId:1,buttons:1,clientX:350+5*i,clientY:204+Math.sin(i/9)*95}));
     await new Promise(requestAnimationFrame);
     performance.mark('updated-'+i);
     await new Promise(requestAnimationFrame);
    }
   });
   await p.mouse.up();
   await session.send('Tracing.end');await finished;
   const marks=new Map(events.filter(e=>/^(input|updated)-\d+$/.test(e.name)).map(e=>[e.name,e.ts]));
   const paints=events.filter(e=>e.name==='Paint'&&e.dur>0);
   const times=[],cost=[];
   for(let i=1;i<=50;i++){
    const start=marks.get('input-'+i),updated=marks.get('updated-'+i),next=marks.get('input-'+(i+1))??Infinity;
    const matched=paints.filter(x=>x.ts>=updated&&x.ts<next);
    assert.ok(matched.length,ext+' missing paint '+i);
    const end=Math.max(...matched.map(e=>e.ts+e.dur));
    times.push((end-start)/1000);
    cost.push((end-Math.min(...matched.map(e=>e.ts)))/1000);
   }
   const quantile=(arr,q)=>arr.slice().sort((a,b)=>a-b)[Math.ceil(arr.length*q)-1];
   const row={ext,run,median:quantile(times,.5),p95:quantile(times,.95),paintMedian:quantile(cost,.5)};
   console.log(row);results.push({...row,times,cost});await p.close();
  }
  fs.writeFileSync(process.env.DDRAW_PAINT||'output/100/paint.json',JSON.stringify(results,null,2));
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,200));process.exitCode=1});
