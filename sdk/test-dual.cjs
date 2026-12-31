const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),zlib=require('node:zlib');
const {generateDiagram,generateBatch,prepareDirect,acceptDirect,validateDirectSVG,resolveProfile,defaultProfile,capabilities}=require('./index.cjs');
const {authorInversion}=require('./examples/direct-inversion.cjs');
const {makeInlinePage}=require('./inline-page.cjs');
const {digest}=require('./profiles.cjs');
const projection=require('./examples/projection.json'),curve=require('./examples/cubic-tangent.json');
const technical=require('./examples/profile-technical.json'),mono=require('./examples/profile-monochrome.json');
const out=path.join(__dirname,'output','dual');fs.mkdirSync(out,{recursive:true});
const write=(name,body)=>fs.writeFileSync(path.join(out,name),body);
const tests=[],files=[];const check=(name,fn)=>{fn();tests.push(name)};
check('Profile inheritance, stable hashes, and no mutation',()=>{
 const p=resolveProfile(technical,{grid:'never',palette:{light:{primary:'#123456'}}},{theme:'dark'});
 assert.equal(p.grid,'never');assert.equal(p.palette.light.primary,'#123456');assert.equal(p.palette.light.secondary,technical.palette.light.secondary);
 assert.equal(technical.grid,'always');assert.equal(digest(resolveProfile(p)),digest(p));assert.equal(digest({a:1,b:2}),digest({b:2,a:1}));
 assert.notEqual(digest(p),digest(resolveProfile(p,{precision:{lengths:3}})));
 assert.equal(prepareDirect({profile:{theme:'auto'},hostTheme:'dark'}).theme,'dark');
 assert.equal(prepareDirect({profile:{theme:'auto'}}).themeResolution,'light-fallback');
 assert.equal(generateDiagram(projection,{profiles:{application:technical,project:{grid:'never'},illustration:{grid:'always'}}}).profileHash,digest(resolveProfile(technical,{grid:'never'},{grid:'always'})));
});
check('Unknown or invalid settings reject; drag dimming cannot be enabled',()=>{
 for(const p of [{version:2},{palette:{light:{primary:'red'}}},{geometry:{strokeScale:0}},{interaction:{dimWhileDragging:true}},{animation:{labelMs:500}},{grid:true},{unknown:1},{precision:{angles:-1}},JSON.parse('{"__proto__":{"polluted":true}}')])assert.throws(()=>resolveProfile(p));
 assert.equal({}.polluted,undefined);assert.throws(()=>generateDiagram(curve,{mode:'other'}));assert.throws(()=>generateDiagram(curve,{unrecognized:true}));
});
check('Auto routes only unsupported capabilities to direct authoring',()=>{
 const result=generateDiagram({kind:'inversion',title:'Circle inversion'});
 assert.equal(result.status,'needs-direct-authoring');assert.equal(result.mode,'direct');assert(result.unsupported.includes('kind'));
 assert.equal(generateDiagram(projection).mode,'compiled');assert.equal(generateDiagram(projection,{mode:'direct'}).status,'needs-direct-authoring');
 assert.throws(()=>generateDiagram({kind:'inversion'},{mode:'compiled'}),/Unsupported/);
 assert.throws(()=>generateDiagram({...projection,vector:{...projection.vector,initial:[99,0]}}),/outside/);
 assert.throws(()=>generateDiagram({...curve,schemaVersion:9}),/schema version/);
 assert.equal(generateDiagram('vector',{profile:technical}).status,'needs-direct-authoring');
 assert.throws(()=>generateDiagram('vector',{mode:'compiled',profile:technical}),/Unsupported profile settings/);
});
const cfgs=[['default',{}],['technical',technical],['monochrome',mono],['compact',{grid:'never',axes:'never',ticks:'never',vectors:{arrowhead:'none'},precision:{lengths:0,angles:0,coordinates:0,slopes:0},interaction:{zoom:false,hover:false,focus:'off',snapping:'never'},animation:{reducedMotion:'always',labelMs:0},typography:{math:'mono',text:'sans'},geometry:{strokeScale:1.2,pointScale:1.2,dashScale:1.4}}]];
const before=JSON.stringify(projection);const comps=[];
check('Same data-only projection compiles across four profiles and two themes',()=>{
 for(const [name,profile]of cfgs)for(const theme of ['light','dark']){
  const options={mode:'compiled',profile,theme};const a=generateDiagram(projection,options),b=generateDiagram(projection,options);
  assert.equal(a.svg,b.svg);assert.equal(a.mode,'compiled');assert(a.metrics.bytes<50000);
  const stat=generateDiagram(projection,{...options,format:'static-svg'});assert(!stat.svg.includes('<script'));assert.equal(stat.metrics.posterBytes,a.metrics.posterBytes);
  const live=generateDiagram(projection,{...options,format:'inline-svg'});assert.equal(live.svg,stat.svg);
  write('projection-'+name+'-'+theme+'.svg',a.svg);write('projection-'+name+'-'+theme+'-static.svg',stat.svg);
  write('projection-'+name+'-'+theme+'.html',generateDiagram(projection,{...options,format:'html'}).html);
  files.push({id:'projection',name,theme,bytes:a.metrics.bytes,profileHash:a.profileHash,sha256:a.metrics.sha256});
  if(theme==='light'&&name!=='compact')comps.push({...live,title:'Projection · '+name});
 }
 assert.equal(JSON.stringify(projection),before);
 const a=generateDiagram(projection,{profile:technical}).svg,b=generateDiagram(projection,{profile:mono}).svg;
 assert(a.includes('#315b91')&&b.includes('#272727'));assert(a.includes('#d8e0e6')&&!b.includes('stroke="#d9e2e1"'));
});
check('Configured curve uses declared precision, sampling, styles and exact spec input',()=>{
 for(const [name,profile]of [['technical',technical],['compact',cfgs[3][1]]]){
  const p=structuredClone(profile);delete p.vectors;
  const a=generateDiagram(curve,{mode:'compiled',profile:p,format:'inline-svg'});write('curve-'+name+'.html',generateDiagram(curve,{profile:p,format:'html'}).html);
  assert(a.svg.includes('f(x) = (x³ − 4x)/12'));
  if(name==='compact')assert(!a.svg.includes('stroke="#d9e2e1"'));
 }
 assert.equal(curve.readouts[0].decimals,undefined);
});
check('Direct SVG is accepted byte-for-byte, with explicit author profile attestation',()=>{
 for(const theme of ['light','dark']){
  const options={profile:technical,theme,mode:'direct'},submission=authorInversion(options),a=acceptDirect(submission,options);
  assert.equal(a.svg,submission.svg);assert.equal(a.validation.structuralValidation,'passed');assert.equal(a.validation.scriptCount,1);assert.equal(a.mode,'direct');
  assert.equal(generateDiagram(submission,{...options,mode:'auto'}).svg,a.svg);assert.throws(()=>generateDiagram(submission,{...options,mode:'compiled'}));assert.throws(()=>acceptDirect(submission,{...options,theme:theme==='light'?'dark':'light'}));
  write('inversion-'+theme+'.svg',a.svg);write('inversion-'+theme+'.manifest.json',JSON.stringify(Object.fromEntries(Object.entries(submission).filter(([k])=>k!=='svg')),null,2));
  const staticSVG=a.svg.replace(/<script\b[^>]*>[^]*?<\/script>/,'');validateDirectSVG(staticSVG,{format:'static-svg'});write('inversion-'+theme+'-static.svg',staticSVG);
  files.push({id:'circle-inversion',name:'technical',theme,bytes:a.metrics.bytes,profileHash:a.profileHash,sha256:a.metrics.sha256});
  assert.equal(a.profileHash,files.find(f=>f.id==='projection'&&f.name==='technical'&&f.theme===theme).profileHash);
 }
});
check('Validator rejects malformed XML, external resources, bad IDs, absent artwork, and invalid script syntax without running code',()=>{
 const head='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><title>Test</title>';
 const circle='<circle cx="50" cy="50" r="10"/>';
 for(const x of [head+'<g></svg>',head+'<image href="https://example.com/a.png"/>'+circle+'</svg>',head+'<circle id="x"/><circle id="x"/></svg>',head+'<use href="#bad"/>'+circle+'</svg>',head+'<script>let x=;</script>'+circle+'</svg>',head+'<script>let a=1;</script></svg>',head+'<foreignObject/>'+circle+'</svg>',head+'<circle onclick="alert(1)"/>'+circle+'</svg>'])assert.throws(()=>validateDirectSVG(x));
 assert.equal(validateDirectSVG(head+circle+'<script>throw Error("not executed")</script></svg>').scriptCount,1);
 assert.throws(()=>validateDirectSVG(head+circle+'<script>let a=1</script></svg>',{format:'static-svg'}));
});
check('Direct validator supplies regular-file stdin and removes temporary input on success and failure',()=>{
 const os=require('node:os');
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'math-diagrams-validator-test-'));
 const keys=['TMPDIR','TMP','TEMP','PYTHON','PYTHONIOENCODING'];
 const before=Object.fromEntries(keys.map(k=>[k,process.env[k]]));
 try{
  for(const k of keys.slice(0,3))process.env[k]=temp;
  process.env.PYTHONIOENCODING='cp1252';
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><title>Échantillon</title><circle cx="50" cy="50" r="10"/></svg>';
  assert.equal(validateDirectSVG(svg,{format:'static-svg'}).title,'Échantillon');
  assert.deepEqual(fs.readdirSync(temp),[]);
  assert.throws(()=>validateDirectSVG('<invalid>',{format:'static-svg'}));
  assert.deepEqual(fs.readdirSync(temp),[]);
  process.env.PYTHON=path.join(temp,'missing-python');
  assert.throws(()=>validateDirectSVG(svg,{format:'static-svg'}),/Direct structural validator unavailable/);
  assert.deepEqual(fs.readdirSync(temp),[]);
 }finally{
  for(const k of keys)if(before[k]===undefined)delete process.env[k];else process.env[k]=before[k];
  fs.rmSync(temp,{recursive:true,force:true});
 }
});
check('Direct validation runs with the compiler absent',()=>{
 const os=require('node:os'),{spawnSync}=require('node:child_process');
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'math-diagrams-direct-'));
 try{
  for(const name of ['generation.cjs','drawing-family.cjs','profiles.cjs','palette.cjs','direct-validator.py'])fs.copyFileSync(path.join(__dirname,name),path.join(temp,name));
  const sample=authorInversion();fs.writeFileSync(path.join(temp,'sample.json'),JSON.stringify(sample));
  const run=spawnSync(process.execPath,['-e',"const {acceptDirect}=require('./generation.cjs');const s=require('./sample.json');if(acceptDirect(s).svg!==s.svg)process.exit(1)"],{cwd:temp,encoding:'utf8'});
  assert.equal(run.status,0,run.stderr);
  const options={format:'static-svg'},stat=authorInversion(options);
  assert.equal(acceptDirect(stat,options).validation.scriptCount,0);
 }finally{fs.rmSync(temp,{recursive:true,force:true})}
});
// A trusted authored direct fixture can mount directly in HTML. Its script
// uses currentScript.ownerSVGElement, not document.documentElement.
const inversion=fs.readFileSync(path.join(out,'inversion-light.svg'),'utf8');
const demo=makeInlinePage(comps,{title:'Math Diagrams | Profiles and generation modes'}).html.replace('</main>','<section><h1>Circle inversion · direct authoring</h1><div class="diagram">'+inversion+'</div></section></main>');
write('comparison.html',demo);
(async()=>{
 const inputs=[projection,curve,{kind:'inversion',title:'Circle inversion'},authorInversion()];
 const a=await generateBatch(inputs),b=await generateBatch(inputs,{parallel:true,concurrency:2});
 assert.deepEqual(a.map(r=>[r.status,r.mode,r.metrics?.sha256,r.reason]),b.map(r=>[r.status,r.mode,r.metrics?.sha256,r.reason]));tests.push('Mixed independent batches, sequential default and bounded parallel produce identical results in order');
 write('report.json',JSON.stringify({tests,files,capabilities:capabilities()},null,2)+'\n');console.log(JSON.stringify({tests,files},null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
