'use strict'
const evaluate=require('./scene-values.cjs')
const library=require('./scene-library.cjs')
const {args}=require('./lab-api.cjs')()
const name=/^[A-Za-z]\w*$/
function check(ok,message){if(!ok)throw TypeError(message)}
function statements(source){
 const roots=[],stack=[roots]
 for(const [i,s] of source.split(/[;\n]/).entries()){
  const line=s.trim()
  if(!line||line.startsWith('//'))continue
  if(line==='end()'){check(stack.length>1,'Unexpected end at '+(i+1));stack.pop();continue}
  const [,id,expr]=line.match(/^(?:([A-Za-z]\w*)\s*=\s*)?(.+)$/)
  let call=expr.match(/^([A-Za-z]\w*)\((.*)\)$/)
  // f(x)+g(y) is an expression, not a call spanning the whole statement.
  if(call){
   let nesting=0
   for(let j=0;j<expr.length-1;j++){
    if(expr[j]==='(')nesting++
    if(expr[j]===')'&&--nesting===0){call=null;break}
   }
  }
  const row={line:i+1,id,expr,op:call?.[1],args:call?.[2]?args(call[2]):[]}
  stack.at(-1).push(row)
  if(['asset','each','samples','scrub','dash','group','mask','clip','handle','stroke','marker','crop','symbol'].includes(row.op)){
   check(stack.length<20,'Too many nested groups')
   stack.push(row.children=[])
  }
 }
 check(stack.length===1,'Missing end()')
 return roots
}
// Bind arithmetic once. Constant subexpressions never enter the frame loop.
function expression(source,scope,emit){
 const tokens=source.match(/#[\da-fA-F]{6}|\d+\.?\d*|\.\d+|[A-Za-z]\w*(?:\.[A-Za-z]\w*)*|\S/g)||[]
 check(tokens.length<=384,'Expression too long')
 let i=0
 function read(min=0){
  const token=tokens[i++]
  let a
  if(token==='-'||token==='+'){
   a=read(3)
   if(token==='-')a=emit('-',[0,a])
  }else if(token==='('){
   a=read()
   check(tokens[i++]===')','Expected )')
  }else if(/^#/.test(token))a=token
  else if(Number.isFinite(Number(token)))a=Number(token)
  else if(tokens[i]==='('){
   i++
   const list=[]
   if(tokens[i]!==')'){
    list.push(read())
    while(tokens[i]===','){i++;list.push(read())}
   }
   check(tokens[i++]===')','Expected ) after '+token)
   check(!['join','pose'].includes(token),'Reserved scene operation')
   a=emit(token,list)
  }else{
   check(token,'Missing expression')
   const [key,...fields]=token.split('.')
   a=scope.get(key)
   for(const field of fields)a=a instanceof Map?a.get(field):undefined
   check(a!==undefined,'Unknown scene reference '+token)
  }
  while(i<tokens.length){
   const op=tokens[i],power={'+':1,'-':1,'*':2,'/':2,'%':2,'^':4}[op]
   if(!(power>=min))break
   i++
   a=emit(op,[a,read(power+(op==='^'?0:1))])
  }
  return a
 }
 const result=read()
 check(i===tokens.length,'Unexpected input in '+source)
 return result
}
function parse(source){
 const rows=statements(source)
 const head=rows.shift()
 check(head?.op==='scene'&&head.args.length===3,'Use scene(width,height,seconds)')
 const [width,height,seconds]=head.args.map(Number)
 check([width,height].every(x=>x>=1&&x<=4096)&&seconds>0&&seconds<=120,'Invalid scene bounds or duration')
 const tables=[];let cyclic=false
 const assets=new Map(),code=[],controls=[],anchors={},signals={},root=[],defs=[]
 const scope=new Map([['duration',seconds],['t',{r:0,type:'number'}],['pi',Math.PI],['none','none']])
 let serial=0,work=0,sampled=0,poster=0,once=false,start=0
 const type=v=>typeof v==='object'?v?.type:typeof v
 function emit(op,a){
  const n=a.length
  if(op==='measure'){
   const weights=a[0]
   check(n===1&&Array.isArray(weights)&&weights.length&&weights.every(v=>Number.isFinite(v)&&v>0),'measure requires positive constant weights')
   const c=[0]
   for(const v of weights)c.push(c.at(-1)+v)
   const sorted=c.map(v=>v/c.at(-1))
   check(tables.length<32&&sorted.every((v,i)=>!i||v>sorted[i-1]),'Invalid cumulative measure')
   return {table:tables.push(sorted)-1}
  }
  if(op==='locate'){
   check(n===2&&Number.isInteger(a[0]?.table)&&type(a[1])==='number','Use locate(measure,fraction)')
   const pair=[a[0].table,a[1]]
   if(typeof a[1]==='number')return require('./scene-tracks.cjs').measured(evaluate,tables)(op,pair)
   check(code.length<16000,'Scene instruction limit')
   return {r:code.push([op,pair]),type:'number'}
  }
  if(op==='item'){check(n===2&&Array.isArray(a[0])&&Number.isInteger(a[1])&&a[1]>=0&&a[1]<a[0].length,'Invalid item index');return a[0][a[1]]}
  if(op==='fade'){
   check(n===5,'Use fade(clock,start,inEnd,outStart,end)')
   return emit('*',[emit('ease',[a[1],a[2],a[0]]),emit('-',[1,emit('ease',[a[3],a[4],a[0]])])])
  }
  if(op==='point'){
   check(n===2&&a.every(x=>type(x)==='number'),'point(x,y) expects coordinates')
   return new Map([['x',a[0]],['y',a[1]]])
  }
  if(op==='sum'&&Array.isArray(a[0])&&n===1)return emit('sum',a[0])
  if(op==='light'||op==='disk'||op==='bounds'){
   const [center,radius,color,intensity]=a
   check(center instanceof Map&&center.has('x')&&center.has('y')&&typeof radius==='number'&&radius>0,'Expected a center and positive radius or width')
   if(op==='light')check(n===4&&type(color)==='string'&&type(intensity)==='number','Use light(point,radius,color,intensity)')
   if(op==='bounds')check(n===3&&typeof color==='number'&&color>0,'Use bounds(point,width,height)')
   if(op==='disk')check(n===2,'Use disk(point,radius)')
   return {shape:op,center,radius,color,intensity}
  }
  if(op==='lit'||op==='inside'){
   const [color,p,region]=op==='lit'?a:[null,...a]
   check(p instanceof Map&&p.has('x')&&p.has('y')&&region?.shape,'Expected point and region or light')
   const dx=emit('-',[p.get('x'),region.center.get('x')])
   const dy=emit('-',[p.get('y'),region.center.get('y')])
   const r=region.radius
   if(op==='inside'){
    check(n===2&&region.shape!=='light','Use inside(point,region)')
    if(region.shape==='bounds')return emit('*',[emit('step',[emit('abs',[dx]),r/2]),emit('step',[emit('abs',[dy]),region.color/2])])
    return emit('step',[emit('hypot',[dx,dy]),r])
   }
   check(n===3&&region.shape==='light','Use lit(color,point,light)')
   const distance=emit('hypot',[dx,dy])
   const amount=emit('*',[region.intensity,emit('ease',[r,0,distance])])
   return emit('tint',[color,region.color,amount])
  }
  if(op==='stop'){
   check((n===2||n===3)&&type(a[0])==='number'&&type(a[1])==='string'&&type(a[2]??1)==='number','Use stop(offset,color,opacity)')
   return {stop:a}
  }
  if(['linear','radial'].includes(op)){
   const size=op==='linear'?4:3,id='p'+serial++
   check(a.length>=size+2&&a.slice(size).every(v=>v?.stop)&&a.slice(0,size).every(v=>type(v)==='number'),'Expected gradient geometry and stops')
   const attrs=Object.fromEntries((size===4?['x1','y1','x2','y2']:['cx','cy','r']).map((k,i)=>[k,a[i]]))
   defs.push({tag:op+'Gradient',attrs:{id,...attrs},children:a.slice(size).map(({stop:[offset,color,alpha=1]})=>({tag:'stop',attrs:{offset,'stop-color':color,'stop-opacity':alpha}}))})
   return 'url(#'+id+')'
  }
  const arity={hypot:2,loopSin:2,step:2,atan2:2,sin:1,cos:1,abs:1,sqrt:1,floor:1,'+':2,'-':2,'*':2,'/':2,'%':2,'^':2,mix:3,ease:3,tint:3,pose:4}
  check(n>0&&(['min','max','join','sum'].includes(op)||op==='pick'&&n>=2||Object.hasOwn(arity,op)&&arity[op]===n),'Unknown scene operation or arity '+op)
  let kind='number'
  if(op==='tint'){
   check(a.slice(0,2).every(v=>type(v)==='string')&&type(a[2])==='number','Use tint(color,color,amount)')
   kind='string'
  }else if(op==='pick'){
   kind=type(a[1])
   check(type(a[0])==='number'&&['number','string'].includes(kind)&&a.slice(1).every(v=>type(v)===kind),'pick needs an index and matching choices')
  }else if(op==='join'){
   check(a.every(v=>['number','string'].includes(type(v))),'Invalid path')
   kind='string'
  }else{
   check(a.every(v=>type(v)==='number'),op+' needs numbers')
   if(op==='pose')kind='string'
  }
  if(op==='loopSin')a.push(seconds)
  if(a.every(v=>typeof v!=='object')){
   const value=evaluate(op,a)
   check(typeof value==='string'?value.length<=(op==='join'?32768:8192):Number.isFinite(value),'Invalid constant in '+op)
   return value
  }
  check(code.length<16000,'Scene instruction limit')
  return {r:code.push([op,a]),type:kind}
 }
 function register(row){
  const [key,...params]=row.args
  check(row.op==='asset'&&!!key&&row.args.every(v=>name.test(v))&&new Set(params).size===params.length&&!assets.has(key),'Invalid or duplicate asset '+key)
  assets.set(key,row)
 }
 function block(rows,env,out,depth=0,numeric=false){
  check(depth<20,'Recursive asset or nesting limit')
  const exports=new Map()
  for(const row of rows){
   if(numeric)check(++sampled<=8192&&row.id&&!row.children&&!['drag','observe','load','start','once','poster','stamp','label','mark','circle','rect','roundRect','ellipse','path'].includes(row.op),'Expected bounded sample expressions')
   else check(++work<=4096,'Scene expansion limit')
   const {id,op,args:a,children}=row
   const value=s=>expression(s,env,emit)
   function bind(v){
    check(id&&!env.has(id),'Expected a new name, got '+id)
    env.set(id,v);exports.set(id,v)
   }
   try{
    check(op||id,'Expected a call or assignment')
    if(op==='asset'){check(!depth,'Define assets at top level');register(row);continue}
    if(op==='load'){
     check(!depth,'Load at top level')
     for(const key of a){
      check(Object.hasOwn(library.assets,key),'Unknown asset '+key)
      for(const def of statements(library.assets[key].source))register(def)
     }
     continue
    }
    if(op==='start'){start=Number(a[0]);check(start>=0&&start<=seconds,'Invalid start time');continue}
    if(op==='poster'){poster=Number(a[0]);check(poster>=0&&poster<=seconds,'Invalid poster time');continue}
    if(op==='once'){once=true;continue}
    if(op==='drag'){
     check(!depth,'Declare controls at top level')
     const [initial,lo,hi]=a.map(Number)
     check(a.length===3&&a.every(v=>Number.isFinite(Number(v)))&&lo<=initial&&initial<=hi&&lo<hi,'Use drag(initial,min,max)')
     controls.push({id,initial,lo,hi})
     bind({r:-controls.length,type:'number'});continue
    }
    if(op==='each'||op==='samples'){
     const [index,count]=a,n=value(count)
     const limit=op==='samples'?1024:256
     check(name.test(index)&&Number.isInteger(n)&&n>=1&&n<=limit,'Use '+op+'(i,count) with 1 to '+limit+' entries')
     if(op==='samples')check(id,'samples requires a binding')
     const columns=new Map()
     for(let i=0;i<n;i++){
      const local=new Map(env);local.set(index,i)
      for(const [key,v] of block(children,local,out,depth+1,op==='samples')){
       if(!columns.has(key))columns.set(key,[])
       columns.get(key).push(v)
      }
     }
     if(id)bind(columns)
     continue
    }
    if(assets.has(op)){
     const def=assets.get(op),params=def.args.slice(1)
     check(a.length===params.length,op+' expects '+params.join(', '))
     const local=new Map([['duration',seconds],['t',scope.get('t')],['pi',Math.PI],['none','none']])
     params.forEach((p,i)=>local.set(p,value(a[i])))
     const fields=block(def.children,local,out,depth+1,numeric)
     if(id){
      bind(fields)
      if(!depth)for(const [k,v] of fields)if(v instanceof Map&&v.has('x')&&v.has('y'))anchors[id+'.'+k]=[v.get('x'),v.get('y')]
     }
     continue
    }
    if(op==='observe'){
     check(name.test(a[0])&&a.length===2,'Use observe(name,value)')
     const v=value(a[1]);check(['number','string'].includes(type(v)),'Observe a scalar');signals[a[0]]=v;continue
    }
    if(id&&!['mask','clip','marker','symbol'].includes(op)){bind(value(row.expr));continue}
    const node=(tag,attrs,where=out)=>{
     check(Object.values(attrs).every(v=>['number','string'].includes(type(v))),'Expected a scalar attribute on '+tag)
     const item={tag,attrs,children:[]};where.push(item);return item
    }
    const group=attrs=>block(children,new Map(env),node('g',attrs).children,depth+1)
    if(op==='symbol'){
     const key='p'+serial++
     block(children,new Map(env),node('g',{id:key},defs).children,depth+1)
     bind({symbol:key})
    }else if(op==='stamp'){
     const target=value(a[0])
     check(target?.symbol&&a.length===6,'Use stamp(symbol,x,y,angle,scale,opacity)')
     node('use',{href:'#'+target.symbol,transform:emit('pose',a.slice(1,5).map(value)),opacity:value(a[5])})
    }else if(op==='marker'){
     check(a.length===4,'Use marker(width,height,refX,refY)')
     const key='p'+serial++
     bind('url(#'+key+')')
     const [markerWidth,markerHeight,refX,refY]=a.map(value)
     block(children,new Map(env),node('marker',{id:key,orient:'auto',markerUnits:'userSpaceOnUse',markerWidth,markerHeight,refX,refY},defs).children,depth+1)
    }else if(op==='stroke'){
     check(['round','butt','square'].includes(a[0])&&['round','bevel','miter'].includes(a[1]),'Use stroke(cap,join[,endMarker])')
     group({'stroke-linecap':a[0],'stroke-linejoin':a[1],...a[2]?{'marker-end':value(a[2])}:{}})
    }else if(op==='crop'){
     group({'clip-path':value(a[0])})
    }else if(op==='mask'||op==='clip'){
     const key='p'+serial++
     bind('url(#'+key+')')
     block(children,new Map(env),node(op==='mask'?'mask':'clipPath',{id:key},defs).children,depth+1)
    }else if(op==='group'){
     check(a.length===5||a.length===6,'Use group(x,y,angle,scale,opacity[,mask])')
     group({transform:emit('pose',a.slice(0,4).map(value)),opacity:value(a[4]),...a[5]?{mask:value(a[5])}:{}})
    }else if(op==='scrub'){
     const span=value(a[1])
     check(a.length===2&&['x','y'].includes(a[0])&&Number.isFinite(span)&&span!==0,'Use scrub(axis,signedTravel)')
     cyclic=true
     group({'data-span':span,'data-axis':a[0],cursor:a[0]==='x'?'ew-resize':'ns-resize'})
    }else if(op==='dash'){
     const parts=a.map(value)
     check(parts.length&&parts.every(v=>Number.isFinite(v)&&v>0),'Invalid dash pattern')
     group({'stroke-dasharray':parts.join(' ')})
    }else if(op==='handle'){
     const control=controls.findIndex(c=>c.id===a[0])
     check(control>=0&&['x','y'].includes(a[1]),'Use handle(dragName,x or y)')
     group({'data-control':control,'data-axis':a[1],cursor:a[1]==='x'?'ew-resize':'ns-resize'})
    }else if(op==='label'||op==='mark'){
     check(a.length===5&&/^[A-Za-z0-9_+^-]{1,32}$/.test(a[0]),'Use label(symbol,x,y,size,color)')
     const glyphs=op==='mark'?library.marks:library.labels
     const chemical=Object.hasOwn(glyphs,a[0])
     check(op!=='mark'||chemical,'Unknown typeset mark '+a[0])
     const scale=emit('/',[value(a[3]),chemical?1000:23])
     const el=node('g',{transform:emit('pose',[value(a[1]),value(a[2]),0,scale]),color:value(a[4])})
     el.glyph=chemical?glyphs[a[0]]:require('./model-mark-type.cjs')(a[0],serial++)
    }else{
     const geometry={circle:['cx','cy','r'],ellipse:['cx','cy','rx','ry'],rect:['x','y','width','height']}
     let tag=op,attrs={},rest
     if(op==='roundRect'){
      tag='rect'
      geometry.roundRect=['x','y','width','height','rx']
     }
     if(op==='path'){
      const d=[]
      for(const cmd of a.slice(4)){
       const trace=cmd.match(/^(trace|reverse)\((.*)\)$/)
       if(trace){
        const arr=args(trace[2]).map(value),[xs,ys]=arr
        check(arr.length===2&&arr.every(v=>Array.isArray(v)&&v.every(k=>type(k)==='number'))&&xs.length===ys.length,'Expected paired numeric columns')
        check(d.length+3*xs.length<=8192,'Path sample limit')
        for(let i=0;i<xs.length;i++){
         const j=trace[1]==='reverse'?xs.length-1-i:i
         d.push(d.length?'L':'M',xs[j],ys[j])
        }
        continue
       }
       const m=cmd.match(/^([MLlCQZ])\((.*)\)$/)
       check(m,'Expected path commands M,L,l,C,Q,Z')
       const coords=m[2]?args(m[2]).map(value):[]
       check(coords.length==={M:2,L:2,l:2,C:6,Q:4,Z:0}[m[1]]&&coords.every(v=>type(v)==='number'),'Invalid path coordinates')
       d.push(m[1],...coords)
      }
      check(d[0]==='M','Start a path with M')
      attrs.d=emit('join',d);rest=a.slice(0,4).map(value)
     }else{
      check(Object.hasOwn(geometry,op),'Unknown scene instruction '+op)
      const keys=geometry[op]
      keys.forEach((k,i)=>attrs[k]=value(a[i]))
      rest=a.slice(keys.length).map(value)
     }
     check(rest.length>=1&&rest.length<=4,'Expected fill[,stroke,width,opacity]')
     const [fill,stroke='none',width=0,opacity=1]=rest
     check(type(fill)==='string'&&type(stroke)==='string'&&type(width)==='number'&&type(opacity)==='number','Invalid paint')
     node(tag,{...attrs,fill,stroke,'stroke-width':width,opacity})
    }
   }catch(e){throw TypeError('Scene line '+row.line+': '+e.message)}
  }
  return exports
 }
 block(rows,scope,root)
 check(!cyclic||(!controls.length&&!once),'scrub requires a looping scene without scalar handles')
 return {spec:{tables,cyclic,kind:'scene',width,height,seconds,root,defs,code,controls,anchors,signals,poster,start,once},seconds}
}
module.exports={parse,renderer:require('./scene-renderer.cjs'),listAssets:()=>Object.entries(library.assets).map(([name,{source,...meta}])=>({name,...meta}))}
