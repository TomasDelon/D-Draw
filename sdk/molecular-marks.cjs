function stereo(kind,at,start,end,color,line){
 const width=Math.min(6,(end-start)*.16)
 if(kind==='wedge')return '<path data-stereo="wedge" fill="'+color+'" d="M'+[at(start),at(end,width),at(end,-width)].join('L')+'Z"/>'
 const count=Math.max(3,Math.min(10,Math.floor((end-start)/6)))
 let body=''
 for(let i=1;i<=count;i++){
  const t=i/count,x=start+(end-start)*t
  body+=line(...at(x,-t*width),...at(x,t*width),color,1.6)
 }
 return '<g data-stereo="dash">'+body+'</g>'
}

function pairs(p,bonds,xy,color,radius){
 const [x,y]=xy.get(p.id),angles=[]
 for(const b of bonds){
  if(b.a!==p.id&&b.b!==p.id)continue
  const [u,v]=xy.get(b.a===p.id?b.b:b.a)
  angles.push(Math.atan2(v-y,u-x))
 }
 if(p.charge)angles.push(-Math.PI/4)
 if(p.massNumber)angles.push(-3*Math.PI/4)
 let body=''
 for(let i=0;i<p.pairs;i++){
  const options=Array.from({length:48},(_,k)=>k*Math.PI/24)
  const score=t=>Math.max(-1,...angles.map(a=>Math.cos(a-t)))
  const t=options.reduce((a,b)=>score(b)<score(a)?b:a)
  angles.push(t)
  for(const h of [-2,2])body+='<circle data-pair="'+i+'" cx="'+(x+radius*Math.cos(t)-h*Math.sin(t))+'" cy="'+(y+radius*Math.sin(t)+h*Math.cos(t))+'" r="1.35" fill="'+color+'"/>'
 }
 return body
}
module.exports={stereo,pairs}
