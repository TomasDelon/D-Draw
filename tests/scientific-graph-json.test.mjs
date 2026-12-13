import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {graphFromSpec,renderGraph} from '../graph.mjs';
import {checkLabels} from '../components/placement.mjs';

const file='examples/scientific/mediation.json';
const spec=JSON.parse(readFileSync(file,'utf8'));

test('a layered graph compiles from JSON alone to validated, editable static artwork', t=>{
  const dir=mkdtempSync(join(tmpdir(),'ddraw-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const run=()=>execFileSync(process.execPath,['cli.mjs',file,'--out',dir],{encoding:'utf8'});
  run();
  const svg=readFileSync(join(dir,'mediation.svg'),'utf8');
  assert.match(svg,/Mediación por dos vías paralelas/);
  assert.doesNotMatch(svg,/<script|NaN|Infinity/);
  assert.equal((svg.match(/data-node-id=/g)||[]).length,4);
  assert.equal((svg.match(/marker-end=/g)||[]).length,4);
  const {scene,artifact}=renderGraph(graphFromSpec(spec));
  assert.equal(artifact.validation.structuralValidation,'passed');
  assert.equal(svg,artifact.svg);
  assert.deepEqual(checkLabels(scene),{checked:8,skipped:0,issues:[]});
});

test('adding a direct effect and changing the theme preserves existing paths',()=>{
  const edited={...spec,edges:[...spec.edges,['X','Y','c']]};
  const paths=({scene})=>new Map(scene.children.filter(n=>n.attrs?.['data-edge-id'])
    .map(n=>[n.attrs['data-edge-id'],n.children[0].attrs.d]));
  const before=renderGraph(graphFromSpec(spec));
  const after=renderGraph(graphFromSpec(edited),'dark');
  const old=paths(before), next=paths(after);
  assert.equal(old.size,4);
  assert.equal(next.size,5);
  for(const [id,d] of old) assert.equal(next.get(id),d);
  assert.deepEqual(checkLabels(after.scene).issues,[]);
  assert.notEqual(before.artifact.profileHash,after.artifact.profileHash);
});

test('reject malformed or ambiguous drawings before export',()=>{
  for(const change of [{kind:'unknown'},{layers:[['X','X']]},{edges:[['X','Z']]},
    {edges:[['A','B'],['A','B']]},{edges:[['X','Y',3]]},{edges:['XY']},
    {edges:[['X','Y','a','extra']]},{direction:'diagonal'},{edegs:[]}]){
    assert.throws(()=>graphFromSpec({...spec,...change}),JSON.stringify(change));
  }
});

test('dense topology connects exactly neighboring layers',()=>{
  const input=JSON.parse(readFileSync('examples/scientific/dense.json','utf8'));
  const graph=graphFromSpec(input);
  assert.equal(graph.edges.length,20);
  for(const node of graph.nodes){
    const i=input.layers.findIndex(layer=>layer.includes(node.id));
    assert.deepEqual(graph.edges.filter(e=>e.from===node.id).map(e=>e.to),input.layers[i+1]??[]);
  }
  assert.deepEqual(checkLabels(renderGraph(graph).scene).issues,[]);
});

test('parity machine retains the initial and accepting states and all four transitions',()=>{
  const input=JSON.parse(readFileSync('examples/scientific/parity.json','utf8'));
  const graph=graphFromSpec(input);
  assert.deepEqual(graph.nodes.filter(n=>n.initial).map(n=>n.id),['E']);
  assert.deepEqual(graph.nodes.filter(n=>n.final).map(n=>n.id),['E']);
  const [a,b]=graph.nodes;
  assert.equal(b.at[0]-a.at[0],144);
  for(const loop of graph.edges.filter(e=>e.from===e.to))assert.equal(loop.loopSize,35);
  for(const {from,to,label} of graph.edges)assert.equal(from===to,label==='0');
  assert.equal(graph.edges.length,4);
  assert.deepEqual(checkLabels(renderGraph(graph).scene).issues,[]);
  for(const change of [{initial:'Z'},{final:['O','Z']},{final:'E'},{final:['E','E']}]){
    assert.throws(()=>graphFromSpec({...input,...change}));
  }
});
