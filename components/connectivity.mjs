// Static scientific composition over the existing DirectedGraph renderer.
// Positions are SVG coordinates in the original 520 x 300 figure frame.
import {DirectedGraph} from './network.mjs';
import {el,path,rect} from '../engine/src/core.js';
const ROLES=['primary','secondary','tertiary','quaternary','warning','ink','muted','grid'];
const idOK=s=>typeof s==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,47}$/.test(s);
const bounded=(x,min,max,name)=>{
  if(!Number.isFinite(x)||x<min||x>max)throw new RangeError(name+' must be in ['+min+', '+max+']');
  return x;
};
const pair=(v,name)=>{
  if(!Array.isArray(v)||v.length!==2||!v.every(Number.isFinite))throw new TypeError(name+' needs two finite coordinates');
  return v;
};
function uniqueIds(items){
  const ids=new Set();
  for(const item of items){
    if(!item||!idOK(item.id)||ids.has(item.id))throw new TypeError('Expected unique graph IDs');
    ids.add(item.id);
  }
  return ids;
}
// Layer order and within-layer order are explicit. No heuristic reordering.
export function layerPositions(layers,{direction='right',box=[72,58,448,242]}={}){
  if(!Array.isArray(layers)||!layers.length||layers.some(l=>!Array.isArray(l)||!l.length))throw new TypeError('Expected nonempty layers');
  if(!['right','up'].includes(direction))throw new RangeError('Direction must be right or up');
  if(!Array.isArray(box)||box.length!==4||!box.every(Number.isFinite)||box[0]<0||box[1]<0||box[2]>520||box[3]>300||box[0]>=box[2]||box[1]>=box[3])throw new RangeError('Invalid layout box');
  const ids=layers.flat(); if(ids.length>64)throw new RangeError('At most 64 nodes');
  uniqueIds(ids.map(id=>({id})));
  const [l,t,r,b]=box;
  const lerp=(a,b,i,n)=>n===1?(a+b)/2:a+(b-a)*i/(n-1);
  return Object.fromEntries(layers.flatMap((layer,i)=>layer.map((id,j)=>[id,direction==='right'
    ?[lerp(l,r,i,layers.length),lerp(t,b,j,layer.length)]
    :[lerp(l,r,j,layer.length),lerp(b,t,i,layers.length)]])));
}
function marker(id,color,profile){
  const {arrowSize,arrowhead}=profile.vectors;
  return el('defs',{},[el('marker',{id,viewBox:'0 0 10 10',refX:9,refY:5,markerWidth:arrowSize,markerHeight:arrowSize,markerUnits:'userSpaceOnUse',orient:'auto'},
    [path(arrowhead==='filled'?'M1 1L9 5L1 9Z':'M1 1L9 5L1 9',{stroke:color,fill:arrowhead==='filled'?color:'none','stroke-width':1.2,'stroke-linecap':'round','stroke-linejoin':'round'})])]);
}
// Trusted authoring API: use a resolved SDK profile; the existing renderer
// supplies MathJax, edge trimming, reciprocal arcs, self-loops and SVG export.
export function GraphFigure({id='graph',title,description='',nodes,edges,notes=[]},{profile,theme}={}){
  if(!idOK(id)||! /^[A-Za-z]/.test(id)||typeof title!=='string'||!title.trim())throw new TypeError('A valid figure ID and title are required');
  if(!['light','dark'].includes(theme)||!profile?.palette?.[theme]||!profile.geometry||!profile.typography||!profile.vectors)throw new TypeError('Pass a resolved SDK profile and theme');
  if(!Array.isArray(nodes)||!nodes.length||nodes.length>64||!Array.isArray(edges)||edges.length>256)throw new RangeError('Expected 1–64 nodes and at most 256 edges');
  const ids=uniqueIds(nodes); uniqueIds(edges);
  const c=profile.palette[theme],stroke=profile.geometry.strokeScale,point=profile.geometry.pointScale,font=profile.typography.scale;
  const role=(r,fallback)=>{const k=r??fallback;if(!ROLES.includes(k))throw new RangeError('Unknown semantic role: '+k);return k;};
  const roles=new Set(['ink']);
  for(const n of nodes){
    const at=pair(n.at,'Node '+n.id),radius=bounded(n.r??23,7,48,'Node radius')*point;
    if(at[0]-radius<5||at[0]+radius>515||at[1]-radius<5||at[1]+radius>295)throw new RangeError('Node outside figure: '+n.id);
    role(n.role,'primary'); if(n.label!==undefined&&typeof n.label!=='string')throw new TypeError('Invalid node label');
    if(n.initial!==undefined&&![false,true,'top','bottom','left','right'].includes(n.initial))throw new RangeError('Invalid initial direction');
    if(n.final!==undefined&&typeof n.final!=='boolean')throw new TypeError('Invalid accepting state');
  }
  for(const e of edges){
    if(!ids.has(e.from)||!ids.has(e.to))throw new RangeError('Unknown endpoint on '+e.id);
    roles.add(role(e.role,'muted'));
    if(e.label!==undefined&&typeof e.label!=='string')throw new TypeError('Invalid edge label');
    if(e.directed!==undefined&&typeof e.directed!=='boolean')throw new TypeError('Invalid directed flag');
    if(e.bend!==undefined)bounded(e.bend,-100,100,'Edge bend');
    if(e.loopSize!==undefined)bounded(e.loopSize,20,80,'Loop size');
    if(e.side!==undefined&&!['top','bottom','left','right'].includes(e.side))throw new RangeError('Invalid loop side');
    if(e.offset!==undefined)bounded(e.offset,0,50,'Label offset');
  }
  const markerId=r=>profile.vectors.arrowhead==='none'?null:'graph-'+id+'-'+r;
  const scene=DirectedGraph({id,title,description},({state,edge,note})=>{
    const handles=new Map(nodes.map(n=>{
      const color=c[role(n.role,'primary')];
      return [n.id,state(n.label??'',n.at,{
        id:n.id,r:(n.r??23)*point,fontSize:bounded(n.fontSize??18,8,36,'Font size')*font,
        initial:n.initial,final:n.final,initialMarker:markerId('ink'),
        initialAttrs:{stroke:c.ink,'stroke-width':1.35*stroke},
        attrs:{stroke:color,fill:color,'fill-opacity':bounded(n.fillOpacity??.09,0,1,'Fill opacity'),'stroke-width':1.9*stroke}
      })];
    }));
    for(const e of edges){
      const k=role(e.role,'muted');
      edge(handles.get(e.from),handles.get(e.to),e.label??'',{
        id:e.id,marker:markerId(k),directed:e.directed!==false,
        ...(e.bend===undefined?{}:{bend:e.bend}),...(e.offset===undefined?{}:{offset:e.offset}),
        ...(e.side===undefined?{}:{side:e.side}),...(e.loopSize===undefined?{}:{size:e.loopSize}),
        fontSize:bounded(e.fontSize??16,8,32,'Edge font size')*font,
        attrs:{stroke:c[k],fill:'none','stroke-width':bounded(e.width??1.55,.45,4,'Edge width')*stroke,
          'stroke-opacity':bounded(e.opacity??1,0,1,'Edge opacity'),
          ...(e.dashed?{'stroke-dasharray':[4,3].map(x=>x*profile.geometry.dashScale).join(' ')}:{})}
      });
    }
    for(const n of notes){if(typeof n.label!=='string')throw new TypeError('Invalid note');note(n.label,pair(n.at,'Note'),bounded(n.fontSize??15,8,32,'Note font size')*font);}
  });
  scene.attrs={...scene.attrs,color:c.ink};
  // This route uses the resolved profile, not the legacy static theme override.
  scene.children.unshift(rect(0,0,520,300,{fill:c.paper,stroke:'none'}),
    ...[...roles].filter(r=>markerId(r)).map(r=>marker(markerId(r),c[r],profile)));
  return scene;
}
