const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {generateDiagram:generate, prepareDirect, acceptDirect} = require('./generation.cjs');
const {composeHybrid} = require('./hybrid.cjs');
const sha = text => createHash('sha256').update(text).digest('hex');
const live = generate('vector');
const still = generate('vector',{format:'static-svg'});
const settings = {format:'static-svg'};
const {profileHash,theme} = prepareDirect(settings);
const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><title>P &amp; &lt;Q&gt;</title><circle id="md-poster" cx="5" cy="5" r="5" fill="red"/></svg>';
const direct = acceptDirect({kind:'direct-svg',id:'badge',svg,theme,profileHash,...settings},settings);
const layers = [
  {artifact:direct,x:6,y:6,width:21,height:21,opacity:0.7},
  {artifact:generate('triangle',settings),x:400,y:20,width:106,height:65},
  {artifact:direct,x:33,y:6,width:21,height:21}
];
const snapshot = structuredClone({live,layers});
const result = composeHybrid(live,layers);
const poster = composeHybrid(still,layers);
assert.deepEqual({live,layers},snapshot);
assert.deepEqual(result,composeHybrid(live,layers));
assert.equal(result.mode,'hybrid');
assert.equal(result.format,'interactive-svg');
assert.equal(result.metrics.layers,3);
assert.equal(result.metrics.bytes,Buffer.byteLength(result.svg));
assert.equal(result.metrics.sha256,sha(result.svg));
assert.equal(result.metrics.baseSha256,live.metrics.sha256);
assert.equal(result.svg.slice(result.svg.indexOf('<style>')),live.svg.slice(live.svg.indexOf('<style>')));
assert.equal(poster.format,'static-svg');
assert.doesNotMatch(poster.svg,/<script/);
assert(result.svg.startsWith(poster.svg.slice(0,-6)));
assert.equal(poster.svg.match(/id="md-poster"/g).length,1);
assert.match(poster.svg,/<title>P &amp; &lt;Q&gt;<\/title>/);
const embedded = [...poster.svg.matchAll(/href="data:image\/svg\+xml;base64,([^"]+)"/g)];
assert.deepEqual(embedded.map(m=>Buffer.from(m[1],'base64').toString()),layers.map(l=>l.artifact.svg));
const painted = composeHybrid(generate('turn',{compress:false}),layers);
assert.match(painted.svg,/data-md-hybrid="" pointer-events="none"/);
assert.throws(()=>composeHybrid(direct,layers),/compiled/);
assert.throws(()=>composeHybrid(result,layers),/compiled/);
assert.throws(()=>composeHybrid(live,[]),/1 to 64/);
assert.throws(()=>composeHybrid(live,Array(65)),/1 to 64/);
assert.throws(()=>composeHybrid(live,Array(1)),/plain/);
assert.throws(()=>composeHybrid({...live,svg:live.svg+' '},layers),/integrity/);
assert.throws(()=>composeHybrid({...live,width:600},layers),/dimensions/);
const bad = patch=>composeHybrid(live,[{...layers[0],...patch}]);
assert.throws(()=>bad({artifact:live}),/static SVG/);
assert.throws(()=>bad({artifact:{...direct,svg:svg+' '}}),/integrity/);
assert.throws(()=>bad({artifact:generate('turn',{...settings,theme:'dark'})}),/theme/);
assert.throws(()=>bad({artifact:generate('turn',{...settings,profile:{typography:{scale:0.9}}})}),/profile/);
for (const patch of [{x:-1},{x:510},{y:Infinity},{height:0},{width:'10'},{opacity:0},{opacity:1.1},{opacity:NaN},{style:'display:none'}])
  assert.throws(()=>bad(patch));
for (const payload of [
  '<script>throw Error("layer code")</script>',
  '<image href="https://example.invalid/test.png"/>',
  '<use href="#dangling"/>',
  '<rect onload="throw Error()" width="4" height="4"/>',
  '<style>rect{fill:red}</style>',
  '<foreignObject width="5" height="5"/>'
]) {
  const altered = svg.replace('</svg>',payload+'</svg>');
  // Even an updated digest must not let a layer bypass XML validation.
  assert.throws(()=>bad({artifact:{...direct,svg:altered,metrics:{
    bytes:Buffer.byteLength(altered),sha256:sha(altered)}}}), /validation failed/);
}
console.log('PASS hybrid composition, profile matching, static fallback, exact embedded SVGs, invalid placements and active layer rejection');
