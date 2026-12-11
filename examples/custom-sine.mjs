// Author the curve once. The same function runs in Node and in the exported SVG.
import {Plot2D,palette2D} from '../components/planar.mjs';
import {parameter} from '../interactive/definition.mjs';

export default {
  labelMode:'fixed',
  id:'sine-wave',title:'Signed amplitude',
  description:'Drag the marked peak vertically. Crossing zero reflects the sine curve.',
  props:{a:parameter('Amplitude',1,-1.5,1.5,.05)},
  build({a}){
    let handle;
    const scene=Plot2D({id:'signed-sine',formula:'f(x)=a\\sin x',x:[-Math.PI,Math.PI],y:[-1.85,1.85]},g=>{
      const x=Math.PI/2;
      handle={parameter:'a',at:g.p([x,a]),fromPoint:p=>g.unproject(p)[1]};
      return [g.curve(Math.sin,undefined,{...palette2D.dash,'stroke-opacity':.32}),
        g.guide([x,0],[x,a],{...palette2D.orange,'stroke-dasharray':'4 4'}),
        g.curve(t=>a*Math.sin(t)),g.point([x,a])];
    });
    return {...scene,handles:[handle]};
  }
};
export const timeline={duration:5,easing:'cosine',tracks:{a:[1.5,-1.5,1.5]}};
