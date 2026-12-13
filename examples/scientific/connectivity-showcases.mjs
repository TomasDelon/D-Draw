import {layerPositions} from '../../components/connectivity.mjs';
import {automaton,neuralNetwork,divisorHasse} from './connectivity.mjs';

// These strings are fixed example captions, not user-supplied TeX.
const text=value=>'\\text{'+value+'}';

export function multiStateAutomaton(){
  const nodes=[
    {id:'q0',at:[78,158],label:'q_0',initial:true,role:'tertiary'},
    {id:'q1',at:[205,65],label:'q_1'},
    {id:'q2',at:[365,65],label:'q_2'},
    {id:'q3',at:[440,180],label:'q_3',final:true},
    {id:'q4',at:[250,242],label:'q_4'}
  ];
  const edges=[
    {id:'q0-loop',from:'q0',to:'q0',label:'0',side:'top',loopSize:34},
    {id:'q0-q1',from:'q0',to:'q1',label:'1'},
    {id:'q1-q2',from:'q1',to:'q2',label:'0'},
    {id:'q2-q3',from:'q2',to:'q3',label:'0,1'},
    {id:'q3-q4',from:'q3',to:'q4',label:'0'},
    {id:'q4-q1',from:'q4',to:'q1',label:'0,1',bend:26},
    {id:'q1-q4',from:'q1',to:'q4',label:'1',bend:26},
    {id:'q3-loop',from:'q3',to:'q3',label:'1',side:'right',loopSize:34}
  ];
  return {id:'five-state-dfa',title:'Five-state deterministic automaton',description:'Start in q₀ and accept in q₃. Each state has exactly one transition per bit. A label of 0,1 allows either bit.',nodes,edges};
}
export function binaryTree(){
  const layers=[['root'],['left','right'],['ll','lr','rl','rr']];
  const at=layerPositions(layers,{direction:'down',box:[65,48,455,258]});
  const nodes=layers.flat().map((id,i)=>({id,at:at[id],label:id==='root'?'r':id==='left'?'L':id==='right'?'R':id.toUpperCase(),r:18,fontSize:15,role:i===0?'tertiary':'primary'}));
  const edges=[['root','left'],['root','right'],['left','ll'],['left','lr'],['right','rl'],['right','rr']]
    .map(([from,to],i)=>({id:'tree-'+i,from,to,directed:false,role:'muted'}));
  return {id:'binary-tree',title:'Binary tree',description:'A seven-node rooted binary tree with undirected parent-child links.',nodes,edges};
}
export function dependencyDag(){
  const layers=[['source'],['parse','cache'],['embed','filter'],['retrieve'],['answer']];
  const at=layerPositions(layers,{direction:'right',box:[55,68,465,232]});
  const nodes=layers.flat().map(id=>({id,at:at[id],label:text(id),shape:'box',width:78,height:36,fontSize:13,role:id==='answer'?'tertiary':'primary'}));
  const pairs=[['source','parse'],['source','cache'],['parse','embed'],['cache','filter'],['embed','retrieve'],['filter','retrieve'],['retrieve','answer']];
  const edges=pairs.map(([from,to],i)=>({id:'dep-'+i,from,to,role:'muted'}));
  return {id:'dependency-dag',title:'Dependency directed acyclic graph',description:'After the source, two branches converge at retrieval. The answer depends on both branches.',nodes,edges};
}
export function ragPipeline(){
  const boxes=[
    ['documents',78,70],['chunks',200,70],['encoder',322,70],['index',444,70],
    ['question',45,220,66],['query-encoder',132,220,70],['retrieve',219,220,64],['prompt',306,220,60],['llm',393,220,46],['answer',475,220,60]
  ];
  const nodes=boxes.map(([id,x,y,width=76])=>({id,at:[x,y],label:text(({'query-encoder':'query enc.',llm:'LLM'})[id]??id),shape:'box',width,height:36,fontSize:13,role:id==='llm'?'tertiary':'primary'}));
  const pairs=[['documents','chunks'],['chunks','encoder'],['encoder','index'],
    ['question','query-encoder'],['query-encoder','retrieve'],['retrieve','prompt'],['prompt','llm'],['llm','answer']];
  const edges=pairs.map(([from,to],i)=>({id:'rag-'+i,from,to,role:'muted'}));
  edges.push({id:'rag-index-retrieval',from:'index',to:'retrieve',role:'secondary',dashed:true,bend:18});
  edges.push({id:'rag-question-prompt',from:'question',to:'prompt',role:'secondary',bend:-56});
  return {id:'rag-pipeline',title:'Retrieval-augmented generation pipeline',description:'Retrieval uses the document index and the encoded question. The prompt includes both the original question and the retrieved context.',nodes,edges};
}
export function bipartiteMatching(){
  const left=['u1','u2','u3','u4'],right=['v1','v2','v3','v4'];
  const nodes=[...left.map((id,i)=>({id,at:[120,60+i*60],label:'u_'+(i+1),r:18,role:'primary'})),
    ...right.map((id,i)=>({id,at:[400,60+i*60],label:'v_'+(i+1),r:18,role:'secondary'}))];
  const pairs=[['u1','v1'],['u1','v2'],['u2','v2'],['u2','v3'],['u3','v3'],['u4','v3'],['u4','v4']];
  const edges=pairs.map(([from,to],i)=>({id:'match-'+i,from,to,directed:false,role:[0,2,4,6].includes(i)?'tertiary':'muted',width:[0,2,4,6].includes(i)?2.1:1.2}));
  return {id:'bipartite-matching',title:'Bipartite graph and matching',description:'The four highlighted edges form a perfect matching. Each vertex belongs to exactly one of them.',nodes,edges};
}
export function processStates(){
  const nodes=[
    {id:'new',at:[65,105],label:'new',shape:'box',width:72,height:38},
    {id:'ready',at:[190,105],label:'ready',shape:'box',width:82,height:38,role:'secondary'},
    {id:'running',at:[325,105],label:'running',shape:'box',width:90,height:38,role:'tertiary'},
    {id:'terminated',at:[460,105],label:'terminated',shape:'box',width:92,height:38},
    {id:'blocked',at:[325,230],label:'blocked',shape:'box',width:88,height:38,role:'warning'}
  ].map(n=>({...n,label:text(n.label),fontSize:16}));
  const edges=[
    {id:'new-ready',from:'new',to:'ready',label:'admission',offset:32},
    {id:'ready-running',from:'ready',to:'running',label:'dispatch',offset:32},
    {id:'running-terminated',from:'running',to:'terminated',label:'exit',offset:32},
    {id:'running-blocked',from:'running',to:'blocked',label:'I/O wait',bend:-24,offset:40},
    {id:'blocked-ready',from:'blocked',to:'ready',label:'I/O complete',bend:28,offset:47}
  ].map(e=>({...e,label:text(e.label),fontSize:14}));
  return {id:'process-states',title:'Operating-system process states',description:'In this non-preemptive model the running process either exits or blocks for I/O. Completing I/O returns it to the ready queue.',nodes,edges};
}
export function networkTopology(){
  const nodes=[
    {id:'router',at:[260,150],label:'RTR',r:25,fontSize:14,role:'tertiary'},
    {id:'pc',at:[85,65],label:'PC',r:22,fontSize:14},
    {id:'laptop',at:[85,235],label:'NB',r:22,fontSize:14},
    {id:'server',at:[435,65],label:'SRV',r:22,fontSize:14},
    {id:'printer',at:[435,235],label:'PRN',r:22,fontSize:14},
    {id:'internet',at:[260,42],label:'WAN',r:22,fontSize:14,role:'secondary'}
  ].map(n=>({...n,label:text(n.label)}));
  const pairs=[['router','pc'],['router','laptop'],['router','server'],['router','printer'],['router','internet']];
  const edges=pairs.map(([from,to],i)=>({id:'topology-'+i,from,to,directed:false,role:'muted'}));
  return {id:'star-topology',title:'Star network topology',description:'A central router connects four local devices and an upstream network.',nodes,edges};
}
export function parallelTransitions(){
  const nodes=[
    {id:'q0',at:[115,150],label:'q_0',r:27,initial:true},
    {id:'q1',at:[405,150],label:'q_1',r:27,final:true,role:'tertiary'}
  ];
  const edges=[
    {id:'parallel-a',from:'q0',to:'q1',label:'a',bend:-20,offset:12,role:'primary'},
    {id:'parallel-b',from:'q0',to:'q1',label:'b',bend:20,offset:12,role:'secondary'}
  ];
  return {id:'parallel-transitions',title:'Parallel directed transitions',description:'Two distinct labeled edges share the same endpoints but use separate curvature and label positions.',nodes,edges};
}
export function gridGraph(){
  const ids=Array.from({length:3},(_,y)=>Array.from({length:3},(_,x)=>'n'+x+y));
  const nodes=ids.flatMap((row,y)=>row.map((id,x)=>({id,at:[130+x*130,65+y*85],label:'',r:13,role:(x===1&&y===1)?'tertiary':'primary'})));
  const edges=[];
  for(let y=0;y<3;y++)for(let x=0;x<3;x++){
    if(x<2)edges.push({id:'h'+x+y,from:ids[y][x],to:ids[y][x+1],directed:false,role:'muted',width:1.1});
    if(y<2)edges.push({id:'v'+x+y,from:ids[y][x],to:ids[y+1][x],directed:false,role:'muted',width:1.1});
  }
  return {id:'grid-graph',title:'Square grid graph',description:'A 3 by 3 lattice graph with horizontal and vertical adjacency.',nodes,edges};
}
export function cycleGraph(){
  const nodes=Array.from({length:6},(_,i)=>{
    const angle=-Math.PI/2+i*Math.PI/3;
    return {id:'v'+i,at:[260+105*Math.cos(angle),150+95*Math.sin(angle)],label:String(i),r:18,role:i===0?'tertiary':'primary'};
  });
  const edges=nodes.map((n,i)=>({id:'cycle-'+i,from:n.id,to:nodes[(i+1)%nodes.length].id,label:String(i+1),role:'muted'}));
  edges.push({id:'cycle-chord',from:'v0',to:'v3',directed:false,role:'secondary'});
  return {id:'cycle-with-chord',title:'Directed cycle with a chord',description:'A six-vertex directed cycle with an additional undirected chord.',nodes,edges};
}
export const expandedShowcases=[multiStateAutomaton,binaryTree,dependencyDag,ragPipeline,bipartiteMatching,processStates,networkTopology,parallelTransitions,gridGraph,cycleGraph];
export const allShowcases=[automaton,neuralNetwork,divisorHasse,...expandedShowcases];
