// Lower finite collections to the ordinary graph layout and selection machinery.
module.exports=function discrete(kind,args,readLabel){
 const collection={kind},layers=[],nodes=[],edges=[]
 function integer(s,min,max){
  if(!/^-?\d+$/.test(s)||+s<min||+s>max)throw RangeError('Expected integer from '+min+' to '+max)
  return +s
 }
 function node(id,label,depth,selected=false){
  if(nodes.length>=64)throw RangeError('Use at most 64 generated vertices')
  nodes.push({id,label:String(label),selected})
  ;(layers[depth]??=[]).push(id)
 }
 function edge(from,to){
  edges.push({id:from+'-'+to,from,to,directed:false,label:'',role:'muted',style:'solid',bend:null,side:null})
 }
 if(kind==='residues'){
  const [m,...values]=args,n=integer(m,2,64)
  if(values.length>128)throw RangeError('Use at most 128 representatives')
  const classes=collection.classes=Array.from({length:n},()=>[])
  for(const s of values){
   const x=integer(s,-1e9,1e9)
   classes[(x%n+n)%n].push(x)
  }
  for(let i=0;i<n;i++){
   node('r'+i,i,0,!!classes[i].length)
   if(n>2||!i)edge('r'+i,'r'+((i+1)%n))
  }
  return {collection,layers,nodes,edges,layout:'circle'}
 }
 if(args.length!==1)throw SyntaxError(kind+' requires one argument')
 if(kind==='factor'){
  const primes=collection.primes=[]
  function split(n,id,depth){
   let a=Math.floor(Math.sqrt(n))
   while(n%a)a--
   const prime=a===1
   node(id,n,depth,prime)
   if(prime){primes.push(n);return}
   // Balance the prime factors to avoid an unnecessarily deep chain.
   const b=n/a
   for(const [suffix,x] of [['L',a],['R',b]]){
    edge(id,id+suffix)
    split(x,id+suffix,depth+1)
   }
  }
  split(integer(args[0],2,1000000),'f',0)
  return {collection,layers,nodes,edges,layout:'tree'}
 }
 const items=collection.items=[]
 function emit(item){
  if(items.length>=64)throw RangeError('Use at most 64 distinct objects')
  items.push(item)
 }
 if(kind==='partitions'){
  function visit(rest,max,parts){
   if(!rest)return emit({label:parts.join('+'),parts})
   for(let n=Math.min(rest,max);n;n--)visit(rest-n,n,[...parts,n])
  }
  visit(integer(args[0],1,32),32,[])
 }else{
  const word=readLabel(args[0],8)
  if(!/^[a-zA-Z0-9]+$/.test(word))throw TypeError('Use a nonempty word of letters and digits')
  const indices=Array.from(word,(_,i)=>i)
  const action=collection.action=[indices]
  if(kind!=='permutations'){
   for(let k=1;k<word.length;k++)action.push(indices.map(i=>(i+k)%word.length))
   if(kind==='bracelets')action.push(...action.map(row=>row.slice().reverse()))
  }
  const seen=new Set()
  function visit(prefix,rest){
   if(rest){
    for(const c of new Set(rest))visit(prefix+c,rest.replace(c,''))
   }else if(!seen.has(prefix)){
    const images=action.map(row=>row.map(i=>prefix[i]).join(''))
    const orbit=[...new Set(images)]
    for(const x of orbit)seen.add(x)
    emit({label:prefix,orbit,stabilizer:images.flatMap((x,i)=>x===prefix?[i]:[])})
   }
  }
  visit('',[...word].sort().join(''))
 }
 const columns=Math.ceil(Math.sqrt(items.length))
 items.forEach((item,i)=>node('v'+i,item.label,Math.floor(i/columns)))
 return {collection,layers,nodes,edges,layout:'down'}
}

module.exports.modular=function modular(collection,operation){
 const n=collection.classes.length
 if(n>12)throw RangeError('Operation tables support moduli through 12')
 const residues=Array.from({length:n},(_,i)=>i)
 const units=[],zeroDivisors=[]
 for(let a=1;a<n;a++){
  const inverse=residues.find(b=>a*b%n===1)
  if(inverse)units.push([a,inverse])
  else zeroDivisors.push([a,residues.find(b=>b&&a*b%n===0)])
 }
 const table=residues.map(a=>residues.map(b=>(operation==='multiply'?a*b:a+b)%n))
 Object.assign(collection,{units,zeroDivisors,field:!zeroDivisors.length,operation,table})
}

module.exports.panel=function panel({table,operation,units},x,height,cell,text,colors){
 const n=table.length,top=(height-n*cell)/2,sz=.55*cell
 const color=i=>!i?colors.muted:units.some(([a])=>a===i)?colors.secondary:colors.warning
 let marks=text(operation==='multiply'?'×':'+',[x,top],sz,colors.ink)
 table.forEach((row,i)=>{
  const d=(i+1)*cell
  marks+=text(String(i),[x,top+d],sz,color(i))+text(String(i),[x+d,top],sz,color(i))
  row.forEach((v,j)=>{
   const focus=operation==='multiply'&&i&&j&&v<2
   marks+=text(String(v),[x+(j+1)*cell,top+d],sz,focus?color(i):colors.ink,
    'data-cell="'+i+','+j+'"'+(focus?' font-weight="bold"':''))
  })
 })
 const start=-cell/2,end=(n+.5)*cell
 const rule='<path d="M'+(x+cell/2)+' '+(top+start)+'V'+(top+end)+'M'+(x+start)+' '+(top+cell/2)+'H'+(x+end)+'" stroke="'+colors.muted+'" opacity=".5"/>'
 return rule+marks
}
