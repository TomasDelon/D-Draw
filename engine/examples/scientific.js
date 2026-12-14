// Additional scientific studies use the gallery camera, TeX and drawing primitives.
import {figure,surface} from './spatial-scenes.js';
import {sphere} from '../src/geometry3d.js';
import {label,line} from '../src/core.js';
import {arrow,arrowMarker,polyline} from '../src/geometry.js';
const {PI,cos,sin,cosh,sinh,exp}=Math,turn=2*PI;
const amber={stroke:'#ce934e','stroke-width':2.65};
const ink={stroke:'#528ebc','stroke-width':2.4};
const guide={stroke:'#ce934e','stroke-dasharray':'5 4','stroke-width':1.5};
const ring=(r,z)=>u=>[r*cos(u),r*sin(u),z];
const curve=(scene,fn,end=turn)=>scene.addCurve(fn,{domain:[0,end],segments:360,attrs:amber,bias:.012});
const revolution=(fn,a,b,palette)=>surface(fn,[0,turn],[a,b],palette,60,28);
const globe=()=>revolution(sphere(),-PI/2,PI/2,'blue');
const spatial={
 catenoid:()=>figure('catenoid','Catenoid','A catenary rotated about its axis forms a minimal surface. The gold waist has unit radius.','Differential geometry',
  'x^2+y^2=\\cosh^2 z',curve(revolution((u,v)=>ring(cosh(v),v)(u),-1.28,1.28,'teal'),ring(1,0))),
 hyperboloid:()=>{
  const shell=revolution((u,v)=>ring(cosh(v),sinh(v))(u),-1.1,1.1,'violet');
  for(const sign of [-1,1])curve(shell,t=>[1,sign*(t-1.3),t-1.3],2.6);
  return figure('hyperboloid','A doubly ruled hyperboloid','Two straight generators meet at the same point of the waist.','Surfaces',
   'x^2+y^2-z^2=1',shell,{azimuth:-.5,elevation:.24});
 },
 'monkey-saddle':()=>figure('monkey-saddle','Monkey saddle','Three valleys meet at a degenerate stationary point.','Multivariable calculus',
  'z=x^3-3xy^2',surface((u,r)=>[r*cos(u),r*sin(u),r**3*cos(3*u)],[0,turn],[0,1],'violet',60,28),{azimuth:-.8,elevation:.61}),
 viviani:()=>figure('viviani',"Viviani’s curve",'A sphere and a cylinder of half its radius intersect in a figure eight.','Spatial curves',
  'x^2+y^2+z^2=1,\\quad x^2+y^2=x',curve(globe(),t=>[cos(t)**2,sin(t)*cos(t),sin(t)]),{azimuth:-.35,elevation:.31}),
 'spherical-spiral':()=>figure('spherical-spiral','Spherical spiral','Five turns join the two poles of a unit sphere.','Spatial curves',
  '\\gamma(t)=(\\sin t\\cos 10t,\\sin t\\sin 10t,\\cos t)',curve(globe(),t=>[sin(t)*cos(10*t),sin(t)*sin(10*t),cos(t)],PI)),
 'cone-spiral':()=>figure('cone-spiral','Conical spiral','The radius and height grow linearly as the curve winds around the cone.','Spatial curves',
  '\\gamma(t)=(t\\cos 8\\pi t,t\\sin 8\\pi t,t)',curve(revolution((u,v)=>ring(v,v)(u),0,1,'neutral'),t=>ring(t,t)(8*PI*t),1))
};
function plot(id,title,description,formula,domain,fn,origin,scale,extras=()=>[]){
 const marker='axis-'+id;
 const project=(x,y)=>[origin[0]+x*scale,origin[1]-y*scale].map(v=>+v.toFixed(3));
 const path=(f,style=guide)=>polyline(Array.from({length:601},(_,i)=>{
  const t=domain[0]+i/600*(domain[1]-domain[0]);
  return project(...f(t));
 }),false,style);
 const axis={stroke:'currentColor','stroke-width':1,'stroke-opacity':.6};
 return {id,title,description,category:'Mathematical physics',dimension:2,scene:{
  title,description,viewBox:[0,0,520,300],attrs:{stroke:'currentColor',fill:'none','stroke-linejoin':'round','stroke-linecap':'round'},
  children:[arrowMarker(marker),label(formula,260,32,{fontSize:20}),
   arrow([36,origin[1]],[484,origin[1]],marker,axis),arrow([origin[0],270],[origin[0],64],marker,axis),
   path(fn,ink),...extras(path,project)]
 }};
}
const wave=(id,title,description,formula,fn,envelope)=>plot(id,title,description,formula,[0,15],t=>[t,3*fn(t)],[50,168],28,
 path=>[-1,1].map(s=>path(t=>[t,s*3*envelope(t)])));
export const scientific2D=[
 plot('diffraction','Single-slit diffraction','The central maximum is finite at zero. Minima occur at nonzero integer multiples of π.',
  'I(u)/I_0=(\\sin u/u)^2',[ -10,10 ],t=>[t,8*(t===0?1:sin(t)/t)**2],[260,247],20),
 plot('cycloid','Cycloid','The point on the rim traces one arch as the unit circle rolls without slipping.',
  '\\gamma(t)=(t-\\sin t,1-\\cos t)',[0,turn],t=>[t-sin(t),1-cos(t)],[58,235],64,
  (path,p)=>[path(t=>[PI+cos(t),1+sin(t)]),line(...p(PI,1),...p(PI,2),guide)]),
 wave('beats','Beats','Two nearby angular frequencies produce a slowly varying envelope.',
  '\\tfrac12(\\cos 3t+\\cos 4t)=\\cos(t/2)\\cos(7t/2)',t=>(cos(3*t)+cos(4*t))/2,t=>cos(t/2)),
 wave('damped-wave','Damped oscillation','An exponential envelope bounds the displacement on both sides.',
  'x(t)=e^{-t/6}\\cos(3t)',t=>exp(-t/6)*cos(3*t),t=>exp(-t/6))
];
export const scientific3D=id=>id?(Object.hasOwn(spatial,id)?[spatial[id]()]:[]):Object.values(spatial).map(make=>make());
