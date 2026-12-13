// Three independent scientific briefs, one graph composition API.
import {GraphFigure,layerPositions} from '../../components/connectivity.mjs';
import {svg} from '../../render.mjs';
import {prepareDirect,acceptDirect} from '../../sdk/generation.cjs';

export function automaton(active='q0'){
  const nodes=[{id:'q0',at:[140,150],label:'q_0',r:27,initial:true,final:true},{id:'q1',at:[380,150],label:'q_1',r:27}].map(n=>({...n,role:n.id===active?'tertiary':'primary'}));
  const edges=[
    {id:'zero0',from:'q0',to:'q0',label:'0',side:'top',loopSize:48},
    {id:'zero1',from:'q1',to:'q1',label:'0',side:'top',loopSize:48},
    {id:'one01',from:'q0',to:'q1',label:'1',bend:32,offset:12},
    {id:'one10',from:'q1',to:'q0',label:'1',bend:32,offset:12}
  ].map(e=>({...e,role:'muted'}));
  return {id:'parity-dfa',title:'Even parity automaton',description:'Accepts binary words with an even number of ones. Double circle denotes the accepting initial state. Zero leaves parity unchanged and one toggles it.',nodes,edges};
}
export function accepts(graph,word){
  let state=graph.nodes.find(n=>n.initial)?.id;
  for(const letter of word){
    const transitions=graph.edges.filter(e=>e.from===state&&e.label.split(',').includes(letter));
    if(transitions.length!==1)throw new RangeError('Expected exactly one transition for '+letter);
    state=transitions[0].to;
  }
  return graph.nodes.some(n=>n.id===state&&n.final);
}

export const weights1=[[.5,-.5,.5],[1,.5,-.5],[-.5,1,.5],[.25,.25,-.5]];
export const weights2=[[1,-.5,.25,.5],[-.5,.5,1,-1]];
function validateWeights(w1,w2){
  if(w1.length!==4||w1.some(row=>row.length!==3||!row.every(Number.isFinite))||w2.length!==2||w2.some(row=>row.length!==4||!row.every(Number.isFinite)))throw new RangeError('Expected 4x3 and 2x4 weight matrices');
}
export function neuralNetwork(w1=weights1,w2=weights2){
  validateWeights(w1,w2);
  const layers=[['x1','x2','x3'],['h1','h2','h3','h4'],['y1','y2']];
  const positions=layerPositions(layers,{box:[65,65,455,235]});
  const nodes=layers.flatMap((layer,i)=>layer.map(id=>({id,at:positions[id],label:id[0]+'_'+id.slice(1),r:17,fontSize:15,role:['primary','secondary','tertiary'][i]})));
  const edges=[w1,w2].flatMap((matrix,i)=>matrix.flatMap((row,j)=>row.map((w,k)=>({
    id:layers[i][k]+'-'+layers[i+1][j],from:layers[i][k],to:layers[i+1][j],
    weight:w,width:.7+1.4*Math.min(1,Math.abs(w)),dashed:w<0,
    opacity:.8,role:w<0?'tertiary':'primary',directed:false
  }))));
  return {id:'weighted-network',title:'Weighted feedforward network',description:'Three inputs feed four ReLU units and two linear outputs, with no biases. Stroke width encodes absolute weight up to one.',nodes,edges,notes:[
    {label:'\\text{Input}',at:[65,22],fontSize:15},{label:'\\text{Hidden (ReLU)}',at:[260,22],fontSize:15},{label:'\\text{Output}',at:[455,22],fontSize:15},
    {label:'\\text{Solid for nonnegative weights, dashed for negative weights}',at:[260,281],fontSize:13}
  ]};
}
export function forward(input,w1=weights1,w2=weights2){
  validateWeights(w1,w2);
  if(input.length!==3||!input.every(Number.isFinite))throw new RangeError('Expected three input values');
  const mul=(matrix,v)=>matrix.map(row=>row.reduce((sum,w,k)=>sum+w*v[k],0));
  const hidden=mul(w1,input).map(x=>Math.max(0,x));
  return {hidden,output:mul(w2,hidden)};
}

export function divisorHasse(){
  const divisors=Array.from({length:12},(_,i)=>i+1).filter(n=>12%n===0);
  const levels=[['1'],['2','3'],['4','6'],['12']];
  const at=layerPositions(levels,{direction:'up',box:[150,36,370,264]});
  const nodes=divisors.map(n=>({id:String(n),at:at[n],label:String(n),r:19,role:'primary'}));
  const edges=divisors.flatMap(a=>divisors.filter(b=>a<b&&b%a===0&&!divisors.some(c=>a<c&&c<b&&c%a===0&&b%c===0)).map(b=>({id:a+'-'+b,from:String(a),to:String(b),directed:false,role:'muted'})));
  return {id:'divisor-hasse',title:'Divisors of 12 under divisibility',description:'Only covering relations are drawn. A vertex divides another exactly when an upward path connects them, including the trivial path.',nodes,edges};
}
export const pilots=[automaton,neuralNetwork,divisorHasse];
export function renderGraph(graph,theme='light',profile){
  const ctx=prepareDirect({theme,format:'static-svg',...(profile?{profile}:{})});
  const scene=GraphFigure(graph,ctx);
  const artifact=svg(scene,{theme:'inherit'});
  return {scene,artifact:acceptDirect({id:graph.id,kind:'direct-svg',svg:artifact,profileHash:ctx.profileHash,theme:ctx.theme,format:ctx.format},{theme,format:'static-svg',...(profile?{profile}:{})})};
}
