#!/usr/bin/env node
const assert=require('node:assert/strict');
const Module=require('node:module');

async function main(){
 const load=Module._load;
 const lookupAttempts=[];
 Module._load=function(request,...args){
  if(/(?:^|\/)(?:studies|originals|original-scenes)\.cjs$/.test(request)){
   lookupAttempts.push(request);
   throw Error('Example lookup disabled: '+request);
  }
  return load.call(this,request,...args);
 };
 try {
  await require('../sdk/test-spatial-parity.cjs')();
  assert.deepEqual(lookupAttempts,[]);
  const sdk=require('../sdk');
  // Captured from the public revision API before equation tube support.
  const checks=[
   ['curve3(cos(t),sin(t),t/5,0,6*pi)',[
    '10e06f37d40c334586d52650740effea835f4c31467db9cbb01bd4ac52283b95',
    'bca310fbcd398856200602ebd523a2fbe9a8256084c823228fb9c13ed9691a6b',
    'd2c094c2adf78c7d25b9144daeadb0058c6ecca3e172c8e50e6d4c17ddf31d80'
   ]],
   ['R=2; S=torus(R,.7); P=point(S,0,0); show(S,P)',[
    '90399bb1301eb6691168df249b7b5e966f87ef5559c6c94d1a9d6ae7d0062dbd',
    'bbf72f5af0db31f4d383d716009ba7673e738d988c67b8017ab88de41d970ec3',
    '4d7e0ec86fdb5a504812803807ca24d5828d355a690e2e50593606daea289f03'
   ]],
   ['N=6; V=repeat(N,point(1,0),2*pi/N); show(polygon(V))',[
    '57fda57780b6ea22792e1a7bc289bc0f6abbffdf13620724e46d984d0d8a790e',
    '72b51abdbdad21e95f1ce8a93ca3ee0294a68088cfcec7061c9e002d96b392e5',
    '2dd5c2202b523fcbb022d54c8f0b0ce0c48b0171e483953b85092a0ff85502e2'
   ]]
  ];
  for(const [input,hashes] of checks){
   for(const [i,format] of ['static-svg','animated-svg','interactive-svg'].entries()){
    // Reproduce signed pre-gesture artifacts through the public recovery path.
    const session=format==='interactive-svg'?{generateDiagram:require('../sdk/generation.cjs').previousGestures}:undefined;
    const {manifest,artifact}=sdk.createRevision(input,{format},session);
    assert.equal(manifest.artifact.sha256,hashes[i],format+' '+input);
    assert.equal(sdk.rebuildRevision(manifest).artifact,artifact);
   }
  }
  console.log('Spatial recovery passed for four direct families and nine historical SVG artifacts');
 } finally {
  Module._load=load;
 }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
