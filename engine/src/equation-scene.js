import {curveDepth} from './curve-depth.js';
import {Scene3D,linspace} from './geometry3d.js';
import {addEquationTube} from './equation-tube.js';
import {renderDiagram} from './core.js';
import {located,parameterization,parseEquation} from './equations.js';
export function renderer(){
 let previous,scene;
 function build(model){
  const mesh=new Scene3D(),tracks=[];
  function track(fn,domain,color,visible){
   const points=linspace(...domain,240).map(fn);
   if(visible)mesh.addPolyline(points,{stroke:color,'stroke-width':2.6},.002);
   tracks.push({points,color});
  }
  function add(object){
   const {kind,radii,u,v,lines}=object;
   if(kind==='point'){
    mesh.addPoint(object.position,4,{fill:'#ce934e',stroke:'none'});
    return;
   }
   if(kind==='path'){
    const color='#528ebc';
    const points=object.closed?[...object.points,object.points[0]]:object.points;
    mesh.addPolyline(points,{stroke:color,'stroke-width':2.6},.002);
    tracks.push({points,color});
    return;
   }
   const fn=parameterization(object);
   if(v){
    const faceCount=mesh.faces.length;
    const [nu,nv]=object.mesh||[radii?60:36,radii?32:24];
    const dense=object.mesh||object.triangles;
    mesh.addSurface(fn,{u,v,nu,nv,meshU:dense?1:5,meshV:dense?1:4,palette:'blue',
     triangles:object.triangles,adaptive:object.adaptive});
    if(mesh.faces.length===faceCount)throw RangeError('Degenerate surface');
    for(const {origin,end} of object.normals||[]){
     mesh.addPolyline([origin,end],{stroke:'#ce934e','stroke-width':1.8},.002);
     mesh.addPoint(end,2.4,{fill:'#ce934e',stroke:'none'});
    }
    for(const [axis,value] of lines){
     if(axis==='u')track(t=>fn(value,t),v,'#ce934e',true);
     else track(t=>fn(t,value),u,'#459d94',true);
    }
    if(!lines.length)track(t=>fn(t,(v[0]+v[1])/2),u,'#ce934e',false);
   }else if(object.tubeRadius!==undefined){
    addEquationTube(mesh,fn,u,object.tubeRadius,object.minorRadius);
    track(fn,u,'#528ebc',false);
   }else track(fn,u,'#528ebc',true);
  }
  for(const object of model.objects??[model])located(object.location,()=>add(object));
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(const p of mesh.samples)for(let i=0;i<3;i++){
   min[i]=Math.min(min[i],p[i]);max[i]=Math.max(max[i],p[i]);
  }
  const center=min.map((x,i)=>(x+max[i])/2);
  let radius=0;
  for(const p of mesh.samples)radius=Math.max(radius,Math.hypot(...p.map((x,i)=>x-center[i])));
  if((model.objects?!Number.isFinite(132/radius):radius<1e-6)&&mesh.dots.length===0)throw RangeError('Degenerate geometry');
  return {mesh,frame:{center,radius:radius||1},tracks};
 }
 function draw(id,state){
  const key=JSON.stringify(state.geometry);
  if(key!==previous){scene=build(state.geometry);previous=key}
  const {mesh,frame,tracks}=scene;
  const size=264*state.zoom;
  const result=mesh.render(state.camera,[260-size/2,150-size/2,size,size],{material:state.material,frame,curveDepth:state.geometry.objects?curveDepth:null});
  if(state.tracks)for(const {points,color} of tracks)state.tracks.push({points:points.map(result.project),color,clearance:result.clearance&&points.map(result.clearance)});
  return renderDiagram({viewBox:[0,0,520,300],title:id,attrs:{fill:'none','stroke-linecap':'round','stroke-linejoin':'round'},children:result.nodes});
 }
 draw.parse=parseEquation;
 return draw;
}
