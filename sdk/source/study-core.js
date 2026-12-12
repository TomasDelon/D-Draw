const lightColors={ink:'#223238',paper:'#fcfcfc',muted:'#647478',light:'#d9e2e1',blue:'#346ea5',green:'#1c7969',gold:'#bd7431',red:'#b34f42',purple:'#7959a1',none:'none'};
const darkColors={ink:'#e3e9e7',paper:'#101010',muted:'#a2b3b4',light:'#344247',blue:'#82b7e5',green:'#73c6af',gold:'#e4ae72',red:'#e78d80',purple:'#b8a0e3',none:'none'};
const design=typeof designProfile==='undefined'?null:designProfile;
const aliases={primary:'blue',secondary:'green',tertiary:'gold',quaternary:'purple',warning:'red',grid:'light'};
// Prepare both palettes once. A live theme switch must update legacy and
// semantic color names together, even with a single-theme profile override.
if(design)for(const [theme,palette] of [['light',lightColors],['dark',darkColors]]){
 Object.assign(palette,design.palette[theme]);
 for(const [role,key] of Object.entries(aliases))palette[key]=palette[role];
}
const colors={...lightColors};
const color=v=>colors[v]||colors[aliases[v]]||v, clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),f=(v,d=2)=>{const s=Number(v).toFixed(d);return (+s===0?s.replace(/^-/,''):s).replace('-','−')};
function dist(p,q){return Math.hypot(p[0]-q[0],p[1]-q[1])}
function lineDistance([x,y],[a,b],[c,d]){
 const u=c-a,v=d-b,t=clamp(((x-a)*u+(y-b)*v)/(u*u+v*v||1),0,1);
 return Math.hypot(x-a-t*u,y-b-t*v);
}
// Pure scene descriptors: used by compiler and runtime.
function studyNode(tag,attrs,c='ink',o={},text,z=1){
 const isText=tag==='text';
 return {tag,attrs:{...attrs,stroke:isText?'none':color(c),fill:color(isText?c:o.fill||'none'),
    'fill-opacity':o.fillOpacity,opacity:o.opacity,'stroke-width':(o.w??1.9)*(design?.geometry.strokeScale??1)/z**.72,'stroke-dasharray':design&&o.dash?o.dash.split(/\s+/).map(v=>Number(v)*design.geometry.dashScale).join(' '):o.dash,
    'stroke-linecap':'round','stroke-linejoin':'round','data-link':o.key},text,structure:!o.key};
}
function studyPrimitives(z,draw,{link,formula,snap,handle,target}){
 return {zoom:z,clamp,f,
   line:([x1,y1],[x2,y2],c,o)=>draw('line',{x1,y1,x2,y2},c,o),
   circle:([cx,cy],r,c,o)=>draw('circle',{cx,cy,r},c,o),
   dot:([cx,cy],c='ink',o={})=>draw('circle',{cx,cy,r:(o.r??4)*(design?.geometry.pointScale??1)/z**.72},'none',{...o,fill:c}),
   poly:(pts,c,o={})=>draw(o.closed?'polygon':'polyline',{points:pts.map(q=>q.join(',')).join(' ')},c,o),
   path:(d,c,o)=>draw('path',{d},c,o),
   text:([x,y],str,c,o={})=>draw('text',{x:0,y:0,transform:'translate('+x+' '+y+')','font-size':(o.size||17)*(design?.typography.scale??1)/z**.65,'text-anchor':o.anchor||'middle','dominant-baseline':'central','font-style':o.italic?'italic':'normal','font-family':(o.italic?design?.fonts.math:design?.fonts.text)??'Georgia, serif','data-label-anchor':Array.isArray(o.follow)?o.follow.join(' '):null,'data-label-id':o.id,'data-md-caption':o.caption?'':null,'data-label-fixed':o.fixed?'':null},c,o,str),
   link,formula,
   snap,handle,target
 };
}
function captureStudy(demo,p=demo.initial,z=1){
 const nodes=[],rows=[];
 const draw=(...args)=>{const [tag,attrs,c,o,text]=args;nodes.push(studyNode(tag,attrs,c,o,text,z))};
 const g=studyPrimitives(z,draw,{link(){},formula:(...terms)=>rows.push(terms),snap:v=>v,handle(){},target(){}});
 demo.staticDraw?.(g,p);demo.draw(p,g);return {nodes,rows};
}
