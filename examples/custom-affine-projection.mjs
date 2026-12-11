// Unlike the registered origin-centered projection, the line is affine.
import {Plot2D,palette2D as ink} from '../components/planar.mjs';
import {parameter} from '../interactive/definition.mjs';

const origin=[0,-.6];
export function projection(v,theta){
  const u=[Math.cos(theta),Math.sin(theta)];
  const d=v.map((x,i)=>x-origin[i]);
  const t=d[0]*u[0]+d[1]*u[1];
  const q=origin.map((x,i)=>x+t*u[i]);
  return {u,q,residual:v.map((x,i)=>x-q[i])};
}
export default {
  id:'affine-projection-custom',title:'Projection onto an affine line',
  description:'Move P or rotate the line through A. The residual stays perpendicular.',
  labelMode:'fixed',
  props:{x:parameter('Point x',.8,-2,2,.05),y:parameter('Point y',1.5,.9,1.8,.05),
    theta:parameter('Line angle',.15,-.3,.3,.01)},
  build({x,y,theta}){
    const P=[x,y],{u,q,residual}=projection(P,theta),end=origin.map((v,i)=>v+2.7*u[i]);
    const onLine=t=>origin.map((v,i)=>v+t*u[i]);
    let handles;
    const scene=Plot2D({id:'affine-projection-custom',formula:'(P-Q)\\cdot\\vec u=0',
      x:[-4.1,4.1],y:[-2.25,2.25],origin:[260,166],units:[46,46]},g=>{
      handles=[{parameter:'x',parameters:['x','y'],at:g.p(P),fromPoint:g.unproject},
        {parameter:'theta',at:g.p(end),fromPoint:p=>{
          const [a,b]=g.unproject(p);return Math.hypot(a,b-origin[1])<1e-8?theta:Math.atan2(b-origin[1],a);
        }}];
      const n=residual.map(v=>v/Math.hypot(...residual)),s=.16;
      const r=q.map((v,i)=>v+s*u[i]),c=r.map((v,i)=>v+s*n[i]),b=q.map((v,i)=>v+s*n[i]);
      return [g.guide(onLine(-4.4),onLine(4.4),ink.blue),
        g.guide(q,P,ink.orange),g.guide(r,c,ink.axis),g.guide(c,b,ink.axis),
        g.point(origin,3),g.point(q,3),g.point(P,3),
        g.label('A',origin,{dx:-12,dy:15}),g.label('Q',q,{dx:8,dy:20}),
        g.label('P',P,{dx:12,dy:-10}),g.label('\\vec u',end,{dx:15,dy:-11})];
    });
    return {...scene,handles};
  }
};
