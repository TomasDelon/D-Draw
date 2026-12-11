import {Surface, SpatialFigure} from './spatial.mjs';
import {arrow,arrowMarker} from '../engine/src/geometry.js';
import {centered} from './placement.mjs';
import {palette2D} from './planar.mjs';

function tuple(x,n){
  if(!Array.isArray(x)||x.length!==n||!x.every(Number.isFinite))throw RangeError('Expected '+n+' finite coordinates');
  return x;
}
function range(x){
  tuple(x,2);
  if(!(x[0]<x[1])||!Number.isFinite(x[1]-x[0]))throw RangeError('Use an increasing interval');
  return x;
}
function inside(t,[a,b]){
  const eps=1e-10*Math.max(1,Math.abs(a),Math.abs(b));
  if(t<a-eps||t>b+eps)throw RangeError('Trace outside the surface domain at '+t);
  return Math.max(a,Math.min(b,t));
}
function axesAtOrigin({project,camera},id,points){
  const marker='xyz-'+id,o=project([0,0,0]),nodes=[arrowMarker(marker)];
  if(o[0]<45||o[0]>475||o[1]<78||o[1]>254)throw RangeError('Origin outside central view. Use axes:"triad"');
  const cap=(p,d,l,h)=>Math.abs(d)<1e-9?Infinity:((d>0?h:l)-p)/d;
  const [left,top,right,bottom]=points.reduce(([l,t,r,b],p)=>{
    const [x,y]=project(p);
    return [Math.min(l,x),Math.min(t,y),Math.max(r,x),Math.max(b,y)];
  },[...o,...o]);
  for(const [index,key] of ['x','y','z'].entries()){
    const [u,v]=camera.coordinates([0,1,2].map(i=>+(i===index)));
    const m=Math.hypot(u,v);
    if(m<.01)throw RangeError('An axis points into the camera. Change the view');
    const dx=u/m,dy=v/m;
    const end=sign=>{
      const x=sign*dx,y=sign*dy;
      const n=Math.min(cap(o[0],x,26,494),cap(o[1],y,64,278),
        cap(o[0],x,left-33,right+33),cap(o[1],y,top-21,bottom+21));
      return [o[0]+n*x,o[1]+n*y];
    };
    const p=end(1);
    nodes.push(arrow(end(-1),p,marker,{...palette2D.axis,'stroke-width':.95}),
      centered(key,p[0]+dx*10-dy*8,p[1]+dy*7+dx*8,14));
  }
  return nodes;
}

// Both the mesh and every intrinsic curve call the very same parametrization.
export function SurfacePlot({u,v,axes='triad',mesh={},material='translucent',id='surface',overlay,...opts},fn,draw=()=>{}){
  range(u);range(v);
  if(!['triad','xyz',false].includes(axes))throw Error('Use axes "triad", "xyz" or false');
  const at=(s,t)=>tuple(fn(inside(s,u),inside(t,v)),3);
  const scene=Surface(at,{nu:60,nv:32,meshU:6,meshV:4,meshOpacity:.49,...mesh,u,v});
  function trace(uv,domain=u,{segments=240,bias=.014,attrs}={}){
    range(domain);
    if(!Number.isFinite(bias))throw RangeError('Invalid depth bias');
    scene.addCurve(t=>at(...tuple(uv(t),2)),{domain,segments,bias,attrs:{stroke:'#ce934e','stroke-width':2.65,...attrs}});
  }
  draw({trace,at,scene});
  const viewport=axes==='xyz'?[68,opts.formula?81:39,384,opts.formula?183:225]:undefined;
  return SpatialFigure(scene,{viewport,...opts,id,material,triad:axes==='triad',overlay:view=>[
    ...(axes==='xyz'?axesAtOrigin(view,id,scene.samples):[]),...(overlay?.(view)??[])
  ]});
}
