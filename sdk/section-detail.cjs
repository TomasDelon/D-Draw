// A diagonal view keeps the cutting square oblique. The fixed normal
// component gives the section ellipse a minor/major axis ratio of 0.55.
function choose(spec){
 const [x,y,z]=spec.normal,[a,b,c]=spec.axis;
 const tangent=[y*c-z*b,z*a-x*c,x*b-y*a];
 const lateral=Math.sqrt(1-.55**2);
 const eye=spec.normal.map((n,i)=>.55*n+lateral*(.8*tangent[i]+.6*spec.axis[i]));
 spec.az=Math.atan2(eye[1],eye[0]);
 spec.el=Math.asin(Math.max(-1,Math.min(1,eye[2])));
}
// Serialized alongside the existing renderer for standalone interactive SVGs.
function decorate(base){
 return function(spec,theme,draw,stable){
  const view=base(spec,theme,draw,stable);
  const ink=theme==='dark'?'#ededed':'#202020';
  const gold=theme==='dark'?'#efae61':'#a85b10';
  const f=x=>+x.toFixed(4);
  function number(letter,value){
   const rounded=+value.toFixed(3);
   return letter+(value===rounded?' = ':' ≈ ')+String(rounded).replace('-','−');
  }
  function text(x,y,value){
   return '<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="'+ink+'" font-size="18" font-family="Cambria Math,STIX Two Math,serif" font-style="italic">'+value+'</text>';
  }
  return {...view,width:spec.detail?960:view.width,views(state,o){
   let svg=view.views(state,o);
   if(spec.measure){
    svg+=text(view.center,339,number('h',o.height));
    if(o.type!=='empty')svg+=text(view.flat,339,number('r',o.radius));
   }
   if(!spec.detail||o.type!=='circle')return svg;
   const zoom=state.detailZoom??spec.detail,r=o.radius*view.unitScale,x=view.flat+r;
   // Same world-space rim in both views. The detail is a local crop
   // centered on its rightmost point. No defs, IDs or global selectors.
   const half=92/zoom;
   return svg+'<g data-detail="'+zoom+'" stroke="'+gold+'" fill="none">'+
    '<path d="M'+f(x)+' 180l16 -28H731" stroke-width=".8" opacity=".65"/>'+
    '<circle cx="'+f(x)+'" cy="180" r="3" fill="'+gold+'"/>'+
    '<svg x="732" y="88" width="184" height="184" overflow="hidden" viewBox="'+[f(r-half),f(-half),f(2*half),f(2*half)].join(' ')+'">'+
    '<rect x="'+f(r-half)+'" y="'+f(-half)+'" width="'+f(2*half)+'" height="'+f(2*half)+'" stroke="none" fill="transparent"/>'+
    '<circle r="'+f(r)+'" stroke-width="'+f(2/zoom)+'"/>'+
    '<path d="M'+f(r)+' '+f(-half)+'V'+f(half)+'" stroke="'+ink+'" stroke-dasharray="'+f(4/zoom)+'" opacity=".6" stroke-width="'+f(1/zoom)+'"/>'+
    '<circle cx="'+f(r)+'" r="'+f(3/zoom)+'" fill="'+gold+'"/></svg>'+
    '<rect x="732" y="88" width="184" height="184" stroke="'+ink+'" opacity=".4" stroke-width=".8"/>'+
    '</g>'+text(824,302,+zoom.toFixed(2)+'×');
  }};
 };
}
function controls(root,state,initial,schedule,allowZoom){
 root.addEventListener('wheel',e=>{
  if(!allowZoom||!e.target.closest('[data-detail]'))return;
  e.preventDefault();e.stopImmediatePropagation();
  state.detailZoom=Math.max(1.5,Math.min(12,state.detailZoom*Math.exp(-e.deltaY*.0015)));
  schedule();
 },{capture:true,passive:false});
}
// Serialize only when a unit has been requested. The unit annotates the
// authored lengths and never rescales or rounds the actual construction.
function measured(base){
 return function(spec,theme,draw,stable){
  const view=base(spec,theme,draw,stable);
  const {name,digits}=spec.units;
  function length(x,symbol,value){
   const rounded=Number(value.toFixed(digits));
   const text=rounded.toFixed(digits).replace('-','−');
   const relation=value===rounded?' = ':' ≈ ';
   return '<text x="'+x+'" y="339" text-anchor="middle" fill="'+(theme==='dark'?'#ededed':'#202020')+
    '" font-family="Cambria Math,STIX Two Math,serif" font-size="18" style="font-variant-numeric:tabular-nums">'+
    symbol+relation+text+' <tspan font-style="normal">'+name+'</tspan></text>';
  }
  return {...view,views(state,o){
   return view.views(state,o)+length(view.center,'h',o.height)+(o.type==='empty'?'':length(view.flat,'r',o.radius));
  }};
 };
}
module.exports={decorate,controls,choose,measured};
