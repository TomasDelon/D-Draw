// Planar drafting primitives. Endpoints live in model coordinates, including
// the head lengths, so a change of view cannot move a force off its anchor.
module.exports=function marks(op,a,{get,number}){
 if(op==='pickPoint'||op==='meanPoint'){
  const points=a.slice(op==='pickPoint'?1:0).flatMap(name=>{
   const g=get(name)
   if(!g.points?.length)throw TypeError('Expected points in '+name)
   return g.points
  })
  if(!points.length||points.length>4096)throw RangeError('Choose 1 to 4096 points')
  const index=op==='pickPoint'?number(a[0]):0
  if(!Number.isInteger(index)||index<0||index>=points.length)throw RangeError('Point index outside selection')
  const p=op==='pickPoint'?points[index]:[0,1,2].map(j=>points.reduce((s,q)=>s+q[j],0)/points.length)
  return {flat:points.every(q=>q[2]===0),dots:true,points:[p.slice()]}
 }
 if(op==='symbolTag'){
  const index=number(a[1]),symbols=a.slice(4)
  if(!Number.isInteger(index)||index<0||index>=symbols.length||symbols.length>32)throw RangeError('Choose a zero-based symbol index in a palette of up to 32 entries')
  if(!symbols.every(s=>['lessSign','equalSign','moreSign'].includes(s)||/^[A-Za-z]$|^-?\d{1,4}$/.test(s)))throw TypeError('Use single letters, comparison signs or integers in a symbol palette')
  const tag=marks('tag',[a[0],symbols[index],a[2],a[3]],{get,number})
  // Share the discrete glyph table and its pose-specific href selection.
  tag.caption.integer=true
  return tag
 }
 const arity={disk:2,trimEnds:3,interval:3,directed:3,coil:4,support:3,block:3,shiftBy:3,span:2,push:3,integerTag:4,screenTag:4,tag:4,arcArrow:4,arcFrom:4,polarAt:3}
 if(!Object.hasOwn(arity,op))return
 if(a.length!==arity[op]&&!(op==='interval'&&a.length===4&&['fr','us','closed'].includes(a[3]))&&!(['tag','integerTag'].includes(op)&&a.length===5)&&!(op==='block'&&a.length===4))throw TypeError(op+' expects '+arity[op]+' arguments')
 function point(name){
  const obj=get(name)
  if(obj.points?.length!==1||op!=='screenTag'&&obj.points[0][2]!==0)throw TypeError('Expected a planar point for '+op)
  return obj.points[0]
 }
 const A=point(a[0]),at=(dx,dy)=>[A[0]+dx,A[1]+dy,0]
 const shape=lines=>({flat:true,lines})
 const polar=(r,u)=>at(r*Math.cos(u),r*Math.sin(u))
 if(op==='disk'){
  const r=number(a[1])
  if(r<0)throw RangeError('Choose a nonnegative disk radius')
  return r?{flat:true,faces:[Array.from({length:96},(_,i)=>polar(r,2*Math.PI*i/96))]}:shape([])
 }
 if(op==='polarAt')return {flat:true,dots:true,points:[polar(number(a[1]),number(a[2]))]}
 if(op==='arcFrom'||op==='arcArrow'){
  const r=number(a[1]),start=number(a[2]),sweep=number(a[3])
  if(!(r>0)||Math.abs(sweep)>2*Math.PI+1e-10)throw RangeError('Choose a positive radius and at most one turn')
  const arc=Array.from({length:65},(_,i)=>polar(r,start+sweep*i/64))
  if(op==='arcFrom')return shape([arc])
  const t=start+sweep,len=Math.min(.14,.55*r,.25*r*Math.abs(sweep))
  if(!len)return shape([])
  const tangent=[-Math.sin(t)*Math.sign(sweep),Math.cos(t)*Math.sign(sweep)]
  const tip=arc[64]
  const wing=sign=>tip.map((v,i)=>i===2?0:v+len*(-tangent[i]+sign*.42*(i?-1:1)*tangent[1-i]))
  return shape([arc,[wing(-1),tip,wing(1)]])
 }
 if(op==='integerTag'){
  const n=number(a[1])
  if(!Number.isInteger(n)||Math.abs(n)>9999)throw RangeError('Choose an integer within ±9999')
  return {...shape([]),caption:{point:at(number(a[2]),number(a[3])),text:String(n),integer:true,hidden:a.length===5&&!number(a[4])},pinned:String(n)}
 }
 if(op==='tag'||op==='screenTag'){
  if(!/^-?[0-9]{1,4}$/.test(a[1])&&!/^[A-Za-z](?:_[A-Za-z0-9])?\^[0-9]$/.test(a[1])&&!/^(?:[A-Za-z](?:\([A-Za-z]\))?[+-](?:delta|epsilon|[A-Za-z])|(?:[A-Za-z]\([A-Za-z](?:[+-][A-Za-z])?\)){1,2})$/.test(a[1])&&!/^(?:[A-Za-z]?vec_[A-Za-z]|[A-Za-z][A-Za-z0-9]{0,9})(?:_[A-Za-z0-9]{1,3})?$/.test(a[1]))throw TypeError('Use a short symbol')
  if(op==='screenTag'){
   const offset=a.slice(2).map(number)
   if(offset.some(x=>Math.abs(x)>100))throw RangeError('Keep screen offsets within 100 SVG units')
   return {flat:get(a[0]).flat,lines:[],caption:{point:A,text:a[1],screenOffset:offset},pinned:a[1]}
  }
  if(a.length===5&&Math.abs(number(a[4]))<1e-9)return {...shape([]),pinned:a[1]}
  const anchor=at(number(a[2]),number(a[3]))
  return {...shape([]),caption:{point:anchor,text:a[1]},pinned:a[1]}
 }
 if(op==='shiftBy')return {flat:true,dots:true,points:[at(number(a[1]),number(a[2]))]}
 if(op==='block'){
  const w=number(a[1])/2,h=number(a[2])/2
  if(!(w>=0&&h>=0))throw RangeError('Choose nonnegative dimensions')
  if(!w||!h)return shape([])
  const angle=a.length===4?number(a[3]):0,c=Math.cos(angle),s=Math.sin(angle)
  const corner=(x,y)=>at(c*x-s*y,s*x+c*y)
  const border=[corner(-w,-h),corner(w,-h),corner(w,h),corner(-w,h)]
  return {...shape([[...border,border[0]]]),faces:[border],grip:{center:a[0],radius:Math.min(w,h)}}
 }
 const B=op==='push'?at(number(a[1]),number(a[2])):point(a[1])
 const dx=B[0]-A[0],dy=B[1]-A[1],d=Math.hypot(dx,dy)
 const local=(u,v)=>at((dx*u-dy*v)/d,(dy*u+dx*v)/d)
 if(op==="trimEnds"){
  const r=number(a[2])
  if(r<0)throw RangeError("Choose a nonnegative endpoint radius")
  return shape(d<=2*r?[]:[[local(r,0),local(d-r,0)]])
 }
 if(op==='interval'){
  const h=number(a[2])
  if(!(h>0))throw RangeError('Choose a positive bracket height')
  if(d<1e-10)return shape([])
  const lip=Math.min(h*.75,d/4)
  return shape([[A,B],...[0,d].map(u=>{
   if(a[3]==='us')return Array.from({length:13},(_,i)=>{
    const t=i/6-1
    return local(u+(u===0?1:-1)*lip*t*t,t*h)
   })
   const sign=a[3]==='closed'?1:-1
   const v=u===0?sign*lip:d-sign*lip
   return [local(v,h),local(u,h),local(u,-h),local(v,-h)]
  })])
 }
 const fraction=op==='directed'?number(a[2]):1
 if(!(fraction>0&&fraction<=1))throw RangeError('Choose an arrow fraction in (0,1]')
 if(d<1e-10){
  if(op==='push'||op==='span'||op==='directed')return shape([])
  throw RangeError('Separate the endpoints of '+op)
 }
 if(op==='coil'){
  const turns=number(a[2]),r=number(a[3])
  if(!Number.isInteger(turns)||turns<1||turns>32||!(r>0))throw RangeError('Use 1–32 turns and positive radius')
  const lead=Math.min(.14*d,r),pitch=(d-2*lead)/turns
  const path=[A]
  for(let i=0;i<=turns*24;i++){
   const angle=i*Math.PI/12
   path.push(local(lead+pitch*i/24+Math.min(pitch*.31,r*.65)*Math.sin(angle),r*Math.sin(angle)))
  }
  path.push(B)
  return shape([path])
 }
 if(op==='support'){
  const pitch=number(a[2]),n=Math.floor(d/pitch)
  if(!(pitch>0)||n>128)throw RangeError('Choose positive spacing with at most 128 hatches')
  const lines=[[A,B]]
  for(let i=1;i<=n;i++)lines.push([local(pitch*i,0),local(pitch*(i-.7),-.7*pitch)])
  return shape(lines)
 }
 const length=Math.min(.16,d*.25,d*fraction)
 const head=(u,h)=>[local(u+h,.42*length),local(u,0),local(u+h,-.42*length)]
 return {...shape([[A,B],head(d*fraction,-length),...op==='span'?[head(0,length)]:[]]),end:B}
}

// Keep the original portable evaluator for revisions with ordinary labels.
// The new suffix changes only the glyph, never the projected anchor.
function indexed(marks){
 return (op,args,context)=>{
  const text=args[1]
  if((op!=='tag'&&op!=='screenTag')||!/^[A-Za-z]_[A-Za-z][+-][0-9]{1,2}$/.test(text))return marks(op,args,context)
  const plain=args.slice()
  plain[1]=text.slice(0,3)
  const shape=marks(op,plain,context)
  if(shape.caption)shape.caption.text=text
  shape.pinned=text
  return shape
 }
}
module.exports.indexed=indexed
