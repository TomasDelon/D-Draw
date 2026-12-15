// Named coordinates and connections are shared. Each discipline owns its laws.
const {args,expr}=require('./lab-api.cjs')()
function parse(source){
 const rows=source.split(/[;\n]/).map(s=>s.trim()).filter(Boolean)
 const family=rows.shift().slice(0,-2),sites=[],commands=[],names=new Map()
 const number=s=>{
  const v=expr(s,[])()
  if(!Number.isFinite(v)||Math.abs(v)>1e8)throw RangeError('Expected a bounded finite value')
  return v
 }
 function add(id,x,y){
  if(names.has(id)||sites.some(p=>p.x===x&&p.y===y))throw TypeError('Duplicate site or position '+id)
  if(sites.length>=32)throw RangeError('Use at most 32 sites')
  const site={id,x,y,index:sites.length}
  names.set(id,site);sites.push(site)
 }
 let values=false,ring,skeletal=false
 for(const row of rows){
  if(row==='skeletal()'&&family==='molecule'){skeletal=true;continue}
  if(row==='values()'&&family!=='molecule'){values=true;continue}
  const m=/^([A-Za-z]\w{0,15})\((.*)\)$/.exec(row)
  if(!m)throw SyntaxError('Expected a site or connection at '+row)
  const a=args(m[2])
  if(m[1]==='ring'&&family==='molecule'){
   if(ring||a.length<3||a.length>12||a.some(id=>!/^[A-Z][a-z]?\d{0,3}$/.test(id)))throw TypeError('Use one ring with 3 to 12 named atoms')
   ring=a
   a.forEach((id,i)=>add(id,Math.cos(2*Math.PI*i/a.length),Math.sin(2*Math.PI*i/a.length)))
  }else if(/^[A-Z]/.test(m[1])){
   if(a.length!==2)throw SyntaxError('Expected '+m[1]+'(x,y)')
   add(m[1],...a.map(number))
  }else commands.push([m[1],...a])
 }
 if(ring)ring.forEach((a,i)=>{
  const b=ring[(i+1)%ring.length]
  if(!commands.some(([op,u,v])=>op==='bond'&&((a===u&&b===v)||(b===u&&a===v))))commands.push(['bond',a,b])
 })
 if(sites.length<2||!commands.length||commands.length>64)throw RangeError('Use at least two sites and 1 to 64 commands')
 const get=id=>{
  if(!names.has(id))throw TypeError('Unknown site '+id)
  return names.get(id)
 }
 function pair(a,b){
  if(a===b)throw TypeError('Choose distinct sites')
  return [get(a),get(b)]
 }
 const context={family,sites,commands,get,number,pair}
 const data=family==='molecule'?molecule(context):require('./equilibrium.cjs')[family](context)
 return {spec:{kind:'schematic',family,sites,values,ring,skeletal,...data},seconds:.8*(data.parts.length+1)}
}
function molecule({sites,commands,pair,number}){
 for(const site of sites){
  const symbol=/^([A-Z][a-z]?)\d*$/.exec(site.id)
  if(!symbol)throw TypeError('Use an element symbol with an optional index')
  site.symbol=symbol[1]
 }
 const seen=new Set(),bonds=[]
 for(const [op,a,b,n='1',...extra] of commands){
  if(op!=='bond'||extra.length)throw SyntaxError('Use bond(A,B[,order])')
  pair(a,b)
  const key=[a,b].sort().join(':')
  if(seen.has(key))throw TypeError('Duplicate bond')
  seen.add(key)
  const order=number(n)
  if(![1,2,3].includes(order))throw RangeError('Use bond order 1, 2 or 3')
  bonds.push({a,b,order})
 }
 return {parts:bonds,bonds}
}
function renderer(spec,design){
 const {family,sites,parts,kind,...info}=spec
 const api=require('./lab-api.cjs')(design.theme,design.palette[design.theme],design.geometry.strokeScale,design.typography.scale)
 const {ink,bg,teal}=api
 const xs=sites.map(p=>p.x),ys=sites.map(p=>p.y)
 const l=Math.min(...xs),r=Math.max(...xs),b=Math.min(...ys),t=Math.max(...ys)
 const scale=Math.min(384/(r-l),202/(t-b))
 const xy=new Map(sites.map(p=>[p.id,[300+(p.x-(l+r)/2)*scale,180-(p.y-(b+t)/2)*scale]]))
 function edge({a,b}){
  const [x,y]=xy.get(a),[X,Y]=xy.get(b),d=Math.hypot(X-x,Y-y)
  const u=(X-x)/d,v=(Y-y)/d
  const at=(s,h=0)=>[x+u*s-v*h,y+v*s+u*h]
  return {at,d}
 }
 const context={spec:{...spec,font:design.typography.scale},api,xy,edge}
 const {base,draw}=family==='molecule'?atoms(context):require('./schematic-symbols.cjs')[family](context)
 const frames=parts.map(p=>draw(p,teal)).concat('')
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 360" style="background:'+bg+';touch-action:none" role="img"><title>'+family+'</title><rect width="600" height="360" fill="'+bg+'"/><g id="drawing" stroke-linejoin="round">'+parts.map((p,i)=>'<g data-part="'+i+'">'+draw(p,ink)+'</g>').join('')+base+'</g></svg>'
 function render(format,phase=format==='static-svg'?1:0){
  const step=Math.min(parts.length,Math.floor(phase*frames.length))
  return {svg:require('./steps.cjs')(svg,frames,format,step),id:family,title:family,
   observations:structuredClone({sites,...info,step,active:parts[step]??null})}
 }
 return {seconds:.8*frames.length,moving:true,render,sample:t=>render('static-svg',t)}
}
module.exports={parse,renderer}

function atoms({api,xy,edge,spec}){
 const {sites,font,skeletal,ring}=spec
 const {ink,red,blue,teal,line}=api
 let base=''
 const draw=({a,b,order},color)=>{
  const {at,d}=edge({a,b})
  const pad=id=>{
   const symbol=sites.find(s=>s.id===id).symbol
   return skeletal&&symbol==='C'?0:(symbol.length===2?18:13)*font
  }
  if(d<pad(a)+pad(b)+8)throw RangeError('Increase bond spacing for '+a+' and '+b)
  if(skeletal&&order===2&&ring?.includes(a)&&ring.includes(b)){
   const turn=(ring.indexOf(b)-ring.indexOf(a)+ring.length)%ring.length
   if(turn===1||turn===ring.length-1){
    const h=turn===1?-8:8
    return line(...at(pad(a)),...at(d-pad(b)),color,2)+line(...at(pad(a)+7,h),...at(d-pad(b)-7,h),color,2)
   }
  }
  return Array.from({length:order},(_,i)=>{
   const h=(i-(order-1)/2)*6
   return line(...at(pad(a),h),...at(d-pad(b),h),color,2)
  }).join('')
 }
 for(const p of sites){
  if(skeletal&&p.symbol==='C')continue
  const [x,y]=xy.get(p.id)
  const color=p.symbol==='O'?red:p.symbol==='N'?blue:p.symbol==='Cl'?teal:ink
  base+='<text x="'+x+'" y="'+y+'" text-anchor="middle" dominant-baseline="central" fill="'+color+'" font-family="Georgia,serif" font-size="'+22*font+'">'+p.symbol+'</text>'
 }
 return {base,draw}
}
