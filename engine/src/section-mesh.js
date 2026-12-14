// Merge neighboring translucent faces into strips. Split at every change of
// orientation to avoid cancelling a folded surface in SVG's winding rule.
import {Scene3D,torus,sphere,camera,dot} from './geometry3d.js';
import {path,renderDiagram} from './core.js';

export function sectionMesh({kind,R,r,pitch,turns}){
 const tau=2*Math.PI;
 const helical=kind==='helicoid';
 const fn=helical?(u,v)=>[v*Math.cos(u),v*Math.sin(u),u*pitch/tau]:
  kind==='torus'?torus(R,r):sphere(R);
 const u=helical?[-turns*Math.PI,turns*Math.PI]:[0,tau];
 const v=helical?[-R,R]:kind==='torus'?[0,tau]:[-Math.PI/2,Math.PI/2];
 const nu=helical?48*turns:72,nv=helical?8:32;
 const mesh=new Scene3D().addSurface(fn,{u,v,nu,nv,meshU:6,meshV:helical?1:4});
 return (azimuth,elevation,scale,dark)=>{
  const cam=camera({azimuth,elevation}),points=new Map();
  function xy(p){
   if(!points.has(p)){
    const [x,y]=cam.coordinates(p);
    points.set(p,(+(scale*x).toFixed(2))+' '+(+(scale*y).toFixed(2)));
   }
   return points.get(p);
  }
  const lines=['',''],strips=[];
  let strip;
  function flush(){
   if(!strip)return;
   const d='M'+strip.a.concat(strip.b.reverse()).join('L')+'Z';
   strips.push({d,z:strip.z/strip.a.length,light:strip.light/(strip.a.length-1)});
  }
  for(const face of mesh.faces){
   const ps=face.points;
   const facing=dot(face.normal,cam.toward)>=0;
   const z=dot(ps[0],cam.toward);
   if(!strip||strip.next!==ps[0]||strip.facing!==facing){
    flush();
    strip={a:[xy(ps[0])],b:[xy(ps[1])],z:0,light:0,facing};
   }
   strip.a.push(xy(ps[3]));strip.b.push(xy(ps[2]));strip.next=ps[3];
   strip.z+=z;
   strip.light+=Math.abs(dot(face.normal,[.25,-.5,.82]));
   for(const i of face.edges){
    const a=ps[i],b=ps[(i+1)%4];
    lines[+(dot(a,cam.toward)+dot(b,cam.toward)>=0)]+='M'+xy(a)+'L'+xy(b);
   }
  }
  flush();
  const color=dark?'#438ab1':'#447fa5';
  const grid=i=>path(lines[i],{fill:'none',stroke:dark?'#5598bc':'#386e95',
   'stroke-width':.72,'stroke-opacity':i?.87:.39,'data-mesh':i?'front':'back'});
  const fills=strips.sort((a,b)=>a.z-b.z).map(({d,light})=>path(d,{fill:color,
   'fill-opacity':+((dark?.1:.045)+(dark?.14:.08)*light).toFixed(3)}));
  return renderDiagram({viewBox:[0,0,412,360],children:[grid(0),...fills,grid(1)]});
 };
}
