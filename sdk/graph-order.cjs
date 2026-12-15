// Fixed positions stay in their authored slots. Count crossings of straight
// connections between consecutive layers before any arrow bends are applied.
module.exports=function order(spec){
 const layers=spec.layers.map(ids=>ids.slice())
 const fixed=new Set(spec.fixed)
 const depth=new Map(),rank=new Map()
 layers.forEach((ids,i)=>ids.forEach((id,j)=>{depth.set(id,i);rank.set(id,j)}))
 const edges=[]
 for(const {from,to} of spec.edges){
  const step=depth.get(to)-depth.get(from)
  if(Math.abs(step)!==1)throw TypeError('arrange needs connections between consecutive layers')
  edges.push(step>0?[from,to]:[to,from])
 }
 const pairs=[]
 for(let i=0;i<edges.length;i++){
  const [a,b]=edges[i]
  for(let j=0;j<i;j++){
   const [c,d]=edges[j]
   if(depth.get(a)===depth.get(c)&&a!==c&&b!==d)pairs.push([a,b,c,d])
  }
 }
 function cost(){
  let count=0
  for(const [a,b,c,d] of pairs)if((rank.get(a)-rank.get(c))*(rank.get(b)-rank.get(d))<0)count++
  return count
 }
 let before=cost(),after=before
 for(let pass=0;pass<8&&after;pass++){
  const prior=after
  for(const ids of layers){
   let i=-1
   for(let j=0;j<ids.length;j++){
    if(fixed.has(ids[j]))continue
    if(i!==-1){
     const a=ids[i],b=ids[j]
     rank.set(a,j);rank.set(b,i)
     const candidate=cost()
     if(candidate<after){ids[i]=b;ids[j]=a;after=candidate}
     else{rank.set(a,i);rank.set(b,j)}
    }
    i=j
   }
  }
  if(after===prior)break
 }
 return {layers,before,after}
}

// A strict order has one cover edge iff no intermediate element witnesses it.
module.exports.covers=function covers(layers,edges){
 const ids=layers.flat(), rank=new Map(layers.flatMap((layer,i)=>layer.map(v=>[v,i])))
 const reachable=new Map(ids.map(id=>[id,new Set()]))
 for(const {from,to,directed} of edges){
  if(!directed||reachable.get(from).has(to))throw TypeError('Hasse requires distinct directed relations')
  reachable.get(from).add(to)
 }
 for(const via of ids)for(const next of reachable.values()){
  if(next.has(via))for(const end of reachable.get(via))next.add(end)
 }
 if(ids.some(id=>reachable.get(id).has(id)))throw RangeError('Hasse order contains a cycle')
 if(edges.some(e=>rank.get(e.from)>=rank.get(e.to)))throw RangeError('Order layers from lesser to greater')
 return edges.filter(({from,to})=>!ids.some(v=>reachable.get(from).has(v)&&reachable.get(v).has(to)))
}
