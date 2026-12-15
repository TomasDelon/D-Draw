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
 const rings=[]
 let automatic=false,values=false,ring,skeletal=false,views=false
 for(const row of rows){
  if(row==='auto()'&&family==='molecule'){if(automatic)throw TypeError('Use auto() once');automatic=true;continue}
  if(row==='skeletal()'&&family==='molecule'){skeletal=true;continue}
  if(row==='views()'&&family==='molecule'){if(views)throw SyntaxError('Use views() once');views=true;continue}
  if(row==='values()'&&family!=='molecule'){values=true;continue}
  const m=/^([A-Za-z]\w{0,15})\((.*)\)$/.exec(row)
  if(!m)throw SyntaxError('Expected a site or connection at '+row)
  const a=args(m[2])
  if(m[1]==='ring'&&family==='molecule'){
   if(ring||a.length<3||a.length>12||a.some(id=>!/^[A-Z][a-z]?\d{0,3}$/.test(id)))throw TypeError('Use one ring with 3 to 12 named atoms')
   ring=a;rings.push(a)
   a.forEach((id,i)=>add(id,Math.cos(2*Math.PI*i/a.length),Math.sin(2*Math.PI*i/a.length)))
  }else if(m[1]==='fuse'&&family==='molecule'){
   require('./molecular-layout.cjs').fuse(rings,a,names,add)
  }else if(m[1]==='bridge'&&family==='molecule'){
   require('./molecular-layout.cjs').bridge(rings,a,names,add,commands)
  }else if(/^[A-Z]/.test(m[1])){
   if(a.length!==2)throw SyntaxError('Expected '+m[1]+'(x,y)')
   add(m[1],...a.map(number))
  }else commands.push([m[1],...a])
 }
 if(automatic){
  if(sites.length)throw TypeError('Use auto() without positioned atoms')
  require('./molecular-layout.cjs').tree(commands,add)
 }
 for(const ring of rings)ring.forEach((a,i)=>{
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
 const context={family,sites,commands,get,number,pair,views}
 const data=family==='molecule'?molecule(context):require('./equilibrium.cjs')[family](context)
 return {spec:{kind:'schematic',family,sites,values,ring,...rings.length>1?{rings}:{},skeletal,views,...data},seconds:.8*(data.parts.length+1)}
}
const molecule=require('./molecule.cjs')
function renderer(spec,design,legacyWires=false,legacyStyle=legacyWires){
 if(spec.family==='molecule'&&spec.views)return require('./molecule-views.cjs')(spec,design)
 const {family,sites,parts,kind,...info}=spec
 const api=require('./lab-api.cjs')(design.theme,design.palette[design.theme],design.geometry.strokeScale,design.typography.scale)
 if(!legacyStyle&&family!=='molecule'){
  const tip=require('./network-tip.cjs')(design)
  if(tip)api.arrow=(x,y,X,Y,color,width)=>tip([X,Y],[X-x,Y-y],color,(u,v)=>api.line(x,y,u,v,color,width))
  const value=api.label
  api.label=(...args)=>value(...args).replace('font-style="italic"','font-style="normal"')
 }
 const {ink,bg,teal}=api
 const positions=family==='circuit'?sites.concat(parts.flatMap(p=>p.bends||[])):sites
 const {xy,edge,width,height}=require('./port-layout.cjs')(positions,spec.bonds,design.typography.scale)
 const context={legacyWires,spec:{...spec,font:design.typography.scale},api,xy,edge}
 const {base,draw}=family==='molecule'?atoms(context):require('./schematic-symbols.cjs')[family](context)
 const frames=parts.map(p=>draw(p,teal)).concat('')
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+width+' '+height+'" style="background:'+bg+';touch-action:none" role="img"><title>'+family+'</title><rect width="'+width+'" height="'+height+'" fill="'+bg+'"/><g id="drawing" stroke-linejoin="round">'+parts.map((p,i)=>'<g data-part="'+i+'">'+draw(p,ink)+'</g>').join('')+base+'</g></svg>'
 function render(format,phase=format==='static-svg'?1:0){
  const step=Math.min(parts.length,Math.floor(phase*frames.length))
  return {svg:require('./steps.cjs')(svg,frames,format,step),id:family,title:family,
   observations:structuredClone({sites,...info,playback:"connection-highlight",step,active:parts[step]??null})}
 }
 return {seconds:.8*frames.length,moving:true,render,sample:t=>render('static-svg',t)}
}
module.exports={parse,renderer}

function atoms({api,xy,edge,spec}){
 const {sites,font,skeletal,ring}=spec
 const {ink,red,blue,teal,line}=api
 let base=''
 const draw=({a,b,order,stereo},color)=>{
  const {at,d}=edge({a,b})
  const pad=id=>{
   const p=sites.find(s=>s.id===id)
   return skeletal&&p.symbol==='C'&&!p.charge&&!p.massNumber&&!p.placeholder&&!p.pairs?0:((p.symbol.length===2?18:13)+(p.massNumber?12:0))*font
  }
  if(d<pad(a)+pad(b)+8)throw RangeError('Increase bond spacing for '+a+' and '+b)
  if(stereo)return require('./molecular-marks.cjs').stereo(stereo,at,pad(a),d-pad(b),color,line)
  const loop=spec.rings?.find(r=>r.includes(a)&&r.includes(b))||ring
  if(skeletal&&order===2&&loop?.includes(a)&&loop.includes(b)){
   const ring=loop
   const turn=(ring.indexOf(b)-ring.indexOf(a)+ring.length)%ring.length
   if(turn===1||turn===ring.length-1){
    const center=loop.map(id=>xy.get(id)).reduce(([x,y],[u,v])=>[x+u/loop.length,y+v/loop.length],[0,0])
    const [x,y]=at(0),[u,v]=at(0,1)
    const h=8*Math.sign((center[0]-x)*(u-x)+(center[1]-y)*(v-y))
    return line(...at(pad(a)),...at(d-pad(b)),color,2)+line(...at(pad(a)+7,h),...at(d-pad(b)-7,h),color,2)
   }
  }
  return Array.from({length:order},(_,i)=>{
   const h=(i-(order-1)/2)*6
   return line(...at(pad(a),h),...at(d-pad(b),h),color,2)
  }).join('')
 }
 for(const p of sites){
  if(skeletal&&p.symbol==='C'&&!p.charge&&!p.massNumber&&!p.placeholder&&!p.pairs)continue
  const [x,y]=xy.get(p.id)
  const color=p.symbol==='O'?red:p.symbol==='N'?blue:p.symbol==='Cl'?teal:ink
  if(p.pairs)base+=require('./molecular-marks.cjs').pairs(p,spec.bonds,xy,ink,18*font)
  base+='<text x="'+x+'" y="'+y+'" text-anchor="middle" dominant-baseline="central" fill="'+color+'" font-family="Georgia,serif" font-size="'+22*font+'">'+(p.massNumber?'<tspan baseline-shift="super" font-size="70%">'+p.massNumber+'</tspan>':'')+p.symbol+(p.charge?'<tspan baseline-shift="super" font-size="70%">'+(Math.abs(p.charge)===1?'':Math.abs(p.charge))+(p.charge>0?'+':'−')+'</tspan>':'')+'</text>'
 }
 return {base,draw}
}
