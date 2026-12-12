const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {generateDiagram,generateBatch,configuredSpec,configuredAlternatives,resolveProfile,validateStaticSubset,validateDirectSVG,verifySnapshot}=require('./index.cjs');
const graphValidator=require('./validate-construction.cjs').validateConstruction,sectionValidator=require('./validate-section.cjs').validateSphereSection;const validateConstruction=({schemaVersion,kind,...s})=>graphValidator(s),validateSphereSection=({schemaVersion,kind,...s})=>sectionValidator(s),M=require('./source/construction-model.js');
const {makeInlinePage}=require('./inline-page.cjs');
const out=path.join(__dirname,'output','alpha17');fs.mkdirSync(out,{recursive:true});
const examples=['construction-inversion','construction-altitudes','construction-affine','sphere-section','secant-configured','projection-configured'];
const technical=require('./examples/profile-technical.json'),mono=require('./examples/profile-monochrome.json');
const fixtures=examples.map(f=>[f,require('./examples/'+f+'.json')]),tests=[],files=[];
const check=(n,fn)=>{fn();tests.push(n)};
const near=(a,b,tol=1e-8)=>assert(Math.abs(a-b)<=tol,`${a} != ${b}`);
const samples=(n,fn)=>Array.from({length:n},(_,i)=>fn(i/(n-1)));
check('Graph mathematics over 400+ states, including inverse-circle and perpendicular projection identities',()=>{
 const s=validateConstruction(fixtures[0][1]),initial=M.initial(s);
 for(const a of samples(37,v=>v*2*Math.PI))for(const r of [1,1.3,2,3.8,4.3]){const p=M.evaluate(s,{...initial,PX:r*Math.cos(a),PY:r*Math.sin(a)});near(M.norm(p.P)*M.norm(p.Q),4);near(M.cross(p.P,p.Q),0);assert(p.P.every(Number.isFinite)&&p.Q.every(Number.isFinite));near(M.quantity(s.readouts[2],p),4)}
 const t=validateConstruction(fixtures[1][1]);for(const x of samples(13,v=>.6+2.8*v))for(const y of samples(17,v=>1.3+2*v)){
  const p=M.evaluate(t,{...M.initial(t),CX:x,CY:y});for(const [v,h,a,b] of [['C','Hc','A','B'],['A','Ha','B','C'],['B','Hb','C','A']])near(M.dot(M.sub(p[v],p[h]),M.sub(p[b],p[a])),0);
  near(M.quantity(t.readouts[3],p),2*y);
 }
 const a=validateConstruction(fixtures[2][1]);for(const x of [-1.6,-.6,0,.7,1.6])for(const y of [-1.6,-.3,0,.9,1.6]){const p=M.evaluate(a,{...M.initial(a),UX:x,UY:y});near(p.V[0],1.2*x+.5*y);near(p.V[1],-.4*x+1.1*y)}
});
check('Invalid singularities, unknown fields, dependencies and data-only settings reject',()=>{
 const s=fixtures[0][1];let b=structuredClone(s);b.points[1].domain.min=0;assert.throws(()=>validateConstruction(b));b=structuredClone(s);b.points[2].center='unknown';assert.throws(()=>validateConstruction(b));b=structuredClone(s);b.points[2].radius=0;assert.throws(()=>validateConstruction(b));b=structuredClone(s);b.points[2].script='evil';assert.throws(()=>validateConstruction(b));
 b=structuredClone(fixtures[1][1]);b.points[3].line=['A','A'];assert.throws(()=>validateConstruction(b),/collapse/);
 b=structuredClone(s);b.readouts[0].link='hidden';assert.throws(()=>validateConstruction(b));
 b=structuredClone(fixtures[3][1]);b.height.range=[-1,2];assert.throws(()=>validateSphereSection(b));
 assert.throws(()=>generateDiagram({...s,id:'invalid',kind:'construction',points:[]},{mode:'auto'}));
});
check('New variants use the profile without changing historical IDs or artwork',()=>{
 assert.equal(configuredAlternatives().length,4);for(const id of ['triangle','vector','secant','sphere']){const a=generateDiagram(id,{variant:'configured',profile:technical,posterQuality:'preview'});assert.equal(a.status,'ready');assert.equal(a.mode,'compiled');assert.equal(a.id,configuredSpec(id).id);assert.deepEqual(a.profileCoverage.unsupported,[]);assert(a.metrics.bytes<65000)}
 const legacy=generateDiagram('vector');assert.equal(legacy.id,'vector');assert.equal(generateDiagram('vector',{profile:technical}).status,'needs-direct-authoring');
 assert.equal(generateDiagram('triangle',{variant:'configured',profile:technical,preset:'Base AB'}).status,'ready');
 assert.throws(()=>generateDiagram('sphere',{variant:'configured',preset:'not a preset'}));
});
const inline=[];
check('Six new specs, three profiles and both themes compile deterministically, with static alternatives',()=>{
 for(const [name,s] of fixtures)for(const [profileName,profile]of [['default',{}],['technical',technical],['mono',mono]])for(const theme of ['light','dark']){
  const opts={profile,theme,mode:'compiled'},a=generateDiagram(s,opts),b=generateDiagram(s,opts);assert.equal(a.svg,b.svg);assert(a.metrics.bytes<65000);const staticSVG=generateDiagram(s,{...opts,format:'static-svg'});assert(!staticSVG.svg.includes('<script'));assert.equal(staticSVG.metrics.posterBytes,a.metrics.posterBytes);validateStaticSubset(staticSVG.svg);
  fs.writeFileSync(path.join(out,`${name}-${profileName}-${theme}.svg`),a.svg);fs.writeFileSync(path.join(out,`${name}-${profileName}-${theme}-static.svg`),staticSVG.svg);
  files.push({name,profile:profileName,theme,bytes:a.metrics.bytes,sha256:a.metrics.sha256,warnings:a.geometryWarnings??[]});
  if(profileName==='technical'&&theme==='light')inline.push(generateDiagram(s,{...opts,format:'inline-svg'}));
 }
});
check('Data-only invariant checks detect incorrect values and reject arbitrary paths/code',()=>{
 const s={p:[3,4],q:[0,0],value:25};const op=(op,...args)=>({op,args}),p=k=>({path:[k]});const a=[{name:'Norm',left:op('norm',p('p')),right:5},{name:'Square',left:op('dot',p('p'),p('p')),right:p('value')}];assert(verifySnapshot(s,a).passed);assert(!verifySnapshot({...s,value:24},a).passed);
 assert.throws(()=>verifySnapshot(s,[{name:'Bad',left:{op:'eval',args:[1]},right:1}]));assert.throws(()=>verifySnapshot(s,[{name:'Bad',left:{path:['constructor']},right:0}]));assert.throws(()=>verifySnapshot(s,[{name:'Bad',left:op('div',1,0),right:0}]));
});
check('Strict static subset blocks script, animation, external links and style escapes',()=>{
 const head='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><title>Test</title><circle cx="50" cy="50" r="10"/>';
 assert.equal(validateStaticSubset(head+'</svg>').scriptCount,0);for(const body of ['<script>1</script>','<animate attributeName="href" to="https://example.com"/>','<set attributeName="href" to="https://example.com"/>','<image href="https://example.com/a.png"/>','<style>@import "https://example.com"</style>','<circle style="fill:u\\72 l(https://example.com)"/>','<foreignObject/>'])assert.throws(()=>validateStaticSubset(head+body+'</svg>'));
 assert.throws(()=>validateDirectSVG(head+'<style>@font-face{src:url(https://example.com/font)}</style><script>1</script></svg>'));
 const r=validateDirectSVG(head+'<script>fetch("https://example.com")</script></svg>');assert(r.reviewWarnings.includes('network APIs'));
});
const fixture=generateDiagram(fixtures[0][1],{format:'inline-svg'});fs.writeFileSync(path.join(out,'compatible-inline-fixture.js'),'const fixture={svg:'+JSON.stringify(fixture.svg)+',css:'+JSON.stringify(fixture.css)+',initialize:'+fixture.initializer+'};');
fs.writeFileSync(path.join(out,'comparison.html'),makeInlinePage(inline,{title:'Math Diagrams | Configurable constructions'}).html);
(async()=>{const a=await generateBatch(fixtures.map(x=>x[1]),{profile:technical}),b=await generateBatch(fixtures.map(x=>x[1]),{profile:technical,parallel:true,concurrency:2});assert.deepEqual(a.map(r=>r.metrics.sha256),b.map(r=>r.metrics.sha256));tests.push('Sequential and bounded parallel compilation produce identical bytes');fs.writeFileSync(path.join(out,'compiler-report.json'),JSON.stringify({tests,files},null,2)+'\n');console.log(JSON.stringify({tests,files:files.length,max:Math.max(...files.map(x=>x.bytes))},null,2))})().catch(e=>{console.error(e);process.exitCode=1});
