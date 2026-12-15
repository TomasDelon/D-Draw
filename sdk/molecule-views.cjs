// Three representations share the authored molecular graph and selection keys.
function controls(){
 const root=document.currentScript.ownerSVGElement
 root.addEventListener('click',e=>{
  const target=e.target.closest('[data-key]');if(!target)return
  const key=target.getAttribute('data-key')
  root.querySelectorAll('[data-key]').forEach(node=>node.setAttribute('data-selected',String(node.getAttribute('data-key')===key)))
 })
}
function navigateSites(){
 const root=document.currentScript.ownerSVGElement
 const status=root.querySelector('[data-site-status]')
 const marks=Array.from(root.querySelectorAll('[data-key]'))
 const keys=Array.from(new Set(marks.map(mark=>mark.dataset.key)))
 const announce=key=>{status.textContent=key?key.replace(':',' '):'Selection cleared'}
 root.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||!['[',']','Escape'].includes(e.key))return
  const i=keys.indexOf(marks.find(mark=>mark.dataset.selected==='true')?.dataset.key)
  const direction=e.key==='['?-1:1
  const start=i<0&&direction<0?0:i
  const key=e.key==='Escape'?null:keys[(start+direction+keys.length)%keys.length]
  for(const mark of marks)mark.dataset.selected=String(mark.dataset.key===key)
  announce(key)
  e.preventDefault()
 })
 root.addEventListener('click',e=>{
  const mark=e.target.closest('[data-key]')
  if(mark)announce(mark.dataset.key)
 })
}
module.exports=function(spec,design,legacy){
 const api=require('./lab-api.cjs')(design.theme,design.palette[design.theme],design.geometry.strokeScale,design.typography.scale)
 const {ink,bg,teal}=api,sites=spec.sites,bonds=spec.bonds
 const xs=sites.map(p=>p.x),ys=sites.map(p=>p.y),l=Math.min(...xs),r=Math.max(...xs),b=Math.min(...ys),t=Math.max(...ys)
 const scale=Math.min(125/(r-l||1),125/(t-b||1))
 const pos=(p,i)=>[100+200*i+(p.x-(l+r)/2)*scale,120-(p.y-(b+t)/2)*scale]
 const label=p=>p.symbol+(p.charge?(Math.abs(p.charge)===1?'':Math.abs(p.charge))+(p.charge>0?'+':'−'):'')
 const hidden=(p,i)=>i===0&&p.symbol==='C'&&!p.charge&&!p.massNumber&&!p.placeholder
 const pad=(p,i)=>hidden(p,i)?0:i===2?14:p.charge?15:11
 const text=(x,y,str,size=15)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" dominant-baseline="central" fill="'+ink+'" font-family="Georgia,serif" font-size="'+size+'">'+str+'</text>'
 const line=(x,y,X,Y,attrs='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+X+'" y2="'+Y+'" '+attrs+'/>'
 const hydrogenIds=[]
 const spatial=sites.some(p=>p.z!==undefined)&&require('./molecular-orbit.cjs')(sites,bonds,ink,bg,api.red,api.blue,legacy)
 const lewis=spatial||sites.some(p=>p.pairs!==undefined)
 const middle=new Map(sites.map(p=>[p.id,pos(p,1)]))
 let body=''
 for(let i=0;i<3;i++){
  if(i===2&&spatial){body+=spatial.svg;continue}
  body+='<g data-view="'+['skeletal',lewis?'lewis':'hydrogens','connectivity'][i]+'">'
  for(const bond of bonds){
   const a=sites.find(p=>p.id===bond.a),z=sites.find(p=>p.id===bond.b)
   const [x,y]=pos(a,i),[X,Y]=pos(z,i),d=Math.hypot(X-x,Y-y),u=(X-x)/d,v=(Y-y)/d
   if(d<pad(a,i)+pad(z,i)+6)throw RangeError('Separate '+a.id+' and '+z.id+' or isolate a smaller substructure for views()')
   body+='<g data-key="bond:'+bond.id+'" stroke="'+ink+'" stroke-width="1.7" stroke-linecap="round" style="cursor:pointer">'
   const ring=i===0&&bond.order===2&&spec.ring?.includes(a.id)&&spec.ring.includes(z.id)
   if(bond.stereo&&i<2){
    const at=(l,h=0)=>[x+u*l-v*h,y+v*l+u*h]
    body+=require('./molecular-marks.cjs').stereo(bond.stereo,at,pad(a,i),d-pad(z,i),ink,(x,y,X,Y)=>line(x,y,X,Y))
   }else for(let j=0;j<bond.order;j++){
    const h=ring?j*6*Math.sign(u*(120-y)-v*(100-x)):(j-(bond.order-1)/2)*4
    const l=pad(a,i)+(ring&&j?5:0),r=pad(z,i)+(ring&&j?5:0)
    body+=line(x+u*l-v*h,y+v*l+u*h,X-u*r-v*h,Y-v*r+u*h)
   }
   body+=line(x,y,X,Y,'class="hit" stroke="transparent" stroke-width="12"')+'</g>'
  }
  for(const p of sites){
   const [x,y]=pos(p,i)
   body+='<g data-key="atom:'+p.id+'" style="cursor:pointer"><circle cx="'+x+'" cy="'+y+'" r="'+(i===2?13:9)+'" fill="'+(hidden(p,i)?'transparent':bg)+'" stroke="'+(i===2?ink:'none')+'"/>'
   if(!hidden(p,i))body+=text(x,y,i===2?p.id:label(p),i===2?12:16)
   if(p.massNumber)body+=text(x-13,y-12,p.massNumber,10)
   if(i===2&&p.charge)body+=text(x+14,y-12,label(p).slice(p.symbol.length),12)
   if(i===1&&p.pairs)body+=require('./molecular-marks.cjs').pairs(p,bonds,middle,ink,16)
   if(i===1&&p.hydrogens){
    // Put the authored H atoms into the largest open sector between bonds.
    const angles=bonds.filter(b=>b.a===p.id||b.b===p.id).map(b=>{
     const [X,Y]=pos(sites.find(q=>q.id===(b.a===p.id?b.b:b.a)),i)
     return Math.atan2(Y-y,X-x)
    }).sort((a,b)=>a-b)
    if(!angles.length)angles.push(0)
    const gaps=angles.map((a,j)=>(angles[j+1]??angles[0]+2*Math.PI)-a)
    const span=Math.max(...gaps),start=angles[gaps.indexOf(span)]
    for(let j=1;j<=p.hydrogens;j++){
     const angle=start+span*j/(p.hydrogens+1),u=Math.cos(angle),v=Math.sin(angle)
     const id=p.id+':H'+j
     hydrogenIds.push({id,parent:p.id})
     body+='<g data-hydrogen="'+id+'">'+line(x+u*pad(p,i),y+v*pad(p,i),x+23*u,y+23*v,'stroke="'+ink+'" stroke-width="1.4"')+text(x+31*u,y+31*v,'H',13)+'</g>'
    }
   }
   body+='</g>'
  }
  body+='</g>'
 }
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 240" role="img"><title>Three molecular views</title><style>[data-selected="true"] line:not(.hit){stroke:'+teal+'}[data-selected="true"] circle{stroke:'+teal+';stroke-width:3}</style><rect width="600" height="240" fill="'+bg+'"/>'+body
 const hint='Use brackets to select an atom or bond. Escape clears selection.'+(spatial?' Arrows rotate. Home restores orientation.':'')
 const info=legacy?'':'<desc>'+hint+'</desc><text data-site-status="" role="status" aria-live="polite" x="-10000" y="-10000"></text>'
 const keys=legacy?'':';('+navigateSites+')()'
 function render(format){
  const root=format==='interactive-svg'&&!legacy?svg.replace('role="img"','role="group" tabindex="0"'):svg
  return {svg:root+(format==='interactive-svg'?info+'<script><![CDATA[;('+controls+')()'+keys+(spatial?spatial.script:'')+']]></script>':'')+'</svg>',id:'molecule',title:'molecule',observations:structuredClone({sites,bonds,hydrogenIds,totalCharge:spec.totalCharge,diagnostics:spec.diagnostics})}}
 return {seconds:0,moving:false,render,sample:()=>render('static-svg')}
}
