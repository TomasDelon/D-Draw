import {Figure2D,palette2D} from './planar.mjs';
import {circle,path,group,rect,line} from '../engine/src/core.js';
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

// Original circular-edge routing. Keep this path unchanged: the arrowhead is
// the only part being refined for the established circular graph style.
function connect(a,b,tex,{bend=0,offset=19,fit=true,attrs=palette2D.orange,fontSize=19},marker){
  if(a.shape==='box'||b.shape==='box')return connectBox(a,b,tex,{bend,offset,fit,attrs,fontSize},marker);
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

// Rectangular-node connections use the same quadratic route and tangent
// trimming, but intersect the actual box boundary instead of a circle.
function boundaryRatio(point,node,margin=0){
  const [dx,dy]=delta(point,node.at);
  if(node.shape==='box')return Math.max(Math.abs(dx)/(node.width/2+margin),Math.abs(dy)/(node.height/2+margin));
  return Math.hypot(dx,dy)/(node.r+margin);
}
function firstExit(node,pointAt,margin){
  let lo=0,hi=.5;
  if(boundaryRatio(pointAt(hi),node,margin)<=1)throw new Error('Move the states farther apart');
  for(let i=0;i<38;i++){
    const t=(lo+hi)/2;
    if(boundaryRatio(pointAt(t),node,margin)<1)lo=t;else hi=t;
  }
  return hi;
}
function connectBox(a,b,tex,{bend=0,offset=19,fit=true,attrs=palette2D.orange,fontSize=19},marker){
  if(!Number.isFinite(bend)||!Number.isFinite(offset))throw RangeError('Invalid bend or offset');
  const d=delta(b.at,a.at),n=normal(unit(d)),mid=add(a.at,d,.5);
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
  const t=firstExit(a,at,1.5),s=1-firstExit(b,u=>at(1-u),marker?3.6:1.5);
  const c=add(at(t),add(d,n,4*bend*(1-2*t)),(s-t)/2);
  const labelAt=add(mid,n,bend+(bend<0?-1:1)*offset);
  return [path('M'+at(t)+' Q'+c+' '+at(s),{...attrs,...(marker?{'marker-end':'url(#'+marker+')'}:{})}),
    ...(tex?[centered(tex,...labelAt,pos(fontSize))]:[])];
}

// Original circular self-loop geometry, preserved byte-for-byte from the
// established renderer. Only the marker definition is adjusted upstream.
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

// Box-node loops are a separate case. They do not alter the original circular
// self-loop path or its defaults.
function selfBox(a,tex,{side='top',size=40,fontSize=16,attrs=palette2D.blue},marker){
  const d=direction(side),n=normal(d);
  const along=(Math.abs(d[0])>.5?a.width:a.height)/2;
  const across=(Math.abs(n[0])>.5?a.width:a.height)*.28;
  const startGap=1.5,endGap=marker?3.6:1.5;
  const start=add(add(a.at,d,along+startGap),n,-across);
  const end=add(add(a.at,d,along+endGap),n,across);
  const angle=Math.PI*.305,sine=Math.sin(angle),cosine=Math.cos(angle);
  const tangentStart=add(d.map(v=>v*sine),n,cosine);
  const tangentEnd=add(d.map(v=>-v*sine),n,cosine);
  const apex=add(a.at,d,along+size*.62),apexHandle=size*.35,startHandle=size*.75;
  const c1=add(start,tangentStart,startHandle),c2=add(apex,n,-apexHandle);
  const c3=add(apex,n,apexHandle),c4=add(end,tangentEnd,-startHandle);
  const artwork=[path('M'+start+' C'+c1+' '+c2+' '+apex+' C'+c3+' '+c4+' '+end,
    {...attrs,...(marker?{'marker-end':'url(#'+marker+')'}:{})})];
  if(tex)artwork.push(centered(tex,...add(a.at,d,along+size*.58),pos(fontSize)));
  return artwork;
}

export function DirectedGraph(options,draw){
  return Figure2D(options,marker=>{
    const vertices=[],links=[],nodes=[],extras=[];
    const state=(tex,at,{r=27,fontSize=21,attrs,initial=false,final=false,id,shape='circle',width=88,height=38,cornerRadius=8,initialAttrs=palette2D.axis,initialMarker=marker}={})=>{
      if(!Array.isArray(at)||at.length!==2||!at.every(Number.isFinite))throw RangeError('Expected two pixel coordinates');
      pos(r);pos(fontSize);
      if(!['circle','box'].includes(shape))throw RangeError('Use circle or box nodes');
      if(shape==='box'){
        pos(width);pos(height);
        if(!Number.isFinite(cornerRadius)||cornerRadius<0||cornerRadius>Math.min(width,height)/2)throw RangeError('Invalid box corner radius');
      }
      const v=Object.freeze({at:Object.freeze([...at]),r,shape,width,height,cornerRadius});
      const bounds=q=>q.shape==='box'
        ?[q.at[0]-q.width/2,q.at[1]-q.height/2,q.at[0]+q.width/2,q.at[1]+q.height/2]
        :[q.at[0]-q.r,q.at[1]-q.r,q.at[0]+q.r,q.at[1]+q.r];
      const overlaps=other=>{
        if(shape==='circle'&&other.shape==='circle')return length(delta(at,other.at))<=r+other.r+5;
        const [l,t,rr,b]=bounds(v),[ol,ot,orr,ob]=bounds(other);
        return l-5<orr&&rr+5>ol&&t-5<ob&&b+5>ot;
      };
      if(vertices.some(overlaps))throw RangeError('Overlapping states');
      vertices.push(v);
      const style={...palette2D.blue,fill:palette2D.blue.stroke,'fill-opacity':.09,...attrs};
      const artwork=[shape==='box'
        ?rect(at[0]-width/2,at[1]-height/2,width,height,{rx:cornerRadius,...style})
        :circle(...at,r,style)];
      if(final)artwork.push(shape==='box'
        ?rect(at[0]-width/2+4,at[1]-height/2+4,width-8,height-8,{rx:Math.max(0,cornerRadius-3),...style,fill:'none','stroke-width':1.2})
        :circle(...at,pos(r-5),{...style,fill:'none','stroke-width':id===undefined||attrs?.['stroke-width']===undefined?1.45:attrs['stroke-width']*.7}));
      if(initial){
        const d=direction(initial===true?'left':initial);
        const extent=shape==='box'?Math.max(width,height)/2:r;
        const startMarker=initialMarker===null?null:initialMarker??marker;
        artwork.push(startMarker
          ?arrow(add(at,d,extent+37),add(at,d,extent+4),startMarker,initialAttrs)
          :line(...add(at,d,extent+37),...add(at,d,extent+4),initialAttrs));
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
      const artwork=a===b
        ?(a.shape==='box'?selfBox(a,tex,opts,edgeMarker):self(a,tex,opts,edgeMarker))
        :connect(a,b,tex,{bend,...opts},edgeMarker);
      return opts.id===undefined?artwork:[group(artwork,{'data-edge-id':opts.id})];
    });
    return [...curves,...nodes,...extras];
  });
}
