'use strict';

function createDefinition(kind) {
  const definitions = {
    sequence: {
      title: 'Convergence of a sequence',
      initial: { eps: .37, n: 9 }, bounds: { eps: [.105, .78], n: [1, 24] },
      xmin: 0, xmax: 26, ymin: 0, ymax: 2.1, target: 1,
      f: n => 1 + (-1) ** n / n,
      witness: ({ eps }) => Math.floor(1 / eps) + 1,
    },
    limit: {
      title: 'Limit of a function',
      initial: { eps: .85, x: 1.13 }, bounds: { eps: [.15, 1.25], x: [0, 2] },
      xmin: 0, xmax: 2, ymin: -.36, ymax: 4.2, target: 1, center: 1,
      f: x => x ** 2,
      witness: ({ eps }) => eps / 3,
    },
    continuity: {
      title: 'Continuity at a point',
      initial: { eps: .39, x: 1.28 }, bounds: { eps: [.11, .52], x: [0, 2] },
      xmin: 0, xmax: 2, ymin: 0, ymax: 1.85, target: 1, center: 1,
      f: x => 1 + .6 * Math.abs(x - 1),
      witness: ({ eps }) => eps / .6,
    },
    uniform: {
      title: 'Uniform continuity',
      initial: { eps: .75, x: 1.25, y: 1.68 }, bounds: { eps: [.23, 1.15], x: [0, 4], y: [0, 4] },
      xmin: 0, xmax: 4, ymin: -1.2, ymax: 3.35,
      f: x => Math.sqrt(x),
      witness: ({ eps }) => eps ** 2,
    },
    lipschitz: {
      title: 'Lipschitz continuity',
      initial: { x: .95, y: 1.55 }, bounds: { x: [0, 2], y: [0, 2] },
      xmin: 0, xmax: 2, ymin: -1.55, ymax: 2.58,
      f: x => .6 * Math.abs(x - 1) + .4 * x,
      witness: () => 1,
    },
  };
  return definitions[kind];
}

function drawDefinition(kind,d,state,convention){
  const seq=kind==='sequence',limit=kind==='limit',uniform=kind==='uniform',lip=kind==='lipschitz'
  const pair=uniform||lip
  const {eps,x,y,n}=state
  const center=pair?x:d.center
  const L=pair?d.f(x):d.target
  const witness=d.witness(state)
  const p=seq?n:pair?y:x
  const a=87,b=341,t=42,h=307
  const X=u=>a+(u-d.xmin)*(b-a)/(d.xmax-d.xmin)
  const Y=v=>h-(v-d.ymin)*(h-t)/(d.ymax-d.ymin)
  const axis=Y(0)
  const ink='#f2f1e9',paper='#101010',blue='#89bcff',green='#62d6ac',gold='#ffc179',gray='#99a3ae'
  const line=(x,y,u,v,c,w=1,dash=false)=>`<path d="M${x} ${y}L${u} ${v}" stroke="${c}" stroke-width="${w}" fill="none" ${dash?'stroke-dasharray="3 4"':''}/>`
  const dot=(x,y,r,c,open=false)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${open?paper:c}" stroke="${c}" stroke-width="1.4"/>`
  const area=(x,y,w,h,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" fill-opacity=".08"/>`
  const label=(id,x,y,c=ink,angle=0)=>`<use href="#mj-${id}" color="${c}" transform="translate(${x} ${y}) rotate(${angle})"/>`
  const grip=(key,x,y,col,extra='')=>{
    const [min,max]=d.bounds[key]
    return `<g role="slider" tabindex="0" data-bind="${key}" aria-label="${key==='eps'?'epsilon':key}" aria-orientation="${key==='eps'?'vertical':'horizontal'}" aria-valuemin="${min}" aria-valuemax="${max}" aria-valuenow="${state[key]}"><circle cx="${x}" cy="${y}" r="11" fill="transparent"/>${dot(x,y,5,col,true)}${dot(x,y,1.4,col)}${extra}</g>`
  }
  const end=(left,closed=false)=>closed?(left?'lb':'rb'):convention==='fr'?(left?'rb':'lb'):(left?'lp':'rp')
  const Xp=X(p),Yp=Y(d.f(p)),Y0=Y(L)
  let under='',over='',controls=''
  let curve=''
  const axes=line(a,h,a,t-12,ink,1.2)+line(a-5,axis,b+14,axis,ink,1.2)+
    `<path d="M${a-4} ${t-4}l4 -8 4 8 M${b+6} ${axis-4}l8 4 -8 4" fill="none" stroke="${ink}" stroke-width="1.2"/>`
  if(lip){
    const R=witness*Math.abs(p-center)
    for(const z of [0,d.xmax]){
      const e=witness*Math.abs(z-center)
      under+=`<path d="M${X(center)} ${Y0}L${X(z)} ${Y(L+e)}V${Y(L-e)}Z" fill="${green}" fill-opacity=".09"/>`
      for(const sign of [-1,1])under+=line(X(center),Y0,X(z),Y(L+sign*e),green,1.25,true)
    }
    over+=line(Xp,Y(L-R),Xp,Y(L+R),green,2)+label('K',245,337,green)
  }else{
    const top=Y(L+eps),bottom=Y(L-eps)
    const lo=seq?witness:Math.max(d.xmin,center-witness)
    const hi=seq?d.xmax:Math.min(d.xmax,center+witness)
    const l=X(lo),r=X(hi)
    under+=area(a,top,b-a,bottom-top,blue)+area(l,Math.min(top,axis),r-l,Math.max(bottom,axis)-Math.min(top,axis),green)
    for(const y of [top,bottom])under+=line(a,y,b,y,blue,1,true)
    under+=line(a,Y0,b,Y0,gray,1,true)
    const ref=seq||limit?'L':uniform?'fx':'fc'
    // Keep distinct labels legible even when the interval is narrow.
    const gap=Math.max(21,Y0-top)
    over+=line(a,top,a,bottom,blue,2.4)+label(end(true),a,bottom,blue,-90)+label(end(false),a,top,blue,-90)
    for(const [id,y,z] of [[ref+'plus',Y0-gap,top],[ref,Y0,Y0],[ref+'minus',Y0+gap,bottom]]){
      if(Math.abs(y-z)>1)over+=line(a-14,y,a-5,z,blue,.8)
      over+=label(id,a-17,y,id===ref?ink:blue)
    }
    over+=line(b,top,b,bottom,blue,1.4)+line(b-5,Y0,b+5,Y0,blue,1.4)+line(b-6,bottom,b+6,bottom,blue,1.5)
    controls+=grip('eps',b,top,blue,label('epsilon',a-40,Math.max(14,Y0-gap-25),blue))
    over+=`<g data-interval="${convention}" data-witness="${witness}">`
    over+=line(l,axis,r,axis,green,2.6)
    if(seq){
      over+=dot(l,axis,3,green)+label('N',l,axis+22,green)
      if(l!==Xp)under+=line(l,axis,l,top,green,1,true)
    }else{
      const leftClosed=lo>center-witness+1e-12,rightClosed=hi<center+witness-1e-12
      for(const [pos,isLeft,closed] of [[l,true,leftClosed],[r,false,rightClosed]]){
        over+=label(end(isLeft,closed),pos,axis,green)
        under+=line(pos,axis,pos,top,green,1,true)
      }
      over+=label('delta',(l+r)/2,axis+41,green)
      if(!uniform){
        over+=label('c',X(center),axis+19)
        over+=dot(X(center),axis,3.2,green,limit)
      }
    }
    over+='</g>'
  }
  if(seq){
    for(let i=1;i<=d.xmax;i++)curve+=dot(X(i),Y(d.f(i)),2.1,i>=witness?green:ink)
  }else{
    const pts=Array.from({length:161},(_,i)=>d.xmax*(uniform?(i/160)**2:i/160))
    curve=`<path d="M${pts.map(z=>X(z)+' '+Y(d.f(z))).join('L')}" stroke="${ink}" stroke-width="1.9" fill="none"/>`
    if(!pair){
      under+=line(X(center),axis,X(center),Y0,gray,1,true)
      curve+=dot(X(center),Y0,4.2,ink,limit)
    }
  }
  if(pair){
    under+=line(X(center),axis,X(center),Y0,blue,1,true)
    controls+=grip('x',X(x),Y0,blue,label('x',X(x)+(x<d.xmax*.13?13:-16),Y0-21,blue))
  }
  under+=line(Xp,axis,Xp,Yp,gold,1,true)
  const hole=limit&&p===center
  const key=seq?'n':pair?'y':'x'
  const onAxis=pair||hole
  const gripY=onAxis?axis:Yp
  if(pair)curve+=dot(Xp,Yp,3,gold)
  const leftward=!seq&&!onAxis&&(limit||p>=center)
  const labelX=Xp+(leftward||pair&&Xp>b-33?-18:18)
  const labelY=seq?(Yp<Y0||Yp>axis-26?Yp-17:Yp+19):onAxis?axis-24:Yp-15
  controls+=grip(key,Xp,gripY,gold,label(key,labelX,labelY,gold))
  return `<g clip-path="url(#plot)">${under}${curve}</g>${axes}${over}${controls}`
}
function bindDefinition(svg, kind, create, draw, convention) {
  const definition = create(kind);
  const state = { ...definition.initial };
  const content = svg.querySelector('[data-definition-content]');
  window.addEventListener('message', event => {
    if (event.source !== window.parent || !['fr','us'].includes(event.data?.interval)) return;
    if (event.data.interval === convention) return;
    convention = event.data.interval;
    content.innerHTML = draw(kind, definition, state, convention);
  });
  let active;
  function set(key, value, restoreFocus = false) {
    const [min, max] = definition.bounds[key];
    const bounded = Math.min(max, Math.max(min, value));
    state[key] = key === 'n' ? Math.round(bounded) : Math.round(bounded * 1000) / 1000;
    content.innerHTML = draw(kind, definition, state, convention);
    if (restoreFocus) content.querySelector(`[data-bind="${key}"]`).focus({ preventScroll: true });
  }
  function move(event) {
    const pt = svg.createSVGPoint();
    pt.x = event.clientX;
    pt.y = event.clientY;
    const local = pt.matrixTransform(svg.getScreenCTM().inverse());
    if (active.key === 'eps') {
      const y = definition.ymin + (307 - local.y) / (307 - 42) * (definition.ymax - definition.ymin);
      const center = kind === 'uniform' ? definition.f(state.x) : definition.target;
      set(active.key, Math.abs(y - center));
    } else {
      set(active.key, definition.xmin + (local.x - 87) / (341 - 87) * (definition.xmax - definition.xmin));
    }
  }
  svg.addEventListener('pointerdown', event => {
    const handle = event.target.closest('[data-bind]');
    if (!handle || active || event.button !== 0) return;
    active = { key: handle.dataset.bind, id: event.pointerId };
    svg.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  svg.addEventListener('pointermove', event => {
    if (event.pointerId === active?.id) move(event);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    svg.addEventListener(type, event => {
      if (event.pointerId === active?.id) active = undefined;
    });
  }
  svg.addEventListener('keydown', event => {
    const key = event.target.closest('[data-bind]')?.dataset.bind;
    if (!key) return;
    const [min, max] = definition.bounds[key];
    const step = key === 'n' ? 1 : .01;
    const values = { ArrowRight: state[key] + step, ArrowUp: state[key] + step, ArrowLeft: state[key] - step, ArrowDown: state[key] - step, Home: min, End: max };
    if (!Object.hasOwn(values, event.key)) return;
    event.preventDefault();
    set(key, values[event.key], true);
  });
}

function renderDefinition(kind,convention,glyphs,create,draw,bind){
  const d=create(kind)
  const script=`(${bind})(document.currentScript.ownerSVGElement,"${kind}",${create},${draw},"${convention}")`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 362" aria-label="${d.title}" style="background:#101010;touch-action:none">
  <title>${d.title}</title>
  <desc>Drag a universal variable or use its arrow keys. The existential witness is computed.</desc>
  <style>.grip:focus-visible circle:first-child{stroke:#fff}</style>
  <defs><clipPath id="plot"><rect x="83" y="38" width="262" height="273"/></clipPath>${glyphs}</defs>
  <g data-definition-content="">${draw(kind,d,d.initial,convention)}</g>
  <script><![CDATA[${script}]]></script></svg>`
}

const {renderMath}=require('../engine/src/mathjax.js')
const symbols={
  x:'\\forall x',y:'\\forall y',n:'\\forall n',epsilon:'\\forall\\varepsilon>0',
  c:'c',delta:'\\exists\\delta>0',N:'\\exists N',K:'\\exists K=1',
  lb:'[',rb:']',lp:'(',rp:')'
}
for(const [id,tex] of Object.entries({L:'L',fc:'f(c)',fx:'f(x)'})){
  symbols[id]=tex
  symbols[id+'plus']=tex+'+\\varepsilon'
  symbols[id+'minus']=tex+'-\\varepsilon'
}
const glyphs=Object.entries(symbols).map(([id,tex])=>{
 const m=renderMath(tex),size=['lb','rb','lp','rp'].includes(id)?19:16
 const w=m.width*size
 const x=/^(L|fc|fx)/.test(id)?-w:-w/2
 const body=m.svg.slice(m.svg.indexOf('>')+1,-6)
 return `<g id="mj-${id}" data-tex="${tex}" transform="translate(${x} ${(m.height-m.depth)*size/2}) scale(${size/1000})">${body}</g>`
}).join('')
function definitions(convention='fr'){
 if(!['fr','us'].includes(convention))throw RangeError('Expected fr or us')
 return ['sequence','limit','continuity','uniform','lipschitz'].map(kind=>{
  const source=`const kind="${kind}", convention="${convention}";\n${createDefinition}\n${drawDefinition}\n${bindDefinition}\n${renderDefinition}\nconst glyphs=${JSON.stringify(glyphs)};\nrenderDefinition(kind,convention,glyphs,createDefinition,drawDefinition,bindDefinition)`
  return {title:createDefinition(kind).title,source,svg:renderDefinition(kind,convention,glyphs,createDefinition,drawDefinition,bindDefinition)}
 })
}
module.exports=Object.assign(definitions(),{createDefinition,definitions})
