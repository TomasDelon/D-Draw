const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),zlib=require('node:zlib');
const {renderDiagram,renderBatch,listDiagrams}=require('./compiler.cjs');
const out=path.join(__dirname,'output','portable');fs.mkdirSync(out,{recursive:true});
const cases=[...listDiagrams().map(d=>({input:d.id,id:d.id,presets:d.presets})),...['cubic-tangent','sine-secant'].map(id=>({input:require('./examples/'+id+'.json'),id,presets:[]}))];
const report={diagrams:[],checks:[]};
for(const c of cases){
 const entry={id:c.id,presets:c.presets,files:{}};
 for(const theme of ['light','dark']){
  const opts={format:'interactive-svg',theme,...(c.id==='sphere'?{posterQuality:'preview'}:{})},start=performance.now();
  const a=renderDiagram(c.input,opts),ms=performance.now()-start,b=renderDiagram(c.input,opts);assert.equal(a.svg,b.svg);
  assert(a.svg.startsWith('<svg ')&&a.svg.includes('id="md-poster"')&&a.svg.includes('<script type="application/ecmascript">'));
  assert(!a.svg.includes('<foreignObject')&&!a.svg.includes('<iframe')&&!a.svg.includes('<html'));
  assert(a.metrics.bytes===Buffer.byteLength(a.svg));
  const code=zlib.gunzipSync(Buffer.from(a.svg.match(/atob\('([A-Za-z0-9+/=]+)'\)/)[1],'base64')).toString();
  assert(!code.includes('function mountNative(')&&!code.includes('function go(index)')&&!code.includes('localStorage'));
  for(const other of cases)if(other.id!==c.id)assert(!code.includes("add({id:'"+other.id+"'"));
  const filename=c.id+'-'+theme+'.svg';fs.writeFileSync(path.join(out,filename),a.svg);
  entry.files[theme]={...a.metrics,filename,compileMs:ms,width:a.width,height:a.height};
  const staticResult=renderDiagram(c.input,{...opts,format:'static-svg'});
  assert(!staticResult.svg.includes('<script')&&staticResult.svg.includes('id="md-poster"'));
  assert.equal(staticResult.metrics.posterBytes,a.metrics.posterBytes);fs.writeFileSync(path.join(out,c.id+'-'+theme+'-static.svg'),staticResult.svg);
 }
 report.diagrams.push(entry);
}
report.checks.push('All 30 individual SVGs compile deterministically in both themes with script-free static alternatives and selected dependencies');
const darkPole=renderDiagram('sphere',{format:'interactive-svg',theme:'dark',preset:'Top view',posterQuality:'preview'});fs.writeFileSync(path.join(out,'sphere-pole.svg'),darkPole.svg);
const full=renderDiagram('sphere',{format:'interactive-svg',theme:'light'});assert(full.metrics.posterBytes>report.diagrams.find(d=>d.id==='sphere').files.light.posterBytes);report.sphereFull=full.metrics;
const literal=renderDiagram('turn',{format:'interactive-svg',compress:false});assert(literal.svg.includes('installPortableBridge')&&!literal.svg.includes("atob('"));fs.writeFileSync(path.join(out,'turn-uncompressed.svg'),literal.svg);
const injection=renderDiagram({...cases.at(-2).input,title:'<script>window.injected=true</script>]]>'},{format:'interactive-svg',compress:false});assert(!injection.svg.includes('<title><script>'));fs.writeFileSync(path.join(out,'escape.svg'),injection.svg);
assert.throws(()=>renderDiagram('vector',{format:'interactive-svg',theme:'invalid'}));
assert.throws(()=>renderDiagram('sphere',{format:'interactive-svg',posterQuality:'bad'}));
assert.throws(()=>renderDiagram({...cases.at(-2).input,code:'alert(1)'},{format:'interactive-svg'}));
report.checks.push('Preset, poster quality, uncompressed fallback, XML/script escaping and invalid input handling');
(async()=>{const inputs=['turn',cases.at(-2).input,'vector'];const opts={format:'interactive-svg',theme:'dark'};const a=await renderBatch(inputs,opts),b=await renderBatch(inputs,{...opts,parallel:true,concurrency:2});assert.deepEqual(a.map(x=>x.metrics.sha256),b.map(x=>x.metrics.sha256));report.checks.push('Sequential and bounded parallel portable exports are byte-identical');fs.writeFileSync(path.join(out,'compiler-report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({checks:report.checks,diagrams:report.diagrams.length,min:Math.min(...report.diagrams.map(d=>d.files.light.bytes)),max:Math.max(...report.diagrams.map(d=>d.files.light.bytes)),spherePreview:report.diagrams.find(d=>d.id==='sphere').files.light.bytes,sphereFull:full.metrics.bytes},null,2))})().catch(e=>{console.error(e);process.exitCode=1});
