// Static scientific graph composition over the existing Math Diagrams renderer.
import {DirectedGraph} from './network.mjs';
import {path,rect,el,line} from '../engine/src/core.js';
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
  if(!['right','up','down'].includes(direction))throw new RangeError('Direction must be right, up or down');
  if(!Array.isArray(box)||box.length!==4||!box.every(Number.isFinite)||box[0]<0||box[1]<0||box[2]>520||box[3]>300||box[0]>=box[2]||box[1]>=box[3])throw new RangeError('Invalid layout box');
  const ids=layers.flat(); if(ids.length>64)throw new RangeError('At most 64 nodes');
  uniqueIds(ids.map(id=>({id})));
  const [l,t,r,b]=box;
  const lerp=(a,b,i,n)=>n===1?(a+b)/2:a+(b-a)*i/(n-1);
  return Object.fromEntries(layers.flatMap((layer,i)=>layer.map((id,j)=>[id,direction==='right'
    ?[lerp(l,r,i,layers.length),lerp(t,b,j,layer.length)]
    :direction==='up'?[lerp(l,r,j,layer.length),lerp(b,t,i,layers.length)]
    :[lerp(l,r,j,layer.length),lerp(t,b,i,layers.length)]])));
}
// Distance from an endpoint to the target's core. A circle has a point
// core, a rounded box has a rectangular one. Expanding the core by both
// stroke radii gives the contour for the centre of the round marker join.
function tipPlacement(node,end,control,clearance){
  const box=node.shape==='box',radius=box?node.cornerRadius:node.r;
  const half=box?[node.width/2-radius,node.height/2-radius]:[0,0];
  const offset=end.map((x,i)=>x-node.at[i]);
  const tangent=end.map((x,i)=>x-control[i]),length=Math.hypot(...tangent);
  const [u,v]=tangent.map(x=>x/length);
  const toCore=(x,i)=>Math.max(-half[i],Math.min(half[i],x))-x;
  let shift=0,first;
  // Newton steps along the terminal tangent preserve the route. At a
  // grazing corner the tangent can miss, or an arrow wing would cross the
  // outline. Only then turn the head to face the nearest boundary normal.
  for(let i=0;i<12;i++){
    const x=toCore(offset[0]+shift*u,0),y=toCore(offset[1]+shift*v,1);
    const d=Math.hypot(x,y),residual=d-radius-clearance,cos=(x*u+y*v)/d;
    first??={gap:d-radius,shift:residual,orient:Math.atan2(y,x)*180/Math.PI};
    if(!(cos>3.7/Math.hypot(7.7,3.7)))return first;
    if(Math.abs(residual)<1e-9)return {gap:first.gap,shift,orient:'auto'};
    shift+=residual/cos;
  }
  return first;
}

// A broad round shaft cap can extend farther than the arrowhead. Clip it
// at the painted boundary without shortening the approved loop curve.
function outsideNode(node,margin){
  const [cx,cy]=node.at,box=node.shape==='box';
  const w=(box?node.width/2:node.r)+margin,h=(box?node.height/2:node.r)+margin;
  const r=(box?node.cornerRadius:node.r)+margin;
  const arc='A'+r+' '+r+' 0 0 1 ';
  return 'M0 0H520V300H0Z M'+[cx-w+r,cy-h]+'H'+(cx+w-r)+arc+[cx+w,cy-h+r]+
    'V'+(cy+h-r)+arc+[cx+w-r,cy+h]+'H'+(cx-w+r)+arc+[cx-w,cy+h-r]+
    'V'+(cy-h+r)+arc+[cx-w+r,cy-h]+'Z';
}

function graphMarkers(id,colors,{arrowSize,arrowhead},nodeStroke){
  const defs=[],cache=new Map(),clips=new Map(),roles=new Set();
  const scale=arrowSize*.94/10,headStroke=1.2;
  const marker=role=>arrowhead==='none'?null:(node,end,control,attrs)=>{
    const {shift,orient,gap}=tipPlacement(node,end,control,(nodeStroke+headStroke*scale)/2);
    const refX=+(9-shift/scale).toFixed(9);
    const key=[role,refX,orient].join(':');
    if(!cache.has(key)){
      const name='graph-'+id+'-'+role+(roles.has(role)?'-'+defs.length:'');
      const filled=arrowhead==='filled',color=colors[role];
      const head=path('M1.3 1.3L9 5L1.3 8.7'+(filled?'Z':''),{stroke:color,fill:filled?color:'none',
        'stroke-width':headStroke,'stroke-linecap':'round','stroke-linejoin':'round'});
      // Bridge the old marker allowance, including on open and dashed edges.
      const link=refX<9?[line(refX,5,9,5,{stroke:color,'stroke-width':headStroke,'stroke-linecap':'round'})]:[];
      defs.push(el('marker',{id:name,viewBox:'0 0 10 10',refX,refY:5,markerWidth:10*scale,markerHeight:10*scale,
        markerUnits:'userSpaceOnUse',orient,overflow:'visible'},[head,...link]));
      roles.add(role);
      cache.set(key,name);
    }
    const result={'marker-end':'url(#'+cache.get(key)+')'};
    if((attrs['stroke-width']+nodeStroke)/2>=gap){
      if(!clips.has(node)){
        const name='contact-'+id+'-'+clips.size;
        defs.push(el('clipPath',{id:name},[path(outsideNode(node,nodeStroke/2),{'clip-rule':'evenodd'})]));
        clips.set(node,name);
      }
      result['clip-path']='url(#'+clips.get(node)+')';
    }
    return result;
  };
  return {defs,marker};
}

// Trusted authoring API: uses the resolved SDK profile for colors, strokes,
// arrowheads, typography and theme. The graph renderer owns path geometry.
export function GraphFigure({id='graph',title,description='',nodes,edges,notes=[]},{profile,theme}={}){
  if(!idOK(id)||!/^[A-Za-z]/.test(id)||typeof title!=='string'||!title.trim())throw new TypeError('A valid figure ID and title are required');
  if(!['light','dark'].includes(theme)||!profile?.palette?.[theme]||!profile.geometry||!profile.typography||!profile.vectors)throw new TypeError('Pass a resolved SDK profile and theme');
  if(!Array.isArray(nodes)||!nodes.length||nodes.length>64||!Array.isArray(edges)||edges.length>256||!Array.isArray(notes))throw new RangeError('Expected 1–64 nodes, at most 256 edges and a notes array');
  const ids=uniqueIds(nodes); uniqueIds(edges);
  const fallback=profile.palette[theme];
  const c=Object.fromEntries([...ROLES,'paper'].map(k=>[k,`var(--md-${k},${fallback[k]})`]));
  const stroke=profile.geometry.strokeScale,point=profile.geometry.pointScale,font=profile.typography.scale;
  const role=(r,fallback)=>{const k=r??fallback;if(!ROLES.includes(k))throw new RangeError('Unknown semantic role: '+k);return k;};
  for(const n of nodes){
    const at=pair(n.at,'Node '+n.id),shape=n.shape??'circle';
    if(!['circle','box'].includes(shape))throw new RangeError('Node shape must be circle or box');
    if(shape==='circle'){
      const radius=bounded(n.r??23,7,48,'Node radius')*point;
      if(at[0]-radius<5||at[0]+radius>515||at[1]-radius<5||at[1]+radius>295)throw new RangeError('Node outside figure: '+n.id);
    }else{
      const width=bounded(n.width??88,24,150,'Node width'),height=bounded(n.height??38,20,90,'Node height');
      if(at[0]-width/2<5||at[0]+width/2>515||at[1]-height/2<5||at[1]+height/2>295)throw new RangeError('Node outside figure: '+n.id);
      if(n.cornerRadius!==undefined)bounded(n.cornerRadius,0,Math.min(width,height)/2,'Corner radius');
    }
    role(n.role,'primary'); if(n.label!==undefined&&typeof n.label!=='string')throw new TypeError('Invalid node label');
    if(n.initial!==undefined&&![false,true,'top','bottom','left','right'].includes(n.initial))throw new RangeError('Invalid initial direction');
    if(n.final!==undefined&&typeof n.final!=='boolean')throw new TypeError('Invalid accepting state');
  }
  for(const e of edges){
    if(!ids.has(e.from)||!ids.has(e.to))throw new RangeError('Unknown endpoint on '+e.id);
    role(e.role,'muted');
    if(e.label!==undefined&&typeof e.label!=='string')throw new TypeError('Invalid edge label');
    if(e.directed!==undefined&&typeof e.directed!=='boolean')throw new TypeError('Invalid directed flag');
    if(e.bend!==undefined)bounded(e.bend,-100,100,'Edge bend');
    if(e.loopSize!==undefined)bounded(e.loopSize,20,80,'Loop size');
    if(e.side!==undefined&&!['top','bottom','left','right'].includes(e.side))throw new RangeError('Invalid loop side');
    if(e.offset!==undefined)bounded(e.offset,0,50,'Label offset');
  }
  const nodeStroke=1.9*stroke,{defs,marker}=graphMarkers(id,c,profile.vectors,nodeStroke);
  const scene=DirectedGraph({id,title,description},({state,edge,note})=>{
    const handles=new Map(nodes.map(n=>{
      const color=c[role(n.role,'primary')],shape=n.shape??'circle';
      return [n.id,state(n.label??'',n.at,{
        id:n.id,shape,r:(n.r??23)*point,width:n.width??88,height:n.height??38,cornerRadius:n.cornerRadius??8,
        fontSize:bounded(n.fontSize??18,8,36,'Font size')*font,
        initial:n.initial,final:n.final,initialMarker:marker('ink'),
        initialAttrs:{stroke:c.ink,'stroke-width':1.35*stroke},
        attrs:{stroke:color,fill:color,'fill-opacity':bounded(n.fillOpacity??.09,0,1,'Fill opacity'),'stroke-width':nodeStroke}
      })];
    }));
    for(const e of edges){
      const k=role(e.role,'muted');
      edge(handles.get(e.from),handles.get(e.to),e.label??'',{
        id:e.id,marker:marker(k),directed:e.directed!==false,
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
  scene.children.unshift(rect(0,0,520,300,{fill:c.paper,stroke:'none'}),...(defs.length?[el('defs',{},defs)]:[]));
  return scene;
}
