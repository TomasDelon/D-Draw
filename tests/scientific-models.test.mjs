import test from 'node:test';
import assert from 'node:assert/strict';
import {accepts,neuralNetwork,forward} from '../examples/scientific/connectivity.mjs';
import {
  multiStateAutomaton,binaryTree,dependencyDag,ragPipeline,bipartiteMatching,
  processStates,networkTopology,parallelTransitions,gridGraph,cycleGraph
} from '../examples/scientific/connectivity-showcases.mjs';

const targets=(g,id)=>g.edges.filter(e=>e.from===id).map(e=>e.to).sort();
const sources=(g,id)=>g.edges.filter(e=>e.to===id).map(e=>e.from).sort();
const ids=g=>g.nodes.map(n=>n.id).sort();

test('five-state binary DFA is total, deterministic and recognizes its path language',()=>{
  const g=multiStateAutomaton();
  assert.equal(g.nodes.length,5);
  assert.deepEqual(g.nodes.filter(n=>n.initial).map(n=>n.id),['q0']);
  assert.deepEqual(g.nodes.filter(n=>n.final).map(n=>n.id),['q3']);
  assert.ok(g.edges.every(e=>e.directed!==false));
  for(const id of ids(g)){
    const symbols=g.edges.filter(e=>e.from===id).flatMap(e=>e.label.split(','));
    assert.deepEqual(symbols.sort(),['0','1'],id);
  }
  // Reach q1 by 0*1. Return there via q4, either directly or via q2 and q3.
  // Finally enter q3 via q2 and stay there on any trailing ones.
  const language=/^0*1(?:1[01]|0[01]1*0[01])*0[01]1*$/;
  for(let i=1;i<2048;i++){
    const word=i.toString(2).slice(1);
    assert.equal(accepts(g,word),language.test(word),word);
  }
});

test('weights on the drawn edges reproduce the numerical network',()=>{
  const g=neuralNetwork();
  for(const e of g.edges)assert.equal(e.dashed,e.weight<0);
  for(const input of [[1,0,0],[0,1,0],[0,0,1],[-1,-2,1]]){
    const values={x1:input[0],x2:input[1],x3:input[2]};
    for(const id of ['h1','h2','h3','h4','y1','y2']){
      const sum=g.edges.filter(e=>e.to===id).reduce((s,e)=>s+e.weight*values[e.from],0);
      values[id]=id.startsWith('h')?Math.max(sum,0):sum;
    }
    assert.deepEqual([values.y1,values.y2],forward(input).output);
  }
});

test('the tree has one root, two children per internal node and four leaves',()=>{
  const g=binaryTree();
  assert.equal(g.nodes.length,7);
  assert.ok(g.edges.every(e=>e.directed===false));
  for(const id of ids(g)){
    assert.equal(sources(g,id).length,id==='root'?0:1);
    assert.equal(targets(g,id).length,['root','left','right'].includes(id)?2:0);
  }
  for(const e of g.edges){
    const y=id=>g.nodes.find(n=>n.id===id).at[1];
    assert.ok(y(e.from)<y(e.to));
  }
});

test('dependency branches form a DAG, and RAG uses the question and context',()=>{
  for(const g of [dependencyDag(),ragPipeline()]){
    const ordered=[];
    while(ordered.length<g.nodes.length){
      const id=ids(g).find(k=>!ordered.includes(k)&&sources(g,k).every(p=>ordered.includes(p)));
      assert.ok(id,'cycle in '+g.id);
      ordered.push(id);
    }
    assert.ok(g.edges.every(e=>e.directed!==false));
    assert.deepEqual(ids(g).filter(id=>!targets(g,id).length),['answer']);
  }
  assert.deepEqual(sources(dependencyDag(),'retrieve'),['embed','filter']);
  const rag=ragPipeline();
  assert.deepEqual(sources(rag,'retrieve'),['index','query-encoder']);
  assert.deepEqual(sources(rag,'prompt'),['question','retrieve']);
  assert.deepEqual(sources(rag,'llm'),['prompt']);
  assert.deepEqual(sources(rag,'answer'),['llm']);
});

test('the highlighted bipartite matching covers each vertex exactly once',()=>{
  const g=bipartiteMatching();
  assert.ok(g.edges.every(e=>e.from.startsWith('u')&&e.to.startsWith('v')&&e.directed===false));
  const matched=g.edges.filter(e=>e.role==='tertiary').flatMap(e=>[e.from,e.to]);
  assert.deepEqual(matched.sort(),ids(g));
});

test('non-preemptive process model has a terminal state and a wake-up path',()=>{
  const g=processStates();
  assert.ok(g.edges.every(e=>e.directed!==false));
  assert.deepEqual(targets(g,'new'),['ready']);
  assert.deepEqual(targets(g,'ready'),['running']);
  assert.deepEqual(targets(g,'running'),['blocked','terminated']);
  assert.deepEqual(targets(g,'blocked'),['ready']);
  assert.deepEqual(targets(g,'terminated'),[]);
});

test('the router is the unique hub of the star',()=>{
  const g=networkTopology();
  assert.ok(g.edges.every(e=>e.directed===false&&e.from==='router'));
  assert.deepEqual(targets(g,'router'),ids(g).filter(id=>id!=='router'));
});

test('the parallel transitions are distinct and accept either single letter',()=>{
  const g=parallelTransitions();
  assert.deepEqual(targets(g,'q0'),['q1','q1']);
  assert.equal(accepts(g,'a'),true);
  assert.equal(accepts(g,'b'),true);
  assert.equal(accepts(g,''),false);
  assert.ok(g.edges[0].bend*g.edges[1].bend<0);
});

test('grid adjacency is exactly Manhattan distance one',()=>{
  const g=gridGraph();
  assert.equal(g.nodes.length,9);
  assert.ok(g.edges.every(e=>e.directed===false));
  for(const id of ids(g)){
    const expected=ids(g).filter(k=>Math.abs(id[1]-k[1])+Math.abs(id[2]-k[2])===1);
    assert.deepEqual([...sources(g,id),...targets(g,id)].sort(),expected);
  }
});

test('the directed cycle visits all six vertices and its chord joins opposite points',()=>{
  const g=cycleGraph();
  const [chord,...more]=g.edges.filter(e=>e.directed===false);
  assert.deepEqual(more,[]);
  const cycle={edges:g.edges.filter(e=>e!==chord)},visited=[];
  let id=chord.from;
  for(let i=0;i<6;i++){
    visited.push(id);
    const next=targets(cycle,id);
    assert.equal(next.length,1);
    id=next[0];
  }
  assert.equal(id,chord.from);
  assert.equal(visited[3],chord.to);
  assert.deepEqual(visited.sort(),ids(g));
});
