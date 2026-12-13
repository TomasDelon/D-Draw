import test from 'node:test';
import assert from 'node:assert/strict';
import {GraphFigure,layerPositions} from '../components/connectivity.mjs';
import {checkLabels} from '../components/placement.mjs';
import {prepareDirect} from '../sdk/generation.cjs';
import {automaton,accepts,neuralNetwork,forward,divisorHasse,pilots,renderGraph} from '../examples/scientific/connectivity.mjs';

test('DFA has complete deterministic transitions and recognizes parity exhaustively',()=>{
 const g=automaton();
 assert.equal(g.nodes.length,2);assert.equal(g.edges.length,4);
 for(const n of g.nodes)for(const symbol of ['0','1'])assert.equal(g.edges.filter(e=>e.from===n.id&&e.label===symbol).length,1);
 for(let len=0;len<=8;len++)for(let n=0;n<2**len;n++){
   const word=len?n.toString(2).padStart(len,'0'):'';
   assert.equal(accepts(g,word),[...word].filter(c=>c==='1').length%2===0,word);
 }
 assert.throws(()=>accepts(g,'a'));
});
test('network dimensions, edge identities and numerical forward pass',()=>{
 const g=neuralNetwork();
 assert.equal(g.nodes.length,9);assert.equal(g.edges.length,20);
 for(const prefix of ['x','h','y'])assert.equal(g.nodes.filter(n=>n.id.startsWith(prefix)).length,{x:3,h:4,y:2}[prefix]);
 assert.deepEqual(forward([1,2,-1]),{hidden:[0,2.5,1,1.25],output:[-.375,1]});
 assert.throws(()=>neuralNetwork([[1]],[[2]]));
 assert.throws(()=>forward([1,2]));
});
test('Hasse diagram includes exactly the seven cover edges and reconstructs divisibility',()=>{
 const g=divisorHasse(),expected=['1-2','1-3','2-4','2-6','3-6','4-12','6-12'];
 assert.deepEqual(g.edges.map(e=>e.id).sort(),expected.sort());
 assert.equal(g.nodes.length,6);
 const seen=(a,b)=>a===b||g.edges.filter(e=>e.from===a).some(e=>seen(e.to,b));
 for(const a of g.nodes)for(const b of g.nodes)assert.equal(seen(a.id,b.id),Number(b.id)%Number(a.id)===0);
 for(const e of g.edges)assert.ok(g.nodes.find(n=>n.id===e.from).at[1]>g.nodes.find(n=>n.id===e.to).at[1]);
});
test('both themes yield deterministic validated static SVGs and collision-free math label boxes',()=>{
 for(const create of pilots)for(const theme of ['light','dark']){
   const graph=create(),{scene,artifact}=renderGraph(graph,theme);
   assert.equal(artifact.status,'ready');
   assert.equal(artifact.validation.structuralValidation,'passed');
   assert.equal(artifact.validation.scriptCount,0);
   assert.equal((artifact.svg.match(/data-node-id=/g)||[]).length,graph.nodes.length);
   assert.equal((artifact.svg.match(/data-edge-id=/g)||[]).length,graph.edges.length);
   assert.doesNotMatch(artifact.svg,/\b(?:NaN|Infinity)\b/);
   assert.deepEqual(checkLabels(scene).issues,[],graph.id+' '+theme);
   assert.equal(artifact.svg,renderGraph(graph,theme).artifact.svg);
   if(graph.id==='divisor-hasse')assert.doesNotMatch(artifact.svg,/marker-end=/);
 }
});
function routes(scene){
 return Object.fromEntries(scene.children.filter(n=>n.attrs?.['data-edge-id']).map(n=>[n.attrs['data-edge-id'],n.children[0].attrs.d]));
}
test('emphasis and weight edits do not move unrelated geometry',()=>{
 const a=renderGraph(automaton('q0')).scene,b=renderGraph(automaton('q1')).scene;
 assert.deepEqual(routes(a),routes(b));
 assert.notDeepEqual(a,b);
 const w=[[.75,-.5,.5],[1,.5,-.5],[-.5,1,.5],[.25,.25,-.5]];
 assert.deepEqual(routes(renderGraph(neuralNetwork()).scene),routes(renderGraph(neuralNetwork(w)).scene));
});
test('profiles and invalid graph input',()=>{
 const g=automaton(),profile=prepareDirect({format:'static-svg',profile:{palette:{light:{primary:'#123456'}},vectors:{arrowhead:'none'}}});
 const rendered=renderGraph(g,'light',{palette:{light:{primary:'#123456'}},vectors:{arrowhead:'none'}}).artifact.svg;
 assert.match(rendered,/#123456/);assert.doesNotMatch(rendered,/marker-end=/);
 assert.throws(()=>GraphFigure({...g,nodes:[g.nodes[0],g.nodes[0]]},profile));
 assert.throws(()=>GraphFigure({...g,edges:[{...g.edges[0],to:'missing'}]},profile));
 assert.throws(()=>GraphFigure({...g,nodes:[{...g.nodes[0],at:[0,0]},g.nodes[1]]},profile));
 assert.throws(()=>layerPositions([['a'],['a']]));
 assert.throws(()=>layerPositions([['a']],{direction:'invalid'}));
});
