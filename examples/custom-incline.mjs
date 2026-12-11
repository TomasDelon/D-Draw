// Drag the upper end of the plane. The two bars measure fractions of the same weight.
import {Figure2D,MathLabel,Point,palette2D as ink} from '../components/planar.mjs';
import {line,rect} from '../engine/src/core.js';
import {arrow,polyline} from '../engine/src/geometry.js';
import {parameter,numberTemplate} from '../interactive/definition.mjs';

const angleLabel=numberTemplate(['\\theta=','^\\circ'],[{integerDigits:2,decimals:[0,1]}]);
const percent=numberTemplate(['','\\%'],[{integerDigits:3,decimals:1}]);

export const timeline={duration:6,easing:'cosine',tracks:{angle:[0,90,0]}};

// Positive x points right and positive y points down in SVG coordinates.
// The two basis vectors point downhill and into the plane, respectively.
export function weight(angle){
  if(!Number.isFinite(angle)||angle<0||angle>90)throw RangeError('Expected degrees between 0 and 90');
  const t=angle*Math.PI/180,s=Math.sin(t),c=angle===90?0:Math.cos(t);
  return {downhill:[-c,s],inward:[s,c],parallel:s,normal:c};
}

const id='inclined-plane',title='Weight on an inclined plane';
const description='Drag the incline to resolve the weight into components downhill and perpendicular to the surface.';
export default {
  labelMode:'numeric',numericLabels:[angleLabel.spec,percent.spec],
  id,title,description,props:{angle:parameter('Incline (degrees)',30,0,90,1)},
  build({angle}){
    const {downhill:d,inward:n,parallel,normal}=weight(angle);
    const pivot=[152,156],P=(up,depth=0)=>pivot.map((v,i)=>v-up*d[i]+depth*n[i]);
    const O=P(0,-16),W=P(-100*parallel,100*normal-16);
    const A=P(-100*parallel,-16),B=P(0,100*normal-16);
    const scene=Figure2D({id,title,description,formula:'\\vec W=\\vec W_{\\parallel}+\\vec W_{\\perp}'},marker=>{
      const component=(tip,fraction,color)=>fraction>.095?arrow(O,tip,marker,color):line(...O,...tip,color);
      const bar=(y,formula,value,color)=>[
        MathLabel(formula,395,y,17),
        rect(310,y+15,170,6,{...ink.mark,'fill-opacity':.1,rx:3}),
        rect(310,y+15,170*value,6,{fill:color.stroke,stroke:'none',rx:3}),
        MathLabel(percent((100*value).toFixed(1)),395,y+45,16)
      ];
      return [
        line(...pivot,264,156,ink.dash),
        polyline(Array.from({length:33},(_,i)=>{
          const a=angle*Math.PI*i/(180*32);
          return [152+56*Math.cos(a),156-56*Math.sin(a)];
        }),false,ink.axis),
        line(...P(-106),...P(106),{'stroke-width':2}),
        polyline([P(-26),P(26),P(26,-32),P(-26,-32)],true,{fill:'currentColor','fill-opacity':.08}),
        line(...A,...W,ink.dash),line(...B,...W,ink.dash),
        arrow(O,W,marker,{'stroke-width':2.1}),
        component(A,parallel,ink.blue),component(B,normal,ink.orange),
        Point(O,3),Point(P(106),3),MathLabel('mg',W[0],W[1]+21,16),
        MathLabel(angleLabel(String(Number(angle.toFixed(1)))),395,83,20),
        ...bar(128,'W_{\\parallel}=mg\\sin\\theta',parallel,ink.blue),
        ...bar(210,'W_{\\perp}=mg\\cos\\theta',normal,ink.orange)
      ];
    });
    scene.handles=[{parameter:'angle',at:P(106),fromPoint:([x,y])=>180*Math.atan2(pivot[1]-y,x-pivot[0])/Math.PI}];
    return scene;
  }
};
