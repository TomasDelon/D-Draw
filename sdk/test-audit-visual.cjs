// Reviewed synthetic scripts only. Run: PYTHON=/path/to/python node test-audit-visual.cjs
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const {auditSVG}=require('./audit.cjs');
const base={reviewed:true,checks:[{name:'constant state',left:{path:['value']},right:1}],browser:process.env.MD_BROWSER||'chromium'};
assert(['chromium','firefox','webkit'].includes(base.browser),'Unsupported MD_BROWSER');
const label=(id,x,y,extra='')=>`<text data-label-id="${id}" x="${x}" y="${y}" font-size="20" ${extra}>LABEL</text>`;
function svg(art){return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 660" width="960" height="660"><title>Reviewed visual fixture</title><rect width="960" height="660" fill="white"/>${art}<script><![CDATA[
const root=document.documentElement;
root.mathDiagram={snapshot:()=>({value:1}),applyPreset:()=>{},reset:()=>{},
 exportSVG:()=>{const copy=root.cloneNode(true);copy.querySelector('script').remove();return new XMLSerializer().serializeToString(copy)}};
]]></script></svg>`}
const clean=svg(label('a',100,100)+label('b',400,100));
assert.throws(()=>auditSVG(clean,{...base,reviewed:false,visual:{}}),/explicit review/);
for(const visual of [null,[],{unknown:1},{selectors:[]},{selectors:null},{selectors:['text:has(*)']},{selectors:['text,script']},{selectors:['#a;alert(1)']},{selectors:['a'.repeat(139)+'!']},{excludeSelectors:['[']},{allowOverlaps:[['#a']]},{maxElements:0},{maxStates:129},{minOverlapRatio:NaN},{viewportTolerance:-1}])
 assert.throws(()=>auditSVG(clean,{...base,visual}),/Invalid visual/);
assert.throws(()=>auditSVG(clean,{...base,failOnVisualWarnings:1}),/Invalid failOn/);
console.log('PASS option validation and reviewed gate');
// Probe just the engine. A missing dependency/executable is a skip; audit
// failures after a successful probe are real test failures, never skips.
const probe=spawnSync(process.env.PYTHON||'python3',['-c',`import os, shutil
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 name='${base.browser}'
 opts={'headless':True}
 if name=='chromium':
  opts['args']=['--no-sandbox']
  exe=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium')
  if exe: opts['executable_path']=exe
 b=getattr(p,name).launch(**opts)
 print(b.version)
 b.close()`],{encoding:'utf8',timeout:20000});
if(probe.error||probe.status!==0){
 console.log(`SKIP ${base.browser}: ${(probe.error?.message||probe.stderr).slice(-1800)}`);
 process.exit(0);
}
const run=(art,visual={},extra={})=>auditSVG(svg(art),{...base,visual,...extra});
const a=label('a',100,100),b=label('b',105,100);
const c=auditSVG(clean,{...base,visual:{}});
assert.equal(c.passed,true);assert.equal(c.visual.status,'passed');assert.equal(c.visual.samples[0].labels.length,2);
assert.deepEqual(c.visual.samples[0].state,{value:1});assert.equal(c.visual.samples[0].action,'initial');
const collision=run(a+b);
assert.equal(collision.passed,true);assert.equal(collision.visual.status,'warnings');
assert.equal(collision.visual.warnings[0].kind,'likely-label-overlap');
assert(collision.visual.samples[0].overlaps[0].ratio>.8);assert(collision.visual.samples[0].overlaps[0].area>4);
assert.equal(run(a+b,{}, {failOnVisualWarnings:true}).passed,false);
assert.equal(run(a+b,{allowOverlaps:[['[data-label-id="b"]','[data-label-id="a"]']]},{failOnVisualWarnings:true}).passed,true);
assert.equal(run(a+b,{excludeSelectors:['[data-label-id="b"]']}).visual.status,'passed');
const outside=run(a+label('outside',970,100));
assert.equal(outside.visual.warnings[0].kind,'off-canvas');assert(outside.visual.samples[0].offCanvas[0].overflow.right>10);
const hidden=run(a+`<g display="none">${b}</g>`+label('opacity',100,100,'opacity="0"')+label('visibility',100,100,'visibility="hidden"')+`<defs>${b.replace('"b"','"defs"')}</defs>`);
assert.equal(hidden.visual.status,'passed');assert.equal(hidden.visual.samples[0].labels.length,1);
const transformed=run(`<g transform="translate(1000 0)">${a}</g>`);
assert.equal(transformed.visual.warnings[0].kind,'off-canvas');
// Glyph bounds begin a fraction left of the text anchor in Firefox.
assert(transformed.visual.samples[0].labels[0].box.x>=1099);
const group=run(`<g data-label-id="group">${a}<path d="M100 100h20v20h-20z"/></g>`);
assert.equal(group.visual.samples[0].overlaps.length,0);
assert.equal(run('<text x="100" y="100">unmarked</text>').visual.status,'not-applicable');
assert.equal(run(label('hidden',100,100,'display="none"')).visual.status,'not-applicable');
assert.equal(run('<text x="100" y="100">explicit</text>',{selectors:['svg > text']}).visual.status,'passed');
assert.equal(run(a+b,{maxElements:1}).visual.status,'not-run');
const limited=run(a,{maxStates:1},{presets:['one']});
assert.equal(limited.visual.status,'not-run');assert.equal(limited.visual.skippedStates,2);
const dense=run(Array.from({length:34},(_,i)=>label('dense-'+i,100,100)).join(''));
assert.equal(dense.visual.status,'not-run');assert.equal(dense.visual.samples[0].reason,'Overlap evidence budget exceeded');
assert.equal(dense.visual.samples[0].overlaps.length,512);
const legacy=auditSVG(clean,base);
assert.equal(legacy.passed,true);assert.equal(Object.hasOwn(legacy,'visual'),false);
assert.deepEqual(legacy.assertions,c.assertions);assert.deepEqual(legacy.samples,c.samples);
assert.equal(collision.assertions.every(a=>a.passed),true);
console.log(`PASS ${base.browser} ${probe.stdout.trim()}: clean, overlap, off-canvas, hidden, allowlist, exclusions, transformed/group geometry, limits, explicit labels, legacy`);
