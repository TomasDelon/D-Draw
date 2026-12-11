// Each mathematical side is itself the control for its corresponding altitude.
import {Figure2D,MathLabel,Point,palette2D as ink} from '../components/planar.mjs';
import {triangleGeometry,RightAngle} from '../components/studies.mjs';
import {polyline} from '../engine/src/geometry.js';
import {line} from '../engine/src/core.js';
import {parameter,choice} from '../interactive/definition.mjs';
import {interactionObject} from '../interactive/objects.mjs';
import {anchor,placeLabels} from '../components/placement.mjs';
const markedLabel=(tex,at,size)=>{const n=MathLabel(tex,...at,size);n[anchor]=at;return n};

const names=['A','B','C'],sides=['BC','CA','AB'];
export default {
  id:'triangle-side-altitude',title:'Altitudes of a triangle',
  description:'Click a side to reveal or hide its perpendicular height. Drag the apex.',
  props:{x:parameter('Apex x',1.5,.6,3.4,.05),y:parameter('Apex y',2.6,1.3,3.3,.05),
    side:choice('Selected side','none',['none',...sides])},
  // The finite TeX variants depend only on the selected side, not apex geometry.
  labelMode:'discrete',labelParameters:['side'],
  build({x,y,side}){
    const geometry=triangleGeometry([0,0],[4,0],[x,y]);
    const P=([u,v])=>[130+65*u,278-65*v],inverse=([u,v])=>[(u-130)/65,(278-v)/65];
    const V=geometry.vertices.map(P),F=geometry.feet.map(P),i=sides.indexOf(side);
    const scene=Figure2D({id:'triangle-side-altitude',title:'Altitudes of a triangle',
      formula:i<0?'\\triangle ABC':names[i]+'H_'+names[i]+'\\perp '+side},()=>{
      const nodes=[polyline(V,true,{stroke:'currentColor','stroke-width':1.5})];
      if(i>=0){
        const v=V[i],foot=F[i],b=V[(i+1)%3],c=V[(i+2)%3];
        const target=Math.hypot(b[0]-foot[0],b[1]-foot[1])>1e-6?b:c;
        const u=c.map((z,j)=>z-b[j]),t=((foot[0]-b[0])*u[0]+(foot[1]-b[1])*u[1])/(u[0]**2+u[1]**2);
        if(t<0||t>1)nodes.push(line(...foot,...(t<0?b:c),ink.dash));
        nodes.push(line(...b,...c,{...ink.blue,'stroke-width':2.5}),line(...v,...foot,{...ink.orange,'data-altitude':side}),
          RightAngle(foot,v,target,{size:8,attrs:ink.orange}),Point(foot,2.6),
          markedLabel('H_'+names[i],foot,14));
      }
      V.forEach((v,i)=>nodes.push(Point(v,3),markedLabel(names[i],v,16)));
      return nodes;
    });
    placeLabels(scene.children,V.map((v,i)=>line(...v,...V[(i+1)%3])));
    scene.handles=[{parameter:'x',parameters:['x','y'],at:V[2],fromPoint:inverse}];
    scene.objects=sides.map((s,i)=>interactionObject('side-'+s,[V[(i+1)%3],V[(i+2)%3]],{
      label:'Side '+s+': '+(side===s?'hide':'reveal')+' the altitude from '+names[i],
      patch:{side:s},toggle:{side:'none'}
    }));
    return scene;
  }
};
