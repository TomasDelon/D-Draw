// Merge neighboring translucent faces into strips. Split at every change of
// orientation to avoid cancelling a folded surface in SVG's winding rule.
import {Scene3D,torus,sphere,camera,dot} from './geometry3d.js';
import {path,renderDiagram} from './core.js';

// Bin projected triangles so an edge sample only visits nearby faces.
// Compare with the frontmost surface along its ray, including other folds.
function visibleEdges(faces,cam,extent){
 const cells=new Map(),vertices=new Map(),bin=x=>Math.floor(16*x/extent);
 function project(p){
  if(!vertices.has(p))vertices.set(p,cam.coordinates(p));
  return vertices.get(p);
 }
 function add(a,b,c){
  const u=b[0]-a[0],v=b[1]-a[1],s=c[0]-a[0],t=c[1]-a[1];
  const det=u*t-v*s;
  if(Math.abs(det)<1e-14*extent*extent)return;
  const triangle={a,b,c,u,v,s,t,det};
  const x0=bin(Math.min(a[0],b[0],c[0])),x1=bin(Math.max(a[0],b[0],c[0]));
  const y0=bin(Math.min(a[1],b[1],c[1])),y1=bin(Math.max(a[1],b[1],c[1]));
  for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){
   const key=x*64+y;
   if(!cells.has(key))cells.set(key,[]);
   cells.get(key).push(triangle);
  }
 }
 for(const face of faces){
  const [a,b,c,d]=face.points.map(project);
  add(a,b,c);add(a,c,d);
 }
 return (start,end)=>{
  const p=project(start),q=project(end);
  const x=(p[0]+q[0])/2,y=(p[1]+q[1])/2,z=(p[2]+q[2])/2;
  for(const {a,b,c,u,v,s,t,det} of cells.get(bin(x)*64+bin(y))||[]){
   const dx=x-a[0],dy=y-a[1];
   const i=(dx*t-dy*s)/det,j=(u*dy-v*dx)/det;
   if(i< -1e-9||j< -1e-9||i+j>1+1e-9)continue;
   if(a[2]+i*(b[2]-a[2])+j*(c[2]-a[2])>z+1e-7*extent)return false;
  }
  return true;
 };
}

export function sectionMesh({kind,R,r,pitch,turns,size}){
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
  const visible=kind==='sphere'?(a,b)=>dot(a,cam.toward)+dot(b,cam.toward)>=0:visibleEdges(mesh.faces,cam,size);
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
    lines[+visible(a,b)]+='M'+xy(a)+'L'+xy(b);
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
