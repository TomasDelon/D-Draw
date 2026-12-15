const units={material:'kg/s',energy:'W'}
const portTypes=['material','energy','control','data','execution']
module.exports=function ports(op,a,{get,number}){
 if(op==='shape'||op==='reshape'){
  const dims=a.slice(op==='shape'?0:1).map(number)
  const size=dims.reduce((s,n)=>s*n,1)
  if(!dims.length||dims.length>6||!Number.isSafeInteger(size)||dims.some(n=>n<1||!Number.isInteger(n)))throw RangeError('Use 1 to 6 positive integer extents with safe total size')
  if(op==='reshape'&&get(a[0]).size!==size)throw TypeError('Reshape must preserve element count')
  return {dims,size}
 }
 if(op==='port'){
  const [name,side,t,type,direction]=a,box=get(name).volumeBox
  if(!box||a.length!==5||!portTypes.includes(type)||!['in','out'].includes(direction))
   throw TypeError('Use port(volume,side,fraction,material|energy|control|data|execution,in|out)')
  const f=number(t)
  if(f<0||f>1)throw RangeError('Choose a fraction in [0,1]')
  const [x,y,u,v]=box,X=x+(u-x)*f,Y=y+(v-y)*f
  const options={left:[x,Y,-1,0],right:[u,Y,1,0],top:[X,v,0,1],bottom:[X,y,0,-1]}
  if(!Object.hasOwn(options,side))throw TypeError('Use left, right, top or bottom')
  const [px,py,nx,ny]=options[side]
  return {flat:true,dots:true,points:[[px,py,0]],volume:name,side,normal:[nx,ny],direction,portType:type,offset:Math.min(u-x,v-y)/2}
 }
 if(op==='linkPorts'){
  const A=get(a[0]),B=get(a[1]),portType=A.portType
  if(!A.volume||!B.volume||A.direction!=='out'||B.direction!=='in'||portType!==B.portType)
   throw TypeError('Use compatible ports from output to input')
  const unit=units[portType]
  if(a.length!==(unit?3:portType==='data'?4:2))throw TypeError(unit?'Specify a nonnegative rate in '+unit:'Supply two execution ports or two data ports and two shapes')
  const rate=unit?number(a[2]):undefined
  if(rate<0)throw RangeError('Reverse the ports for negative flow')
  const [p]=A.points,[q]=B.points
  if(p[0]===q[0]&&p[1]===q[1])throw RangeError('Separate the terminals')
  const link={portType,from:A.volume,to:B.volume,terminals:a.slice(0,2),unit,rate,flat:true}
  if(portType==='data'){
   const [before,after]=a.slice(2).map(get)
   if(!before.dims||!after.dims)throw TypeError('Specify input and output shapes')
   link.shapes=[before.dims,after.dims]
   link.caption={point:p.map((x,i)=>(x+q[i])/2),text:link.shapes.map(s=>s.join('×')).join(' → ')}
  }
  if(A.side!==B.side)return {...link,lines:[[p,q]],arrow:true}
  const [x,y]=A.normal,h=Math.max(A.offset,B.offset)
  const lift=([u,v])=>[u+x*h,v+y*h,0]
  const tip=v=>[q[0]+x*h*.25-y*v,q[1]+y*h*.25+x*v,0]
  return {...link,lines:[[p,lift(p),lift(q),q],[tip(-h*.12),q,tip(h*.12)]]}
 }
 if(op==='budget'){
  const [volume,type,add,remove,...links]=a
  if(!get(volume).volumeBox||!Object.hasOwn(units,type)||!links.length)throw TypeError('Use budget(volume,material|energy,source,sink,links...)')
  if(new Set(links).size!==links.length)throw TypeError('Duplicate flow in budget')
  const source=number(add),sink=number(remove)
  if(source<0||sink<0)throw RangeError('Use nonnegative source and sink rates')
  let inlet=0,outlet=0
  for(const name of links){
   const link=get(name)
   if(link.portType!==type||!link.terminals||link.to!==volume&&link.from!==volume)throw TypeError('Expected a '+type+' link incident to '+volume)
   if(link.to===volume)inlet+=link.rate
   if(link.from===volume)outlet+=link.rate
  }
  const accumulation=inlet-outlet+source-sink
  if(!Number.isFinite(accumulation))throw RangeError('Rescale budget rates')
  return {volume,unit:units[type],inlet,outlet,source,sink,accumulation}
 }
}
