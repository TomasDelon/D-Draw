import {add,cross,dot,linspace,mul,norm,sub,unit} from './geometry3d.js';

export function addEquationTube(mesh,curve,domain,radius,minor){
 const count=240, radial=16;
 const centers=linspace(...domain,count).map(curve);
 const scale=Math.max(...centers.map(p=>norm(sub(p,centers[0]))));
 const closed=norm(sub(centers[count],centers[0]))<=1e-10*scale;
 const tangents=centers.map((p,i)=>{
  const left=i===0&&closed?count-1:Math.max(i-1,0);
  const right=i===count&&closed?1:Math.min(i+1,count);
  const difference=sub(centers[right],centers[left]);
  const length=norm(difference);
  if(length<=1e-12*scale)throw RangeError('Tube needs a regular curve; change the domain or parameterization');
  return mul(difference,1/length);
 });
 const first=tangents[0];
 const reference=Math.abs(first[2])<.9?[0,0,1]:[0,1,0];
 const normals=[unit(cross(first,reference))];
 // Transport the ring by the shortest rotation between consecutive tangents.
 for(let i=1;i<=count;i++){
  const previous=tangents[i-1],next=tangents[i],normal=normals[i-1];
  const alignment=1+dot(previous,next);
  if(alignment<1e-8)throw RangeError('Tube needs a regular curve without sharp reversals');
  normals.push(unit(sub(normal,mul(add(previous,next),dot(normal,next)/alignment))));
 }
 // Distribute the residual twist over a loop so its first and last rings agree.
 const twist=closed?Math.atan2(dot(first,cross(normals[count],normals[0])),dot(normals[count],normals[0])):0;
 const surface=(sample,angle)=>{
  const i=Math.round(sample);
  const offset=angle+twist*i/count;
  const normal=normals[i],binormal=cross(tangents[i],normal);
  if(minor!==undefined){
   // Correct twist in the frame, leaving the ellipse axes orthogonal.
   const phase=twist*i/count,c=Math.cos(phase),s=Math.sin(phase);
   const x=radius*Math.cos(angle),y=minor*Math.sin(angle);
   return add(centers[i],add(mul(normal,c*x-s*y),mul(binormal,s*x+c*y)));
  }
  return add(centers[i],mul(add(mul(normal,Math.cos(offset)),mul(binormal,Math.sin(offset))),radius));
 };
 const faceCount=mesh.faces.length;
 mesh.addSurface(surface,{u:[0,count],v:[0,2*Math.PI],nu:count,nv:radial,meshU:0,meshV:0,palette:'teal'});
 if(mesh.faces.length===faceCount)throw RangeError('Degenerate tube; increase the radius or curve scale');
}
