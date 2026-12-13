import {Figure2D,palette2D} from './planar.mjs';
import {circle,path,group} from '../engine/src/core.js';
import {arrow} from '../engine/src/geometry.js';
import {renderMath} from '../engine/src/mathjax.js';
import {centered} from './placement.mjs';
const add=([x,y],[u,v],k=1)=>[x+k*u,y+k*v];
const delta=(a,b)=>add(a,b,-1);
const length=v=>Math.hypot(...v);
const normal=([x,y])=>[y,-x];
const unit=v=>v.map(t=>t/length(v));
const sideVector={top:[0,-1],bottom:[0,1],left:[-1,0],right:[1,0]};
function pos(x){if(!Number.isFinite(x)||x<=0)throw RangeError('Expected a positive size');return x}
function direction(side){if(!Object.hasOwn(sideVector,side))throw Error('Use top, bottom, left or right');return sideVector[side]}

// Trim a quadratic Bézier by solving for the points on the two circles.
// Reparameterize the original curve to preserve both endpoint tangents.
function connect(a,b,tex,{bend=0,offset=19,fit=true,attrs=palette2D.orange,fontSize=19},marker){
  if(!Number.isFinite(bend)||!Number.isFinite(offset))throw RangeError('Invalid bend or offset');
  const d=delta(b.at,a.at),n=normal(unit(d)),mid=add(a.at,d,.5);
  // Leave room for the full label when a long return arc nears the frame.
  if(fit&&bend&&tex){
    const box=renderMath(tex),sign=Math.sign(bend);
    const pad=[box.width*fontSize/2+8,(box.height+box.depth)*fontSize/2+8];
    let room=Infinity;
    for(const k of [0,1]){
      const q=sign*n[k];
      if(Math.abs(q)>1e-8)room=Math.min(room,((q>0?[520,300][k]-pad[k]:pad[k])-mid[k])/q-offset);
    }
    if(room>0)bend=sign*Math.min(Math.abs(bend),room);
  }
  const at=t=>add(add(a.at,d,t),n,4*bend*t*(1-t));
  function trim(r){
    let l=0,h=.5;
    if(length(delta(at(h),a.at))<=r)throw RangeError('Move the states farther apart');
    for(let i=0;i<36;i++){
      const t=(l+h)/2;
      if(length(delta(at(t),a.at))<r)l=t;else h=t;
    }
    return h;
  }
  const t=trim(a.r+1),s=1-trim(b.r+2);
  const c=add(at(t),add(d,n,4*bend*(1-2*t)),(s-t)/2);
  const labelAt=add(mid,n,bend+(bend<0?-1:1)*offset);
  return [path('M'+at(t)+' Q'+c+' '+at(s),{...attrs,...(marker?{'marker-end':'url(#'+marker+')'}:{})}),
    ...(tex?[centered(tex,...labelAt,pos(fontSize))]:[])];
}

function self(a,tex,{side='top',size=56,fontSize=19,attrs=palette2D.blue},marker){
  const d=direction(side),n=normal(d),r=a.r;
  const p=(x,y)=>add(add(a.at,d,x),n,y);
  const at=sign=>p((r+1.5)*.8,sign*(r+1.5)*.6);
  const w=Math.max(r*.72,pos(size)*.46);
  const tip=p(r+size,0);
  const c=sign=>p(r+size,sign*w*1.36);
  const b=sign=>p(r+size*.16,sign*w*1.35);
  return [path('M'+at(-1)+' C'+b(-1)+' '+c(-1)+' '+tip+' C'+c(1)+' '+b(1)+' '+at(1),
    {...attrs,...(marker?{'marker-end':'url(#'+marker+')'}:{})}),
    ...(tex?[centered(tex,...p(r+size*.48,0),pos(fontSize))]:[])];
}

export function DirectedGraph(options,draw){
  return Figure2D(options,marker=>{
    const vertices=[],links=[],nodes=[],extras=[];
    const state=(tex,at,{r=27,fontSize=21,attrs,initial=false,final=false,id,initialAttrs=palette2D.axis,initialMarker=marker}={})=>{
      if(!Array.isArray(at)||at.length!==2||!at.every(Number.isFinite))throw RangeError('Expected two pixel coordinates');
      pos(r);pos(fontSize);
      if(vertices.some(v=>length(delta(at,v.at))<=r+v.r+5))throw RangeError('Overlapping states');
      const v=Object.freeze({at:Object.freeze([...at]),r});
      vertices.push(v);
      const style={...palette2D.blue,fill:palette2D.blue.stroke,'fill-opacity':.09,...attrs};
      const artwork=[circle(...at,r,style)];
      if(final)artwork.push(circle(...at,pos(r-5),{...style,fill:'none','stroke-width':id===undefined||attrs?.['stroke-width']===undefined?1.45:attrs['stroke-width']*.7}));
      if(initial){
        const d=direction(initial===true?'left':initial);
        artwork.push(arrow(add(at,d,r+37),add(at,d,r+2),initialMarker||marker,{...initialAttrs,...(!initialMarker?{'marker-end':null}:{})}));
      }
      if(tex||id===undefined)artwork.push(centered(tex,...at,fontSize));
      nodes.push(...(id===undefined?artwork:[group(artwork,{'data-node-id':id})]));
      return v;
    };
    function edge(a,b,tex='',opts={}){
      if(!vertices.includes(a)||!vertices.includes(b))throw TypeError('Pass the state handles from this graph');
      links.push({a,b,tex,opts});
    }
    const loop=(a,tex,opts)=>edge(a,a,tex,opts);
    const note=(tex,at,size=18)=>{extras.push(centered(tex,...at,size))};
    draw({state,edge,loop,note});
    const curves=links.flatMap(({a,b,tex,opts})=>{
      const edgeMarker=opts.directed===false?null:(Object.hasOwn(opts,'marker')?opts.marker:marker);
      const mutual=links.some(e=>e.a===b&&e.b===a);
      const bend=mutual?Math.min(46,length(delta(a.at,b.at))*.23):0;
      const artwork=a===b?self(a,tex,opts,edgeMarker):connect(a,b,tex,{bend,...opts},edgeMarker);
      return opts.id===undefined?artwork:[group(artwork,{'data-edge-id':opts.id})];
    });
    return [...curves,...nodes,...extras];
  });
}
