import test from 'node:test';
import assert from 'node:assert/strict';
import {GraphFigure,layerPositions} from '../components/connectivity.mjs';
import {checkLabels} from '../components/placement.mjs';
import {prepareDirect} from '../sdk/generation.cjs';
import {automaton,accepts,neuralNetwork,forward,divisorHasse,renderGraph} from '../examples/scientific/connectivity.mjs';
import {allShowcases,binaryTree,ragPipeline} from '../examples/scientific/connectivity-showcases.mjs';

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
 for(const create of allShowcases)for(const theme of ['light','dark']){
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

test('compact loop routing follows the circle tangent and reduces loop height',()=>{
 const graph=automaton(),context=prepareDirect({format:'static-svg'});
 const compact=GraphFigure({...graph,routing:'compact'},context);
 const standard=GraphFigure({...graph,routing:'standard'},context);
 const loop=scene=>scene.children.find(n=>n.attrs?.['data-edge-id']==='zero0').children[0].attrs.d;
 const values=d=>d.match(/-?\d+(?:\.\d+)?/g).map(Number);
 const cv=values(loop(compact)),sv=values(loop(standard));
 assert.equal(cv.length,14);
 const apexX=cv[6],apexY=cv[7],c2x=cv[10],c2y=cv[11],endX=cv[12],endY=cv[13];
 const radial=[endX-140,endY-150],tangent=[endX-c2x,endY-c2y];
 assert.ok(Math.abs(radial[0]*tangent[0]+radial[1]*tangent[1])<1e-7);
 const standardApexY=sv[7];
 assert.ok(apexY>standardApexY+10,'compact loop should occupy less vertical space');
 assert.ok(Math.abs(apexX-140)<1e-8,'the loop apex should remain centered');
});
test('box nodes reuse the same graph engine and deterministic top-down layout',()=>{
 const g=ragPipeline(),{scene,artifact}=renderGraph(g,'light');
 const boxes=scene.children.filter(n=>n.attrs?.['data-node-id']&&n.children?.[0]?.tag==='rect');
 assert.equal(boxes.length,10);
 assert.equal(artifact.status,'ready');
 assert.deepEqual(checkLabels(scene).issues,[]);
 const tree=binaryTree(),root=tree.nodes.find(n=>n.id==='root');
 assert.ok(root.at[1]<tree.nodes.find(n=>n.id==='left').at[1]);
 assert.ok(tree.nodes.find(n=>n.id==='left').at[1]<tree.nodes.find(n=>n.id==='ll').at[1]);
});
test('expanded showcase set exercises ten distinct connectivity patterns',()=>{
 assert.equal(allShowcases.length,13);
 const ids=allShowcases.map(create=>create().id);
 assert.equal(new Set(ids).size,ids.length);
 for(const create of allShowcases)for(const theme of ['light','dark']){
   const g=create(),{scene,artifact}=renderGraph(g,theme);
   assert.equal(artifact.status,'ready',g.id+' '+theme);
   assert.deepEqual(checkLabels(scene).issues,[],g.id+' '+theme);
 }
});
