// Split triangles in world space once. Orbit only changes traversal and projection.
// The same function runs inside a portable interactive SVG.
module.exports=function meshPaint(base,visibility,depth){
 const cache=new WeakMap()
 const sub=(p,q)=>p.map((x,i)=>x-q[i])
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
 function partition(layers){
  let count=0,work=0
  const items=[]
  for(const [name,faces] of layers)for(const face of faces){
   for(let j=2;j<face.length;j++){
    if(++count>2048)throw RangeError('Split paint supports up to 2048 source triangles')
    const p=face[0],q=face[j-1],r=face[j]
    const [a,b,c]=sub(q,p),[x,y,z]=sub(r,p)
    const n=[b*z-c*y,c*x-a*z,a*y-b*x],length=Math.hypot(...n)
    if(length)items.push({name,points:[p,q,r],normal:n.map(k=>k/length)})
   }
  }
  function build(items,level){
   if(!items.length)return
   if(level>180||(work+=items.length)>250000)throw RangeError('Split paint complexity exceeded. Reduce mesh resolution')
   const pivot=items[items.length>>1],n=pivot.normal,p=pivot.points[0]
   const positive=[],negative=[],same=[]
   for(const item of items){
    const ps=item.points,ds=ps.map(q=>dot(n,sub(q,p)))
    const hi=Math.max(...ds)>1e-9,lo=Math.min(...ds)<-1e-9
    if(!hi||!lo){(hi?positive:lo?negative:same).push(item);continue}
    if(++count>8192)throw RangeError('Split paint exceeds 8192 pieces')
    const a=[],b=[]
    for(let i=0;i<ps.length;i++){
     const j=(i+1)%ps.length
     if(ds[i]>=0)a.push(ps[i])
     if(ds[i]<=0)b.push(ps[i])
     if(ds[i]*ds[j]<0){
      const t=ds[i]/(ds[i]-ds[j]),hit=ps[i].map((v,k)=>v+t*(ps[j][k]-v))
      a.push(hit);b.push(hit)
     }
    }
    positive.push({...item,points:a});negative.push({...item,points:b})
   }
   return {n,same,plus:build(positive,level+1),minus:build(negative,level+1)}
  }
  return build(items,0)
 }
 return function render(data,state,camera,phase,clip){
  const view=data.views[0],layers=[],rest={...state}
  for(const name of view.names){
   const faces=state[name].faces
   if(!faces.length||data.styles[name].fill==='wire')continue
   if(!['solid','glass','shaded'].includes(data.styles[name].fill)||data.stages.some(s=>s.name===name))
    throw TypeError('Split paint uses solid, glass or shaded surfaces without reveal stages')
   layers.push([name,faces])
   rest[name]={...state[name],faces:[]}
  }
  if(view.flat||layers.length<2)return base(data,state,camera,phase,clip)
  const key=layers[0][1]
  let entry=cache.get(key)
  if(!entry||entry.layers.length!==layers.length||layers.some(([k,v],i)=>entry.layers[i][0]!==k||entry.layers[i][1]!==v)){
   entry={layers,tree:partition(layers)}
   cache.set(key,entry)
  }
  const [a,b]=camera,c=Math.cos(a),s=Math.sin(a),C=Math.cos(b),S=Math.sin(b)
  const eye=[C*c,C*s,S],out=[]
  function pos(p){
   const [x,y,z]=sub(p,view.center),u=c*x+s*y
   return [view.cx+view.scale*(c*y-s*x),190+view.scale*(S*u-C*z),view.scale*(C*u+S*z)]
  }
  function xy(p){const [x,y]=pos(p);return +x.toFixed(2)+' '+(+y.toFixed(2))}
  function visit(node){
   if(!node)return
   const front=dot(node.n,eye)>0
   visit(front?node.minus:node.plus)
   for(const {name,points,normal} of node.same){
    const style=data.styles[name],shade=style.fill==='shaded'
    let fill=style.color
    if(shade){
     const f=.4+.66*Math.abs(dot(normal,data.light||[-.36,-.48,.8]))
     fill='#'+fill.slice(1).match(/../g).map(h=>Math.min(255,Math.round(parseInt(h,16)*f)).toString(16).padStart(2,'0')).join('')
    }
    out.push({tag:'path',attrs:{'data-object':name,'data-facet':'',d:'M'+points.map(xy).join('L')+'Z',fill,'fill-opacity':style.opacity,stroke:'none'}})
   }
   visit(front?node.plus:node.minus)
  }
  visit(entry.tree)
  const visible=visibility(depth,layers,{},pos)
  for(const [name,faces] of layers){
   const style=data.styles[name]
   if(style.fill==='shaded')continue
   const edges=visible.paths(faces.map(f=>[...f,f[0]]),name)
   for(const side of ['rear','front'])if(edges[side])out.push({tag:'path',attrs:{'data-object':name,'data-depth':side,d:edges[side],stroke:style.color,'stroke-width':style.width*.5,'stroke-opacity':side==='rear'?.14:.65,fill:'none'}})
  }
  return out.concat(base(data,rest,camera,phase,clip))
 }
}
