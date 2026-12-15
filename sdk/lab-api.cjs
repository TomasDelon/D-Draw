// Serialized with the selected construction. Only bounded arithmetic is accepted.
module.exports=function tools(theme,palette={},scale=1,font=1,annotations="details"){
 const dark=theme==='dark';
 const {primary:blue,secondary:teal,tertiary:gold,quaternary:purple,warning:red,ink,muted,paper:bg}={
  ...dark?{primary:'#82b7e5',secondary:'#73c6af',tertiary:'#e4ae72',quaternary:'#b8a0e3',warning:'#e78d80',ink:'#e3e9e7',muted:'#a2b3b4',paper:'#101010'}:
  {primary:'#286bad',secondary:'#117d70',tertiary:'#b55d11',quaternary:'#7851a7',warning:'#b83d30',ink:'#23333c',muted:'#697b83',paper:'#fbfbfb'},...palette};
 function args(s){
  const out=[];let d=0,i=0;
  for(let k=0;k<s.length;k++){
   if(s[k]==='(')d++;
   if(s[k]===')'&&--d<0)throw TypeError('Unexpected )');
   if(!d&&s[k]===','){out.push(s.slice(i,k).trim());i=k+1}
  }
  if(d)throw TypeError('Missing )');
  return out.concat(s.slice(i).trim());
 }
 function expr(source,variables=['x'],watch){
  const ts=source.match(/\d+\.?\d*|\.\d+|[A-Za-z_]\w*|\S/g)||[];
  if(ts.length>96)throw RangeError('Expression exceeds 96 tokens');
  let i=0;
  function read(min=0){
   const t=ts[i++],index=variables.indexOf(t);
   let a;
   if(t==='-'||t==='+'){const f=read(3);a=t==='-'?v=>-f(v):f}
   else if(index>=0)a=v=>v[index];
   else if(t==='pi'||t==='e')a=()=>t==='pi'?Math.PI:Math.E;
   else if(Number.isFinite(Number(t))){a=()=>+t;a.constant=+t}
   else if(t==='sinc'){if(ts[i++]!=='(')throw TypeError('Expected ( after sinc');const inner=read();if(ts[i++]!==')')throw TypeError('Missing )');a=v=>{const x=inner(v);return x===0?1:Math.sin(x)/x}}
   else if(t==='('||['sin','cos','tan','asin','acos','atan','sinh','cosh','exp','log','sqrt','abs'].includes(t)){
    if(t!=='('&&ts[i++]!=='(')throw TypeError('Expected ( after '+t);
    const inner=read();
    if(ts[i++]!==')')throw TypeError('Missing )');
    a=t==='('?inner:v=>Math[t](inner(v));
    if(t==='abs')a.factors=inner.factors||[inner];
    if(watch&&t==='tan')watch.push((...v)=>Math.cos(inner(v)));
   }else throw TypeError('Unknown term '+(t??'at end of expression'));
   while(i<ts.length){
    const op=ts[i],rank=op==='^'?3:op==='*'||op==='/'?2:op==='+'||op==='-'?1:0;
    if(!rank||rank<min)break;
    i++;
    const l=a,r=read(rank+(op==='^'?0:1));
    // Even powers and products can hide a zero from endpoint sign tests.
    if(watch&&op==='/')for(const factor of r.factors||[r])watch.push((...v)=>factor(v));
    a=v=>{const x=l(v),y=r(v);return op==='+'?x+y:op==='-'?x-y:op==='*'?x*y:op==='/'?x/y:x**y};
    if(op==='^'&&r.constant>0)a.factors=l.factors||[l];
    if(op==='*')a.factors=[...l.factors||[l],...r.factors||[r]];
   }
   return a;
  }
  const f=read();
  if(i!==ts.length)throw TypeError('Unexpected '+ts[i]+' (use * to multiply)');
  return (...v)=>f(v);
 }
 // Locate a denominator zero along a sampled segment, including a tangential zero.
 // This is a bounded numerical probe, not a proof that arbitrary expressions are continuous.
 function zeroBetween(f,a,b){
  const left=f(a),right=f(b),middle=f((a+b)/2);
  if(![left,right,middle].every(Number.isFinite))return (a+b)/2;
  if(left===0)return a;
  if(right===0)return b;
  if(Math.sign(left)!==Math.sign(right)){
   let l=a,r=b;for(let i=0;i<48;i++){const m=(l+r)/2;if(Math.sign(f(m))===Math.sign(left))l=m;else r=m}return (l+r)/2;
  }
  const curvature=Math.abs(left)-2*Math.abs(middle)+Math.abs(right);
  const vertex=curvature>0 ? .5+(Math.abs(left)-Math.abs(right))/(4*curvature) : -1;
  if(!(vertex>0&&vertex<1))return null;
  let l=a,r=b;
  for(let i=0;i<48;i++){const x=l+(r-l)/3,y=r-(r-l)/3;if(Math.abs(f(x))<Math.abs(f(y)))r=y;else l=x}
  const x=(l+r)/2,scale=Math.max(Math.abs(left),Math.abs(right));
  return Math.abs(f(x))<=scale*1e-12?x:null;
 }
 const n=x=>{if(!Number.isFinite(x))throw RangeError('Non-finite coordinate');return Math.round(Math.round(x*1e7)/1e5)/100};
 const style=(c,w,f,d)=>' fill="'+f+'" stroke="'+c+'" stroke-width="'+n(w*scale)+'"'+(d?' stroke-dasharray="'+d+'"':'');
 const path=(p,c=ink,w=1.5,f='none',d='')=>p.length?'<path d="M'+p.map(([x,y])=>n(x)+' '+n(y)).join('L')+'"'+style(c,w,f,d)+'/>':'';
 const line=(x,y,X,Y,c,w,d)=>path([[x,y],[X,Y]],c,w,'none',d);
 const circle=(x,y,r,c=ink,w=1.5,f='none')=>'<circle cx="'+n(x)+'" cy="'+n(y)+'" r="'+n(r)+'"'+style(c,w,f)+'/>'
 const dot=(x,y,c=ink,r=3)=>circle(x,y,r,'none',0,c);
 function arrow(x,y,X,Y,c=ink,w=1.5){
  const a=Math.atan2(Y-y,X-x),h=Math.min(6+w,Math.hypot(X-x,Y-y)*.38);
  if(!h)return '';
  const end=b=>[X-h*Math.cos(a+b),Y-h*Math.sin(a+b)];
  return line(x,y,...end(0),c,w)+path([end(-.39),[X,Y],end(.39),end(-.39)],c,.55,c);
 }
 const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 function label(x,y,text,c=ink){
  if(annotations==='quiet'||annotations==='symbols'&&!/^(?:A?e[₁₂]|[A-Za-zα-ωθτ](?:_\d+)?)$/.test(text))return '';
  text=String(text).replace(/\s*·\s*/g,'    ');
  const s=esc(text).replace(/_([a-zA-Z0-9]+)/g,'<tspan dy="4" font-size="70%">$1</tspan>');
  const glyph=(v,dy,size)=>'<text x="'+n(x)+'" y="'+n(y+dy*font)+'" text-anchor="middle" fill="'+c+'" font-family="Cambria Math,STIX Two Math,serif" font-style="italic" font-size="'+n(size*font)+'">'+v+'</text>';
  const frac=/^[a-zA-Z0-9]{1,6}\/[a-zA-Z0-9]{1,6}$/.test(text)?esc(text).split('/'):[];
  if(frac.length!==2)return glyph(s,5,17);
  const w=Math.max(...frac.map(v=>v.length))*4.3*font;
  return glyph(frac[0],-3,13)+line(x-w,y,x+w,y,c,.85)+glyph(frac[1],12,13);
 }
 return {annotations,ink,muted,blue,gold,teal,purple,red,bg,line,path,dot,arrow,circle,label,expr,args,zeroBetween};
};
