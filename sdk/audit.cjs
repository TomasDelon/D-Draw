// Optional browser acceptance test for reviewed code. No browser is started
// by the ordinary direct validator. Do not execute arbitrary untrusted SVG.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
const {spawnSync}=require('node:child_process');
const {verifySnapshot}=require('./verification.cjs');
const {validateDirectSVG}=require('./generation.cjs');
const digest=s=>crypto.createHash('sha256').update(s).digest('hex');
function auditSVG(svg,{reviewed=false,checks,gestures=[],presets=[],browser='chromium',timeoutMs=30000}={}){
 if(reviewed!==true)throw Error('Browser audit requires explicit review of the authored script; structural validation does not establish trust');
 if(!['chromium','firefox','webkit'].includes(browser))throw RangeError('Unsupported browser');
 if(!Array.isArray(checks)||!checks.length||checks.length>32)throw TypeError('Supply 1–32 mathematical invariants');
 if(!Array.isArray(gestures)||gestures.length>8||!Array.isArray(presets)||presets.length>24||presets.some(p=>typeof p!=='string'||p.length>60))throw TypeError('Invalid audit actions');
 if(!Number.isInteger(timeoutMs)||timeoutMs<3000||timeoutMs>120000)throw RangeError('Invalid timeout');
 for(const g of gestures){if(!g||Object.getPrototypeOf(g)!==Object.prototype||Object.keys(g).some(k=>!['selector','dx','dy','steps'].includes(k))||typeof g.selector!=='string'||!g.selector.trim()||g.selector.length>140||![g.dx,g.dy].every(v=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=300)||!Number.isInteger(g.steps??12)||(g.steps??12)<2||(g.steps??12)>60)throw TypeError('Invalid pointer gesture')}
 // This validates structure and script syntax. The audit never claims that
 // passing finite tests proves program safety or all mathematical states.
 const structural=validateDirectSVG(svg,{format:'interactive-svg'});
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'math-diagrams-audit-'));
 try{
  const file=path.join(dir,'fixture.json'),out=path.join(dir,'result.json');fs.writeFileSync(file,JSON.stringify({svg,gestures,presets,browser}));
  const r=spawnSync(process.env.PYTHON||'python3',[path.join(__dirname,'audit-browser.py'),file,out],{encoding:'utf8',timeout:timeoutMs,maxBuffer:2*1024*1024});
  if(r.error)throw Error('Browser audit unavailable: '+r.error.message);if(!fs.existsSync(out))throw Error('Browser audit failed: '+r.stderr.slice(0,800));
  const evidence=JSON.parse(fs.readFileSync(out,'utf8'));if(r.status!==0||evidence.error)throw Error('Browser audit failed: '+(evidence.error??r.stderr));
  const assertions=evidence.samples.map(sample=>({action:sample.action,...verifySnapshot(sample.state,checks)}));
  const passed=assertions.every(a=>a.passed)&&evidence.errors.length===0&&evidence.externalRequests.length===0&&evidence.exportedStatic&&evidence.fallbackVisible&&evidence.gesturesChanged.every(Boolean);
  return {passed,sha256:digest(svg),structural,scope:'Reviewed code only; sampled invariants and host behavior, not a proof of safety or correctness',...evidence,assertions};
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
}
module.exports={auditSVG};
