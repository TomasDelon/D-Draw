// Memory belongs to the trace. An edge label is a transition, never executable code.
function execute(spec){
 const {algorithm,args:[word,bottom,limit]}=spec.query
 const pushdown=algorithm==='stack',start=spec.nodes.find(n=>n.initial)
 if(!start)throw TypeError('Declare an initial state')
 const final=new Set(spec.nodes.filter(n=>n.final).map(n=>n.id))
 const transitions=new Map()
 for(const {from,to,label,directed,id} of spec.edges){
  const match=pushdown?/^([a-zA-Z0-9_ε]),([a-zA-Z0-9_])→([a-zA-Z0-9_]{1,4}|ε)$/.exec(label)
   :/^([a-zA-Z0-9_])→([a-zA-Z0-9_]),([LRS])$/.exec(label)
  if(!directed||!match)throw SyntaxError('Transition '+id+' expects '+(pushdown?'a,Z→AZ or ε,Z→ε':'1→0,R or _→1,S'))
  const [,read,second,third]=match
  const key=from+':'+(pushdown?second:'')
  if(!transitions.has(key))transitions.set(key,new Map())
  const row=transitions.get(key)
  if(row.has(read)||row.has('ε')||read==='ε'&&row.size)throw TypeError('Use deterministic transitions from '+from)
  row.set(read,{id,to,read,second,third})
 }
 const cells=Object.fromEntries([...word].map((c,i)=>[i,c]).filter(([,c])=>c!=='_'))
 const steps=[],seen=new Set()
 let cursor=0,stack=bottom,head=0,state=start.id,edge
 function done(stop){
  steps.at(-1).stop=stop
  return {algorithm,word,steps,stop,accepted:stop==='accept'?true:stop==='reject'?false:null}
 }
 for(;;){
  const memory=pushdown?{cursor,stack}:{head,cells:{...cells}}
  steps.push({states:[state],edges:edge?[edge]:[],...memory})
  if(final.has(state)&&(!pushdown||cursor===word.length))return done('accept')
  const row=transitions.get(state+':'+(pushdown?stack[0]:''))
  const move=row?.get(pushdown?word[cursor]:cells[head]??'_')??row?.get('ε')
  if(!move)return done('reject')
  const key=JSON.stringify([state,memory])
  if(seen.has(key))return done('cycle')
  if(steps.length>limit)return done('limit')
  seen.add(key)
  if(pushdown){
   if(move.read!=='ε')cursor++
   stack=(move.third==='ε'?'':move.third)+stack.slice(1)
  }else{
   if(move.second==='_')delete cells[head]
   else cells[head]=move.second
   head+=({L:-1,R:1,S:0})[move.third]
  }
  state=move.to
  edge=move.id
 }
}

function panel(walk,framed,width,height,colors,text,scale){
 const stack=walk.algorithm==='stack',cell=30*scale
 const slots=Math.min(13,Math.floor((width-80)/cell)),mid=Math.floor(slots/2)
 const next=height+Math.ceil((stack?3.5:2.5)*cell)
 framed=framed.replace('viewBox="0 0 '+width+' '+height+'"','viewBox="0 0 '+width+' '+next+'"')
  .replace('<rect width="'+width+'" height="'+height+'"','<rect width="'+width+'" height="'+next+'"')
 function marker(i){
  const step=walk.steps[i]
  let marks=''
  function row(y,anchor,symbol,first,last,name){
   const start=Math.max(first,Math.min(anchor-mid,last-slots+1))
   const count=Math.min(last-first+1,slots)
   for(let j=0;j<count;j++){
    const index=start+j,x=width/2+(j-(count-1)/2)*cell
    const active=index===anchor
    const color=active?colors.secondary:colors.muted
    marks+='<rect data-'+name+'="'+index+'" x="'+(x-cell/2)+'" y="'+(y-cell/2)+'" width="'+cell+'" height="'+cell+'" fill="'+color+'" fill-opacity="'+(active?.16:0)+'" stroke="'+color+'" stroke-width="'+(active?2:.65)+'"/>'
    marks+=text(symbol(index),[x,y],.58*cell,active?colors.secondary:colors.ink)
   }
   for(const side of [-1,1])if(side<0?start>first:start+count<=last)
    marks+=text('…',[width/2+side*(count+1)*cell/2,y],cell*.56,colors.muted)
  }
  if(stack){
   row(height+cell*.65,step.cursor,k=>walk.word[k]??'⊣',0,walk.word.length,'input')
   row(height+cell*2,0,k=>step.stack[k]??'∅',0,Math.max(0,step.stack.length-1),'stack')
  }else{
   row(height+cell*.8,step.head,k=>step.cells[k]??'□',step.head-mid,step.head+slots-mid-1,'tape')
   marks+=text(String(step.head),[width/2+(mid-(slots-1)/2)*cell,height+cell*1.78],cell*.48,colors.secondary)
  }
  if(step.stop){
   const d={accept:'M-7 0l5 5 10 -11',reject:'M-6 -6L6 6M-6 6L6 -6',cycle:'M5 -5a7 7 0 1 0 2 6M0 -5h6v-6',limit:'M-7 0h1M0 0h1M7 0h1'}[step.stop]
   marks+='<path d="'+d+'" stroke="'+(step.stop==='accept'?colors.secondary:colors.warning)+'" stroke-width="2.1" stroke-linecap="round" fill="none" transform="translate('+(width-26)+' '+(next-cell*.5)+') scale('+scale+')"/>'
  }
  return '<g data-memory="'+walk.algorithm+'" data-position="'+(step.cursor??step.head)+'" data-stop="'+(step.stop||'')+'">'+marks+'</g>'
 }
 return {framed,marker}
}
module.exports={execute,panel}
