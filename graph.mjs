// Root-only adapter. JSON supplies topology, the existing renderer owns the drawing.
import {GraphFigure,layerPositions} from './components/connectivity.mjs';
import {svg} from './render.mjs';
import {prepareDirect,acceptDirect} from './sdk/generation.cjs';

export function graphFromSpec(spec){
  if(spec?.kind!=='graph') throw TypeError('Expected kind "graph"');
  const {id='graph',title,layers,direction,initial,final=[]}=spec;
  const unknown=Object.keys(spec).find(k=>!['kind','id','title','layers','direction','edges','initial','final'].includes(k));
  if(unknown) throw TypeError('Unknown graph field: '+unknown);
  const pair=(initial!==undefined||final?.length)&&Array.isArray(layers)&&layers.length===2&&layers.every(l=>l?.length===1);
  const vertical=direction==='down'||direction==='up';
  const box=pair?(vertical?[72,78,448,222]:[188,58,332,242]):undefined;
  const positions=layerPositions(layers,{direction,box});
  const known=id=>typeof id==='string'&&Object.hasOwn(positions,id);
  if(initial!==undefined&&!known(initial))throw TypeError('Expected an existing initial state');
  if(!Array.isArray(final)||!final.every(known)||new Set(final).size!==final.length)
    throw TypeError('Expected a list of distinct accepting states');
  const nodes=layers.flat().map(id=>{
    if(!/^[A-Za-z0-9]{1,3}$/.test(id)) throw TypeError('Use short alphanumeric node labels (1–3 characters)');
    return {id,label:id,at:positions[id],initial:id===initial,final:final.includes(id)};
  });
  const edges=spec.edges==='dense'
    ?layers.slice(1).flatMap((layer,i)=>layers[i].flatMap(a=>layer.map(b=>[a,b])))
    :spec.edges;
  if(!Array.isArray(edges)||edges.length>256) throw TypeError('Expected up to 256 edges');
  const seen=new Set();
  const links=edges.map((pair,i)=>{
    if(!Array.isArray(pair)||![2,3].includes(pair.length)) throw TypeError('Expected [from,to,label?] at edges['+i+']');
    const [from,to,label='']=pair;
    for(const key of [from,to]){
      if(!known(key)) throw RangeError('Unknown endpoint at edges['+i+']');
    }
    if(typeof label!=='string') throw TypeError('Expected a string label at edges['+i+']');
    const edgeId=from+'-'+to;
    if(seen.has(edgeId)) throw RangeError('Duplicate edge: '+edgeId);
    seen.add(edgeId);
    return {id:edgeId,from,to,label,...(pair&&from===to?{loopSize:35,side:vertical?'right':'top'}:{})};
  });
  return {id,title,nodes,edges:links};
}

export function renderGraph(graph,theme='light',profile){
  const settings={theme,format:'static-svg',profile};
  const ctx=prepareDirect(settings);
  const scene=GraphFigure(graph,ctx);
  const artifact=acceptDirect({id:graph.id,kind:'direct-svg',svg:svg(scene,{theme:'inherit'}),
    profileHash:ctx.profileHash,theme:ctx.theme,format:ctx.format},settings);
  return {scene,artifact};
}
