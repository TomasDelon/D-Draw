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
      // |x² − 1| ≤ |x − 1|(2 + |x − 1|). Solve δ(2 + δ) = ε.
      witness: ({ eps }) => eps / (1 + Math.sqrt(1 + eps)),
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
  const ink='#f2f1e9',paper='#101010',blue='#91b9e2',green='#70bea9',gold='#e4b780',gray='#99a3ae'
  const line=(x,y,u,v,c,w=1,dash=false)=>`<path d="M${x} ${y}L${u} ${v}" stroke="${c}" stroke-width="${w}" fill="none" ${dash?'stroke-dasharray="2.5 4"':''}/>`
  const dot=(x,y,r,c,open=false)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${open?paper:c}" stroke="${c}" stroke-width="1.15"/>`
  const area=(x,y,w,h,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" fill-opacity=".055"/>`
  const label=(id,x,y,c=ink,angle=0)=>`<use href="#mj-${id}" color="${c}" transform="translate(${x} ${y}) rotate(${angle})"/>`
  const weight=1.8
  const slider=(key,body)=>{
    const [min,max]=d.bounds[key]
    const range=key==='eps'
    return `<g class="${range?'interval':'point'}-grip" role="slider" tabindex="0" data-bind="${key}" aria-label="${range?'epsilon':key}" aria-orientation="${range?'vertical':'horizontal'}" aria-valuemin="${min}" aria-valuemax="${max}" aria-valuenow="${state[key]}">${body}</g>`
  }
  const grip=(key,x,y,col,extra='',missing=false)=>slider(key,
    `<circle cx="${x}" cy="${y}" r="12" fill="transparent"/>`+
    `<circle data-ring="" cx="${x}" cy="${y}" r="4.1" fill="none" stroke="${col}" stroke-width=".85" stroke-opacity="0"/>`+
    (missing?'':dot(x,y,1.65,col))+extra)
  const lock=path=>`<path data-locked="" d="${path}" fill="none" stroke="transparent" stroke-width="12" pointer-events="stroke"/>`
  const resize=(top,bottom)=>{
    const edge=(name,z)=>`<rect data-edge="${name}" x="${a-10}" y="${z-9}" width="${b-a+12}" height="18" fill="transparent"/>`
    return slider('eps',edge('upper',top)+edge('lower',bottom)+
      `<rect data-edge="axis" x="${a-10}" y="${top}" width="20" height="${bottom-top}" fill="transparent"/>`+
      `<path class="cue" d="M${a} ${top}H${b}M${a} ${bottom}H${b}" stroke="${blue}" fill="none" pointer-events="none"/>`)
  }
  const end=(left,closed=false)=>closed?(left?'lb':'rb'):convention==='fr'?(left?'rb':'lb'):(left?'lp':'rp')
  const Xp=X(p),Yp=Y(d.f(p)),Y0=Y(L)
  let under='',over='',controls=''
  // Keep the ordinate exact. Move only the label horizontally when rows approach.
  const imageLabel=(id,height,color,rows=[])=>{
    let offset=0
    for(const [row,width] of rows){
      const separation=Math.abs(row-height)
      const u=Math.max(0,Math.min(1,(32-separation)/14))
      offset=Math.max(offset,(width+6)*u*u*(3-2*u))
    }
    return label(id,a-17-offset,height,color)
  }
  const rows=[]
  let curve='',caps=''
  const axes=line(a,h,a,t-12,ink,1.2)+line(a-5,axis,b+14,axis,ink,1.2)+
    `<path d="M${a-4} ${t-4}l4 -8 4 8 M${b+6} ${axis-4}l8 4 -8 4" fill="none" stroke="${ink}" stroke-width="1.2"/>`
  if(lip){
    rows.push([Y0,29])
    over+=imageLabel('fx',Y0,blue)
    under+=line(a,Y0,X(x),Y0,blue,.9,true)
    const R=witness*Math.abs(p-center)
    for(const z of [0,d.xmax]){
      const e=witness*Math.abs(z-center)
      under+=`<path d="M${X(center)} ${Y0}L${X(z)} ${Y(L+e)}V${Y(L-e)}Z" fill="${green}" fill-opacity=".09"/>`
      for(const sign of [-1,1])under+=line(X(center),Y0,X(z),Y(L+sign*e),green,1.25,true)
    }
    over+=`<g data-locked="">${line(Xp,Y(L-R),Xp,Y(L+R),green,2)}${label('K',X(1.7),Y(L+witness*Math.abs(1.7-center))-13,green)}</g>`
    controls+=lock(`M${Xp} ${Y(L-R)}V${Y(L+R)}`)
  }else{
    const top=Y(L+eps),bottom=Y(L-eps)
    const lo=seq?witness:Math.max(d.xmin,center-witness)
    const hi=seq?d.xmax:Math.min(d.xmax,center+witness)
    const l=X(lo),r=X(hi)
    under+=area(a,top,b-a,bottom-top,blue)+area(l,Math.min(top,axis),r-l,Math.max(bottom,axis)-Math.min(top,axis),green)
    for(const y of [top,bottom])under+=line(a,y,b,y,blue,.83,true)
    under+=line(a,Y0,b,Y0,gray,1,true)
    const ref=seq||limit?'L':uniform?'fx':'fc'
    // Keep distinct labels legible even when the interval is narrow.
    const gap=Math.max(21,Y0-top)
    over+=line(a,top,a,bottom,blue,weight)+label(end(true),a,bottom,blue,-90)+label(end(false),a,top,blue,-90)
    for(const [id,y,z] of [[ref+'plus',Y0-gap,top],[ref,Y0,Y0],[ref+'minus',Y0+gap,bottom]]){
      if(Math.abs(y-z)>1)over+=line(a-14,y,a-5,z,blue,.8)
      rows.push([y,(ref==='L'?7:29)+(id===ref?0:26)])
      over+=label(id,a-17,y,id===ref?(uniform?blue:ink):blue)
    }
    controls+=resize(top,bottom)
    over+=`<g data-interval="${convention}" data-witness="${witness}">`
    over+=line(l,axis,r,axis,green,weight)
    controls+=lock(`M${l} ${axis}H${r}`)
    if(seq){
      over+=dot(l,axis,1.85,green)+label('N',l,axis+37,green)
      if(l!==Xp)under+=line(l,axis,l,top,green,1,true)
    }else{
      const leftClosed=lo>center-witness+1e-12,rightClosed=hi<center+witness-1e-12
      const spread=Math.max(24,(r-l)/2)
      const mid=Math.min(b+14-spread,Math.max(a-12+spread,(l+r)/2))
      for(const [pos,isLeft,closed] of [[l,true,leftClosed],[r,false,rightClosed]]){
        over+=label(end(isLeft,closed),pos,axis,green)
        under+=line(pos,axis,pos,top,green,.85,true)
        const id=closed?(isLeft?'zero':'four'):(uniform?'x':'c')+(isLeft?'Lo':'Hi')
        const tx=mid+(isLeft?-spread:spread)
        if(Math.abs(tx-pos)>1)over+=line(pos,axis+6,tx,axis+27,green,.65,true)
        over+=label(id,tx,axis+37,green)
        // At small tolerances a broad point target can cover a locked cap.
        const clearance=Math.min(Math.abs(pos-Xp),pair?Math.abs(pos-X(x)):Infinity)
        if(clearance>3)caps+=`<rect data-locked="" x="${pos-3}" y="${axis-7}" width="6" height="14" fill="transparent"/>`
      }
      if(!uniform){
        over+=label('c',X(center),axis+19)
        over+=dot(X(center),axis,1.9,green,limit)
      }
    }
    over+='</g>'
  }
  if(seq){
    for(let i=1;i<=d.xmax;i++)curve+=dot(X(i),Y(d.f(i)),2.1,i===p?gold:i>=witness?green:ink)
  }else{
    const pts=Array.from({length:161},(_,i)=>d.xmax*(uniform?(i/160)**2:i/160))
    curve=`<path d="M${pts.map(z=>X(z)+' '+Y(d.f(z))).join('L')}" stroke="${ink}" stroke-width="1.6" fill="none"/>`
    if(!pair){
      under+=line(X(center),axis,X(center),Y0,gray,1,true)
      curve+=dot(X(center),Y0,limit?2.4:2.05,ink,limit)
    }
  }
  if(pair){
    under+=line(X(center),axis,X(center),Y0,blue,1,true)
    curve+=dot(X(x),Y0,1.8,blue)
    controls+=grip('x',X(x),axis,blue,label('x',X(x),axis+17,blue))
  }
  const hole=limit&&p===center
  if(!hole){
    under+=line(Xp,axis,Xp,Yp,gold,1,true)+line(a,Yp,Xp,Yp,gold,.9,true)
    over+=imageLabel(seq?'un':pair?'fy':'fx',Yp,gold,rows)
    over+=line(a-3,Yp,a+3,Yp,gold,1.35)
    if(!seq&&(pair||p!==center))curve+=dot(Xp,Yp,1.8,gold)
  }
  const key=seq?'n':pair?'y':'x'
  // Separate coincident labels continuously without shifting the actual points.
  const shift=seq?0:16*Math.exp(-Math.pow((Xp-X(center))/11,2))
  controls+=grip(key,Xp,axis,gold,label(key,Xp,axis+16+shift,gold),hole)
  return `<g clip-path="url(#plot)">${under}${curve}</g>${axes}${over}${controls}${caps}`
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
  function coords(event) {
    const pt = svg.createSVGPoint();
    pt.x = event.clientX;
    pt.y = event.clientY;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  }
  function move(event) {
    const local=coords(event);
    if (active.key === 'eps') {
      const change=(active.y-local.y)*(definition.ymax-definition.ymin)/(307-42);
      set('eps',active.start+change*active.sign);
    } else {
      set(active.key, active.start + (local.x - active.x) / (341 - 87) * (definition.xmax - definition.xmin));
    }
  }
  svg.addEventListener('pointerdown', event => {
    const handle = event.target.closest('[data-bind]');
    if (!handle || active || event.button !== 0) return;
    active = { key: handle.dataset.bind, id: event.pointerId, x:coords(event).x, start:state[handle.dataset.bind] };
    if(active.key==='eps'){
      const y=coords(event).y;
      const center=kind==='uniform'?definition.f(state.x):definition.target;
      const mid=307-(center-definition.ymin)*265/(definition.ymax-definition.ymin);
      Object.assign(active,{y,start:state.eps,sign:y<=mid?1:-1});
    }
    svg.dataset.drag=active.key;
    svg.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  svg.addEventListener('pointermove', event => {
    if (event.pointerId === active?.id) move(event);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    svg.addEventListener(type, event => {
      if (event.pointerId === active?.id) {active = undefined;delete svg.dataset.drag;}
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
  const cursor=encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="26" height="26"><path d="M2 2v17l5-5h8Z" fill="white" stroke="black"/><path d="M14 16v-4a4 4 0 0 1 8 0v4" stroke="white" stroke-width="2" fill="none"/><rect x="11" y="14" width="14" height="11" rx="2" fill="#e4b780" stroke="black"/><path stroke="black" stroke-width="2" d="M18 18v4"/></svg>')
  const script=`(${bind})(document.currentScript.ownerSVGElement,"${kind}",${create},${draw},"${convention}")`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-26 0 398 362" aria-label="${d.title}" style="background:#101010;touch-action:none">
  <title>${d.title}</title>
  <desc>Drag a universal variable or use its arrow keys. The existential witness is computed.</desc>
  <style>
    [data-bind]{outline:none}
    .point-grip{cursor:grab}
    .interval-grip,svg[data-drag="eps"]{cursor:ns-resize}
    .cue{opacity:0;transition:opacity .12s}
    .interval-grip:focus-visible .cue,svg:not([data-drag]) .interval-grip:hover .cue,svg[data-drag="eps"] .cue{opacity:.52}
    [data-locked],[data-interval]{cursor:url("data:image/svg+xml,${cursor}") 2 2,not-allowed}
    @media (hover:hover){svg:not([data-drag]):hover [data-ring]{stroke-opacity:.55}}
    svg:not([data-drag]) .point-grip:is(:focus-visible,:hover) [data-ring],
    svg[data-drag="x"] [data-bind="x"] [data-ring],svg[data-drag="n"] [data-bind="n"] [data-ring],
    svg[data-drag="y"] [data-bind="y"] [data-ring]{stroke-opacity:1}
  </style>
  <defs><clipPath id="plot"><rect x="83" y="38" width="262" height="273"/></clipPath>${glyphs}</defs>
  <g data-definition-content="">${draw(kind,d,d.initial,convention)}</g>
  <script><![CDATA[${script}]]></script></svg>`
}

const {renderMath}=require('../engine/src/mathjax.js')
const symbols={
  x:'x',y:'y',n:'n',c:'c',N:'N',K:'K',zero:'0',four:'4',
  cLo:'c-\\delta',cHi:'c+\\delta',xLo:'x-\\delta',xHi:'x+\\delta',
  un:'u_n',fy:'f(y)',lb:'[',rb:']',lp:'(',rp:')'
}
for(const [id,tex] of Object.entries({L:'\\ell',fc:'f(c)',fx:'f(x)'})){
  symbols[id]=tex
  symbols[id+'plus']=tex+'+\\varepsilon'
  symbols[id+'minus']=tex+'-\\varepsilon'
}
const glyphs=Object.entries(symbols).map(([id,tex])=>{
 const m=renderMath(tex),cap=['lb','rb','lp','rp'].includes(id)
 const size=cap?11:15
 const w=m.width*size
 const x=/^(L|fc|fx|fy|un)/.test(id)?-w:-w/2
 let body=m.svg.slice(m.svg.indexOf('>')+1,-6)
 // The TeX font's square stems are 40 units wide and the curved ones 73.
 // Match the stroke of the interval itself at the cap's actual scale.
 if(cap){
   // Extend just the serifs so the opening remains legible at thumbnail size.
   if(id==='lb')body=body.replaceAll('H255','H450')
   if(id==='rb')body=body.replace('M22 ','M-173 ').replaceAll('H22','H-173')
   const stem=id.endsWith('b')?40:73
   const outline=1.8*1000/size-stem
   body=body.replace('stroke-width="0"',`stroke-width="${outline}" stroke-linejoin="round"`)
 }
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
