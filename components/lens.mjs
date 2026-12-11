import { Figure2D, MathLabel, Point, palette2D } from './planar.mjs';
import { disk, diskIntersection } from '../engine/src/geometry.js';
import { line } from '../engine/src/core.js';

/** Two unit disks. Their common chord disappears exactly at tangency. */
export function Lens({d=1.15,interactive=false}={}) {
  if(!Number.isFinite(d)||d<0||d>2.5)throw new RangeError('Expected 0 ≤ d ≤ 2.5');
  const {blue,orange,dash,axis}=palette2D;
  const x=260,y=161,r=90,dx=r*d/2;
  const A={center:[x-dx,y],radius:r},B={center:[x+dx,y],radius:r};
  const area=d>=2?0:2*Math.acos(d/2)-d*Math.sqrt(4-d*d)/2;
  const formula=d===0?'A=B':d>2?'A\\cap B=\\varnothing':d===2?'A\\cap B=\\{P\\}':
    'A\\cap B=\\{p:\\,\\lVert p-a\\rVert\\leq1,\\ \\lVert p-b\\rVert\\leq1\\}';
  const scene=Figure2D({id:'lens',title:'Intersection of two unit disks',description:'The centers are '+d+' units apart. The area of their intersection is '+area.toFixed(4)+'.',formula},()=>{
    const result=[...diskIntersection(A,B,'lens-cut',{fill:blue.stroke,'fill-opacity':.24,stroke:'none'}),
      disk(A,blue),...(d>0?[disk(B,blue)]:[]),line(...A.center,...B.center,dash)];
    if(d>=.35)result.push(Point(A.center,2.7),Point(B.center,2.7), MathLabel('a',x-dx,y+19,15),MathLabel('b',x+dx,y+19,15));
    if(d>.55)result.push(MathLabel('A',x-dx-43,y+5,18),MathLabel('B',x+dx+43,y+5,18));
    if(d>0&&d<=2){
      const h=r*Math.sqrt(1-d*d/4);
      if(h)result.push(line(x,y-h,x,y+h,axis));
      for(const k of (h?[-1,1]:[-1])) {
        result.push(Point([x,y+k*h],3.8,{fill:orange.stroke,stroke:'none'}));
        if(h>22||!h)result.push(MathLabel(k<0?'P':'Q',x,y+k*(h+14)+5,15));
      }
    }
    result.push(MathLabel('d='+Number(d.toFixed(4))+'\\qquad \\mathrm{Area}(A\\cap B)'+(area===0?'=0':'\\approx '+area.toFixed(3)),260,290,16));
    return result;
  });
  return interactive ? {...scene,handles:[{parameter:'d',at:B.center,fromPoint:([px])=>2*(px-x)/r}]} : scene;
}
