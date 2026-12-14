const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const {generateDiagram}=require('./index.cjs');

const source=[
 'A=(1,2);B=(9,6);P=slide(A,B,.375,.25,.75)',
 'C=drag(2,1,1,3,0,2);Q=rotate(P,90,C);segment(A,B);line(C,Q)',
 'move(P,7,5);move(C,3,2);fit();names()'
].join('\n');
const close=(actual,expected,tolerance=1e-8)=>assert.ok(
 Math.abs(actual-expected)<tolerance,actual+' vs '+expected
);

async function run(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'dd-segment-transform-'));
 const cli=(...args)=>execFileSync(process.execPath,[path.join(__dirname,'generate-cli.cjs'),...args],{cwd:dir,encoding:'utf8'}).trim();
 const read=file=>fs.readFileSync(path.join(dir,file),'utf8');
 const url=file=>pathToFileURL(path.join(dir,file)).href;
 try{
  fs.writeFileSync(path.join(dir,'figure.dd'),source);
  assert.deepEqual(JSON.parse(cli('sample','figure.dd','.5')).points.Q,[0,6]);
  cli('frame','figure.dd','.5','half.svg');
  for(const mode of ['static','interactive','animated']){
   const svg=mode+'.svg',manifest=mode+'.json';
   cli('draw','figure.dd',svg,mode);
   assert.equal(read(svg),generateDiagram(source,{format:mode+'-svg'}).svg);
   cli('revision-share',manifest,svg,mode+'-portable.svg');
   assert.equal(cli('source',mode+'-portable.svg'),source);
   cli('revision-recover',mode+'-portable.svg',mode+'-recovered.svg',mode+'-recovered.json');
   assert.equal(read(mode+'-recovered.svg'),read(svg));
   assert.equal(JSON.parse(cli('revision-verify',mode+'-recovered.json',svg)).artifactVerified,true);
  }
  cli('edit','animated-portable.svg','edited.svg','replace','rotate(P,90,C)','rotate(P,-90,C)');
  cli('revision-rebuild','edited.json','rebuilt.svg');
  assert.equal(read('rebuilt.svg'),read('edited.svg'));
  assert.deepEqual(JSON.parse(cli('sample',cli('source','edited.svg'),'.5')).points.Q,[6,-2]);
  assert.doesNotMatch(read('animated.svg'),/<script/);

  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try{
   const page=await browser.newPage({viewport:{width:720,height:540},offline:true});
   const errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   await page.goto(url('interactive.svg'));
   const state=()=>page.evaluate(()=>document.documentElement.mathDiagram.snapshot().observations.points);
   assert.deepEqual((await state()).Q,[-.5,3]);
   assert.equal(await page.locator('.halo[data-link="Q"]').count(),0);
   const handle=page.locator('.halo[data-link="P"]');
   const endpoints=page.locator('#canvas circle[r="3.3"]');
   for(const [index,expectedP,expectedQ] of [[0,[3,3],[0,2]],[1,[7,5],[-2,6]]]){
    const target=await endpoints.nth(index).boundingBox();
    const box=await handle.boundingBox();
    await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
    await page.mouse.down();
    await page.mouse.move(target.x+target.width/2,target.y+target.height/2,{steps:8});
    await page.mouse.up();
    const {P,Q}=await state();
    P.forEach((v,i)=>close(v,expectedP[i]));
    Q.forEach((v,i)=>close(v,expectedQ[i]));
   }
   await assert.rejects(page.evaluate(()=>document.documentElement.mathDiagram.setParameters({PX:9,PY:6})),/outside domain/);
   assert.deepEqual((await state()).P,[7,5]);
   await page.evaluate(()=>document.documentElement.mathDiagram.setParameters({CX:3,CY:2}));
   assert.deepEqual((await state()).Q,[0,6]);
   assert.deepEqual(errors,[]);

   const playback=await browser.newPage({offline:true});
   const geometry=(time)=>playback.evaluate(time=>{
    const svg=document.documentElement;
    if(time!==null){
     svg.pauseAnimations();
     svg.setCurrentTime(time);
    }
    const coordinates={circle:['cx','cy'],line:['x1','y1','x2','y2']};
    return Array.from(svg.querySelectorAll('circle,line'),element=>
     coordinates[element.localName].map(name=>element[name].animVal.value));
   },time);
   await playback.goto(url('half.svg'));
   const half=await geometry(null);
   await playback.goto(url('static.svg'));
   const start=await geometry(null);
   await playback.goto(url('animated.svg'));
   for(const [time,expected] of [[0,start],[3,half],[6,start]]){
    const actual=await geometry(time);
    assert.equal(actual.length,expected.length);
    actual.forEach((element,i)=>element.forEach((value,j)=>close(value,expected[i][j],.001)));
   }
  }finally{await browser.close()}
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
 console.log('PASS CLI/SDK parity, portable recovery in all modes, revised rebuild, bounded drag and SVG playback');
}
run().catch(error=>{console.error(error);process.exitCode=1});
