// Build-time compiler. No browser APIs, services or AI dependencies here.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),crypto=require('node:crypto');
const {Worker,isMainThread,parentPort,workerData}=require('node:worker_threads');
const root=path.join(__dirname,'source'),sources=new Map();
function read(n){
 if(!sources.has(n))sources.set(n,fs.readFileSync(path.join(root,n),'utf8'));
 return sources.get(n);
}
const nativeIndex=JSON.parse(read('native/index.json'));
const index=require('./source/recipe-index.json'), families=Object.keys(index.families);
const gzip=s=>zlib.gzipSync(s,{level:9}).toString('base64');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const json=s=>JSON.stringify(s).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
const catalog=JSON.parse(read('catalog.json')),catalogMap=new Map(catalog.map(d=>[d.id,d]));
function listDiagrams(){return structuredClone(catalog)}
const checked=new Set();
function indexedSource(name,record){
 const src=read(name+'.js');
 if(!checked.has(name)){
  if(hash(src)!==record.digest)throw Error('Stale index for '+name+'. Run npm run build:index');
  checked.add(name);
 }
 return src;
}
function getFamily(name){
 if(!families.includes(name))throw Error('Unknown source family');
 const record=index.families[name];
 return {name,s:indexedSource(name,record),cuts:record.cuts};
}
function pruneFamily(f,ids){
 let s=f.s;
 for(const [a,b,users] of f.cuts)if(!users.some(id=>ids.has(id)))s=s.slice(0,a)+s.slice(b);
 return s;
}
const moduleCache=new Map();
function factory(key){if(!moduleCache.has(key))moduleCache.set(key,read('native/modules/'+key+'.js').trim());return moduleCache.get(key)}
function nativePack(ids){
 const pool=[],positions=new Map(),records={};let before=0;
 for(const id of ids){const n=nativeIndex[id];if(!n)continue;
  const xml=read('native/'+id+'-poster.svg'),start=xml.indexOf('<g id="md-poster"');if(start<0)throw Error('Poster boundary');
  // The HTML loader mounts the actual live SVG. A hidden 750 KB sphere poster
  // is not useful in this HTML output. The original poster remains in SVG exports.
  const shell=xml.slice(0,start)+'<g id="md-poster"/></svg>';
  records[id]={shell,modules:n.modules.map(m=>{
   const src=factory(m.key);before+=Buffer.byteLength(src);
   if(!positions.has(m.key)){positions.set(m.key,pool.length);pool.push(src)}
   return [m.id,positions.get(m.key),m.deps];
  }),tail:n.tail};
 }
 const payload=gzip(JSON.stringify({pool,records}));return {payload,unique:pool.length,uncompressedBefore:before,uncompressedAfter:pool.reduce((a,s)=>a+Buffer.byteLength(s),0)};
}
function stripFunction(source,name){
 const [length,digest]=index.functions[name],start=source.indexOf('function '+name+'(');
 if(start<0||hash(source.slice(start,start+length))!==digest)throw Error('Stale source index for '+name+'. Run npm run build:index');
 return source.slice(0,start)+source.slice(start+length);
}
function safeNativeSource(s){
 const a=s.indexOf('  const raw=Uint8Array.from(atob(embedded[demo.id].gzip)'),b=s.indexOf('  if(!frame.isConnected)return;',a);
 if(a<0||b<0)throw Error('Missing native decode');s=s.slice(0,a)+`  const {shell:doc,program}=await decodeNative(demo.id);\n`+s.slice(b);
 s=s.replace("const scripts=Array.from(node.querySelectorAll('script'),n=>{n.remove();return n.textContent});","const scripts=[program];");
 return s;
}
function presentationSource(native){let s=read('presentation.js');if(native)return s;
 const a=s.indexOf(' function native(id,root){'),b=s.indexOf(' return {decimal,focusTimer',a);if(a<0||b<0)throw Error('Missing native presentation');return (s.slice(0,a)+s.slice(b)).replace('setTerm,native,labelOffset','setTerm,labelOffset');
}
function runtimeSource(inline){const s=read('runtime.js');return inline?s:stripFunction(s,'mountStudy')}
function quantitySource(ids,custom){
 const q=index.quantities,source=indexedSource('quantities',q);
 const parts=q.entries.filter(([id])=>ids.has(id)).map(([,a,b])=>source.slice(a,b));
 let s=source.slice(0,q.start)+'{'+parts.join(',')+'}'+source.slice(q.end);
 if(custom)s=s.replace('function quantityRanges(id,k,s,row,col){','function quantityRanges(id,k,s,row,col){\n if(customRanges[id])return customRanges[id][k]??[];');
 return s;
}
function makeHTML(entries,{theme='auto',compress=true}={}){
 if(!['auto','light','dark'].includes(theme))throw RangeError('Invalid theme');
 const ids=new Set(entries.filter(x=>x.kind==='registered').map(x=>x.id)),native=entries.some(x=>x.native),inline=entries.some(x=>!x.native),custom=entries.some(x=>x.kind==='spec');
 const pack=native?nativePack([...ids]):null;
 const selected=families.filter(name=>entries.some(d=>d.family===name)).map(getFamily).map(f=>{
  const selected=pruneFamily(f,ids);
  return f.name==='originals'?safeNativeSource(selected):selected;
 });
 let gallery=read('gallery.js');gallery=gallery.replace(/const groups=Array.from[^\n]*\n[^\n]*\n/,'');
 // Explicit order belongs to the request, never to the old gallery's grouping.
 gallery=gallery.replace('const states=new Map();',`cases.sort((a,b)=>requestOrder.indexOf(a.id)-requestOrder.indexOf(b.id));\nfor(const c of cases){const preset=requestPresets[c.id];if(preset!=null&&!c.presets?.some(p=>p[0]===preset))throw Error('Unknown preset '+preset);if(!c.native&&preset!=null)c.initial={...c.initial,...c.presets.find(p=>p[0]===preset)[1]};}\nconst states=new Map();`);
 gallery=gallery.replace('let themeMode=\'auto\',resolvedTheme=\'light\';',`let themeMode=${json(theme)},resolvedTheme='light';`);
 if(theme!=='auto')gallery=gallery.replace(/try\{const saved=localStorage.getItem\('math-diagrams-theme'\);[^\n]*\n/,'');
 if(!native)gallery=gallery.replaceAll('(demo.native?mountNative:mountStudy)','mountStudy').replace('if(demo.native){const saved=player.snapshot();player.destroy();player=mountNative(demo,saved)}else player.action(\'theme\');',"player.action('theme');");
 if(!inline)gallery=gallery.replaceAll('(demo.native?mountNative:mountStudy)','mountNative');
 gallery=gallery.replace("$('prev').onclick=()=>go(current-1);$('next').onclick=()=>go(current+1);","if($('prev'))$('prev').onclick=()=>go(current-1);if($('next'))$('next').onclick=()=>go(current+1);");
 gallery=gallery.replace("if(e.key==='PageUp'||e.key==='PageDown'){e.preventDefault();go(current+(e.key==='PageUp'?-1:1));return}","if(e.key==='PageUp'||e.key==='PageDown'){if(cases.length>1){e.preventDefault();go(current+(e.key==='PageUp'?-1:1))}return}");
 gallery=gallery.replace('function go(index){','function go(index){\n if(player&&cases.length===1)return;');
 gallery=gallery.replace('go(Math.max(0,cases.findIndex(d=>d.id===location.hash.slice(1))));',`go(Math.max(0,cases.findIndex(d=>d.id===location.hash.slice(1))));\nwindow.MathDiagram=Object.freeze({list:()=>cases.map(({id,title})=>({id,title})),snapshot:()=>player.snapshot(),select:id=>{const i=cases.findIndex(c=>c.id===id);if(i<0)throw RangeError('Unknown diagram');go(i)},setTheme:m=>{if(!['auto','light','dark'].includes(m))throw RangeError('Unknown theme');applyTheme(m)},exportSVG:()=>player.exportSVG(),reset:()=>player.action('reset'),zoomIn:()=>player.action('in'),zoomOut:()=>player.action('out')});`);
 let code=`'use strict';\nconst requestOrder=${json(entries.map(x=>x.id))};\nconst requestPresets=${json(Object.fromEntries(entries.filter(x=>x.preset!=null).map(x=>[x.id,x.preset])))};\n`;
 if(native)code+=`const packedNative=${json(pack.payload)};\n`+read('native-loader.js')+'\n';
 code+=[presentationSource(native),read('study-core.js'),runtimeSource(inline),...selected].join('\n;\n');
 if(custom){const specs=entries.filter(x=>x.kind==='spec');code+='\n;\n'+[...new Set(specs.flatMap(s=>specFiles[s.specKind]))].map(browserSource).join('\n;\n')+'\nconst customRanges={};\n'+specs.map(specRegister).join('\n')}
 code+='\n;\n'+quantitySource(ids,custom)+'\n;\n'+gallery;
 // A single gzip stream for the JavaScript removes repeated boilerplate and
 // avoids transmitting other studies. No eval or remote asset requests.
 const boot=compress?`(async()=>{try{const bytes=Uint8Array.from(atob('${gzip(code)}'),c=>c.charCodeAt(0)),src=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text();const s=document.createElement('script');s.textContent=src;document.body.append(s);s.remove()}catch(e){const n=document.getElementById('explain');n.hidden=false;n.textContent=String(e.message||e);console.error(e)}})();`:code.replace(/<\/script/gi,'<\\/script');
 let shell=read('shell.html').replace('/*CSS*/',()=>read('single.css')).replace('/*JS*/',()=>boot);
 if(entries.length===1)shell=shell.replace(/<button id="prev"[\s\S]*?<\/button>\s*<button id="next"[\s\S]*?<\/button>/,'').replace('<label class="theme-switch">','<label class="theme-switch single">');
 return {html:shell,metrics:{bytes:Buffer.byteLength(shell),sourceBytes:Buffer.byteLength(code),diagrams:entries.length,nativeFactories:pack?.unique??0,nativeBefore:pack?.uncompressedBefore??0,nativeAfter:pack?.uncompressedAfter??0,sha256:hash(shell)}};
}
const {validateCurveStudy}=require('./validate.cjs');
const {validateProjection}=require('./validate-projection.cjs');
const {validateConstruction}=require('./validate-construction.cjs');
const {validateSphereSection}=require('./validate-section.cjs');
const {resolveProfile,resolveTheme,assertCapabilities,runtimeProfile,profileDescription,UnsupportedCapabilityError}=require('./profiles.cjs');
const specFiles={curve:['coordinates.js','declarative.js'],projection:['coordinates.js','projection.js'],construction:['construction-model.js','coordinates.js','construction.js'],'sphere-section':['section.js']};
const registerNames={curve:'registerCurveStudy',projection:'registerProjectionStudy',construction:'registerConstruction','sphere-section':'registerSphereSection'};
function browserSource(file){
 const s=read(file);
 return file==='construction-model.js'?s.replace(/^if\(typeof module!==.*module.exports=constructionMath;$/m,''):s;
}
function specSource(entry,options){
 return specFiles[entry.specKind].map(file=>{
  let src=browserSource(file);
  if(file==='declarative.js'&&(options.classic||options.previousView||options.priorAxis))src=require('./layout-drawing.cjs').priorAxis(src);
  if(file==='construction-model.js')src=require('./layout-drawing.cjs').modelProgram(src,entry.spec);
  if(file==='construction.js')src=require('./layout-drawing.cjs').legacyProgram(src,entry.spec);
  if(file==='coordinates.js'&&entry.specKind!=='construction'){
   if(entry.specKind==='projection')src=stripFunction(src,'configuredCoordinates');
   if(entry.specKind==='curve')src=stripFunction(src,'configuredArrow');
  }
  return src;
 }).join('\n;\n');
}
// Attach the sampled trajectory only to studies that request it. Other
// construction programs retain their original bytes and revision identities.
const installTraces=require('./trace-layer.cjs');
function specRegister(entry){
 const register=registerNames[entry.specKind]+'('+json(entry.spec)+',customRanges);';
 if(!entry.spec.traces)return register;
 const layer=entry.spec.traces.some(p=>p.closed)?installTraces:installTraces.toString().replace(/if\(path.closed\).*\n  else /,'');
 return register+'('+layer+')(cases.at(-1));';
}
function normalize(input,options={}){
 if(typeof input==='string'){const d=catalogMap.get(input);if(!d)throw RangeError('Unknown diagram '+input);if(options.preset!=null&&!d.presets.includes(options.preset))throw RangeError('Unknown preset '+options.preset+' for '+input);return {...d,kind:'registered',preset:options.preset};}
 if(!input||Object.getPrototypeOf(input)!==Object.prototype)throw TypeError('Expected a data-only diagram specification');
 const {schemaVersion,kind,...data}=input;
 if(schemaVersion!==undefined&&schemaVersion!==1)throw RangeError('Unsupported diagram schema version');
 const specKind=kind??'curve';
 if(!Object.hasOwn(specFiles,specKind))throw new UnsupportedCapabilityError('Unsupported mathematical family: '+specKind,['kind']);
 const spec=({curve:validateCurveStudy,projection:validateProjection,construction:validateConstruction,'sphere-section':validateSphereSection})[specKind](data,options.profile,specKind==='construction'&&options.format==='static-svg',!!options.drawing);
 if(options.drawing)require('./svg-markup.cjs').stabilizeSamples(spec);
 if(options.preset!=null&&!spec.presets?.some(p=>p[0]===options.preset))throw RangeError('Unknown preset '+options.preset+' for '+spec.id);
 if(catalogMap.has(spec.id))throw Error('Custom ID conflicts with catalog');return {id:spec.id,title:spec.title,native:false,kind:'spec',specKind,spec,preset:options.preset};
}
const {buildPortable}=require('./portable.cjs');
const {makeInlineModule,makeInlinePage}=require('./inline-page.cjs');
function portableSVG(entry,options,sampler=false){return buildPortable(entry,options,{sampler,read,nativeIndex,factory,getFamily,pruneFamily,presentationSource,runtimeSource,quantitySource,stripFunction,specSource,specRegister})}
// Use exactly the same validated, compiler-owned study as the poster and document.
function captureFrames(input,profile,theme,classic=false,previousView=false,priorAxis=false){
 const options={format:'static-svg',drawing:true,classic,previousView,priorAxis,profile:resolveProfile(profile),theme};
 const entry=normalize(input,options);
 if(entry.kind!=='spec')throw TypeError('Expected a data study');
 const coverage=assertCapabilities(entry,options.profile);
 return {...portableSVG(entry,options,true),coverage,spec:entry.spec};
}
function renderDiagram(input,options={}){
 let profileInfo;
 if(options.profile!==undefined){const profile=resolveProfile(options.profile,options.theme!==undefined?{theme:options.theme}:undefined,options.posterQuality!==undefined?{rendering:{posterQuality:options.posterQuality}}:undefined);profileInfo=profileDescription(profile,options.hostTheme);options={...options,theme:profileInfo.theme,posterQuality:options.posterQuality??profile.rendering.posterQuality,profile};}
 if(options.variant!==undefined&&!['original','configured'].includes(options.variant))throw RangeError('Invalid variant');
 if(options.variant==='configured'){if(typeof input!=='string')throw TypeError('Configured variant requires a registered ID');input=require('./configured.cjs').configuredSpec(input)}
 const entry=normalize(input,options),format=options.format??'html';
 const coverage=profileInfo?assertCapabilities(entry,options.profile):undefined;
 const result=format==='html'&&profileInfo?makeInlinePage([{...portableSVG(entry,{...options,format:'inline-svg'}),title:entry.title}],{theme:options.theme,title:entry.title,profile:runtimeProfile(options.profile,options.theme)}):format==='html'?makeHTML([entry],options):['interactive-svg','static-svg','inline-svg'].includes(format)?portableSVG(entry,{...options,format}):null;
 if(!result)throw RangeError('Unknown format; use html, interactive-svg, static-svg, inline-svg, or renderStatic for PNG');
 const artifact={...result,id:entry.id,title:entry.title,format,...(coverage?{profileCoverage:coverage}:{}),...(entry.spec?.warnings?{geometryWarnings:entry.spec.warnings}:{}),...(profileInfo?{profileHash:profileInfo.profileHash,themeResolution:profileInfo.themeResolution}:{})};
 if(format==='inline-svg')artifact.module=makeInlineModule(artifact);
 return artifact;
}
async function renderStatic(input,{format='svg',theme='light',...options}={}){
 if(!['svg','png'].includes(format)||!['light','dark'].includes(theme))throw RangeError('Static export requires svg/png and light/dark');
 const r=renderDiagram(input,{...options,theme,format:'html'}),os=require('node:os'),{execFile}=require('node:child_process'),{promisify}=require('node:util');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'math-diagram-'));
 try{const source=path.join(dir,'source.html'),out=path.join(dir,'image.'+format);fs.writeFileSync(source,r.html);
  await promisify(execFile)(process.env.PYTHON||'python3',[path.join(__dirname,'export.py'),source,out,theme],{timeout:30000,maxBuffer:1024*1024});
  const bytes=fs.readFileSync(out);return {id:r.id,title:r.title,format,bytes,metrics:{bytes:bytes.length,sha256:hash(bytes)}};
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
}
function renderInlinePage(inputs,options={}){
 const list=Array.isArray(inputs)?inputs:[inputs];if(!list.length||list.length>64)throw RangeError('Expected 1–64 diagrams');
 const results=list.map(input=>renderDiagram(input,{...options,format:'inline-svg'}));
 if(options.profile!==undefined){const p=resolveProfile(options.profile,options.theme!==undefined?{theme:options.theme}:undefined);const theme=resolveTheme(p,options.hostTheme);return makeInlinePage(results,{...options,theme,profile:runtimeProfile(p,theme)})}
 return makeInlinePage(results,options);
}
function renderCollection(inputs,options={}){if(options.profile!==undefined)throw new UnsupportedCapabilityError('Use renderBatch or renderInlinePage for configured collections');if(!Array.isArray(inputs)||!inputs.length||inputs.length>64)throw RangeError('Expected 1–64 diagrams');const entries=inputs.map(x=>normalize(x));if(new Set(entries.map(x=>x.id)).size!==entries.length)throw Error('Duplicate diagram ID');return makeHTML(entries,options);}
// Independent outputs are the default batch contract. The collection is an
// optional test artifact; independent diagrams do not inherit hidden state.
async function renderBatch(inputs,{parallel=false,concurrency=2,...options}={}){
 if(!Array.isArray(inputs)||!inputs.length||inputs.length>64)throw RangeError('Expected 1–64 diagrams');
 if(!parallel)return inputs.map(input=>renderDiagram(input,options));
 const count=Math.max(1,Math.min(4,Math.floor(concurrency)||1,inputs.length)),results=new Array(inputs.length),workers=[];let next=0;
 try{await Promise.all(Array.from({length:count},()=>new Promise((resolve,reject)=>{
  const w=new Worker(__filename,{workerData:{pool:true}});workers.push(w);
  function dispatch(){if(next===inputs.length){resolve();return}const index=next++;w.postMessage({index,input:inputs[index],options})}
  w.on('message',m=>{if(m.error){reject(Error(m.error));return}results[m.index]=m.result;dispatch()});w.on('error',reject);w.on('exit',c=>{if(c)reject(Error('Compiler worker '+c))});dispatch();
 })));return results}finally{await Promise.all(workers.map(w=>w.terminate()))}
}

module.exports={captureFrames,listDiagrams,renderDiagram,renderCollection,renderBatch,renderStatic,renderInlinePage,...require('./configured.cjs')};
if(!isMainThread&&workerData?.pool){parentPort.on('message',({index,input,options})=>{try{parentPort.postMessage({index,result:renderDiagram(input,options)})}catch(e){parentPort.postMessage({index,error:e.message})}})}
else if(require.main===module){
 try{
  const args=process.argv.slice(2),staticMode=args[0]==='--static';if(staticMode)args.shift();
  const [arg,out,theme='auto']=args;
  if(arg==='--list')console.log(JSON.stringify(listDiagrams(),null,2));
  else if(!arg||!out){console.error('Usage: node compiler.cjs [--static] <ID|spec.json|--gallery> <output.svg|output.html> [light|dark|auto]');process.exitCode=2}
  else{
   const start=performance.now(),input=arg.endsWith('.json')?JSON.parse(fs.readFileSync(arg,'utf8')):arg;
   const format=out.endsWith('.svg')?(staticMode?'static-svg':'interactive-svg'):out.endsWith('.html')?'html':null;
   if(!format||staticMode&&format!=='static-svg'||arg==='--gallery'&&format!=='html')throw Error('Use .svg or .html; --static requires .svg and --gallery requires .html');
   const r=arg==='--gallery'?renderCollection(listDiagrams().map(x=>x.id),{theme}):renderDiagram(input,{theme,format});fs.writeFileSync(out,r.svg??r.html);console.log(JSON.stringify({...r.metrics,compileMs:performance.now()-start},null,2));
  }
 }catch(e){console.error(e.message||e);process.exitCode=1}
}
