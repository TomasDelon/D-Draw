// Lower concise declarations to ordinary model statements before formula expansion.
const {args}=require('./lab-api.cjs')()
module.exports=function lower(source,legacy=false){
 if(typeof source!=='string'||!/(?:^|[;\n])\s*show\(/.test(source))return source
 if(source.length>8192)throw RangeError('Drawing source must be at most 8192 characters')
 if(/^\s*(?:panels|graph|molecule|truss|circuit|space|data)\(\)/.test(source))return source
 // A visual layer can span several lines without introducing a statement.
 source=source.replace(/([,(])[ \t]*\r?\n\s*/g,'$1').replace(/\r?\n[ \t]*\)/g,')')
 source=require('./model-author.cjs')(source)
 let rows=source.split(/[;\n]/).map(s=>s.trim()).filter(Boolean)
 if(/[(,]\s*drag\(/.test(source))rows=bindDrag(rows,source)
 const {lower,explicit}=require('./drawing-family.cjs').modelSelection(source,rows,legacy)
 if(explicit>=0&&/\b(?:each|size)\(/.test(source))rows=require('./model-each.cjs')(rows)
 else if(!lower)return source
 if(explicit>=0)rows.splice(explicit,1)
 const declarations=[],body=[],functions=new Set()
 const styles={construction:'blue,1.5,.15,solid',auxiliary:'ink,1,.1,dash',focus:'gold,2.4,1,highlight',shaded:'purple,1,1,shaded',glass:'blue,1.1,.18,glass',faint:'teal,1,.10,solid',highlight:'gold,2.4,1,highlight',wire:'blue,1.2,0,wire'}
 // Preserve existing custom swatches named ink or context.
 const roles={ink:'ink,1.8,0,solid',context:'ink,1.15,.06,dash'}
 const driver=[],paint=new Map(),planes=[],shown=new Set()
 let id=0
 function unique(){
  let key
  do key='Inline'+(++id);while(source.includes(key))
  return key
 }
 for(const row of rows){
  const sugar=/^(swatch|labels|sequence)\((.*)\)$/.exec(row)
  if(sugar){
   const a=args(sugar[2])
   if(sugar[1]==='swatch'){
    const [key,...values]=a
    if(!/^[a-z]\w*$/.test(key)||Object.hasOwn(styles,key)||!values.length)throw TypeError('Choose a new style name and color')
    styles[key]=values.join(',')
   }else if(sugar[1]==='labels'){
    body.push('layout()',...a.map(k=>'label('+k+','+k+')'))
   }else{
    a.forEach((action,i)=>{
     const step=/^(draw|fade)\(([A-Z]\w*)\)$/.exec(action)
     if(!step)throw TypeError('Use sequence(draw(A),fade(B))')
     body.push((step[1]==='draw'?'reveal':'fade')+'('+step[2]+','+i/a.length+','+(i+1)/a.length+')')
    })
   }
   continue
  }
  const animation=/^([a-z]\w*)\s*=\s*animate\((.*)\)$/.exec(row)
  if(animation){
   driver.push(animation[1]+'=time('+animation[2].replace(/(\d)s$/,'$1')+')','cycle()')
   continue
  }
  const fn=/^([a-z]\w*)\s*\(\s*x\s*,\s*y\s*\)\s*=/.exec(row)
  if(fn){functions.add(fn[1]);declarations.push(row);continue}
  const clock=/^([a-z]\w*)\s*=\s*time\((.*)\)$/.exec(row)
  if(clock){driver.push(row);continue}
  const move=/^([a-z]\w*)\s*=\s*drag\((.*)\)$/.exec(row)
  if(move){
   const a=args(move[2])
   if(a.length===2)a.unshift('('+a[0]+'+'+a[1]+')/2')
   if(a.length!==3||driver.length)throw TypeError('Use one drag([start,]minimum,maximum)')
   driver.push(move[1]+'=parameter('+a.join(',')+')')
   continue
  }
  const plane=/^([A-Z]\w*)\s*=\s*plane\((.*)\)$/.exec(row)
  if(plane){
   const axis=/^\s*([xyz])\s*=\s*(.+)$/.exec(plane[2])
   const terms=axis?[...'xyz'].map(k=>+(k===axis[1])).concat(axis[2]):args(plane[2])
   planes.push([plane[1],terms[3]])
   body.push(plane[1]+'=plane('+terms.join(',')+')')
   continue
  }
  const out=/^show\((.*)\)$/.exec(row)
  if(out){
   const names=args(out[1]).map(item=>{
    const inline=/^([a-z]\w*\(.*\))\.(\w+)$/.exec(item)
    if(inline){
     const key=unique()
     body.push(key+'='+inline[1])
     item=key+'.'+inline[2]
    }
    const style=/^([A-Z]\w*)\.(\w+)$/.exec(item)
    if(style){
     if(!Object.hasOwn(styles,style[2])&&!Object.hasOwn(roles,style[2]))throw TypeError('Unknown style .'+style[2])
     if(paint.has(style[1]))throw TypeError('Choose one style for '+style[1])
     paint.set(style[1],style[2])
     return style[1]
    }
    if(!/^[a-z]\w*\(.*\)$/.test(item))return item
    const name=unique()
    body.push(name+'='+item)
    return name
   })
   names.forEach(name=>shown.add(name))
   body.push('show('+names.join(',')+')')
   continue
  }
  const graph=/^([A-Z]\w*)\s*=\s*graph\((.*)\)$/.exec(row)
  if(graph){
   const a=args(graph[2])
   if(functions.has(a[0]))a[0]+='(x,y)'
   if(a.length===1)a.push('-2','2')
   body.push(graph[1]+'=graph('+a.join(',')+')')
  }else body.push(row.replace(/=\s*sphere\(/,'=globe(').replace(/^(\w+)\s*=\s*on\(/,'$1=point('))
 }
 for(const [name,style] of paint){
  const key=unique()
  body.push('material('+key+','+(styles[style]??roles[style])+')','use('+name+','+key+')')
 }
 if(driver.length&&!rows.some(row=>row.startsWith('handle('))){
  const target=planes.find(([name,offset])=>shown.has(name)&&offset===driver[0].split('=')[0])
  if(target)body.push('handle('+target[0]+')')
 }
 return [...declarations,'model()',...driver,...body].join(';')
}
// Treat a drag in a named point's argument as an ordinary driver and
// handle. Keep the written program as the editable revision source.
function bindDrag(rows,source){
 const plots=new Map()
 let target,control
 const names=['u','v','s']
 let variable=names.find(n=>!new RegExp('\\b'+n+'\\b').test(source))
 if(!variable){
  let i=1
  do variable='dragValue'+i++;while(source.includes(variable))
 }
 const lowered=rows.map(row=>{
  const m=/^([A-Z]\w*)\s*=\s*(\w+)\((.*)\)$/.exec(row)
  if(!m)return row
  const [,name,op,body]=m
  if(op==='plot')plots.set(name,args(body))
  if(!body.includes('drag('))return row
  const fields=args(body)
  for(const [index,field] of fields.entries()){
   const d=/^drag\((.*)\)$/.exec(field)
   if(!d)continue
   if(target)throw TypeError('Use one inline drag or declare named parameters and handles')
   const values=args(d[1])
   if(values.length===1){
    const plot=plots.get(fields[0])
    if(op!=='at'||index!==1||plot?.length!==3)throw TypeError('Use drag(start,min,max) or at(F,drag(start)) after a plot')
    values.push(plot[1],plot[2])
   }
   if(values.length!==3)throw TypeError('Use drag(start,min,max)')
   target=name
   control=variable+'=drag('+values.join(',')+')'
   fields[index]=variable
  }
  return name+'='+op+'('+fields.join(',')+')'
 })
 if(!target)return rows
 if(rows.some(row=>/^\w+\s*=\s*(?:drag|parameter|steps|choice|time|animate)\(/.test(row)||row.startsWith('handle(')))throw TypeError('An inline drag already defines its driver and handle')
 return [control,...lowered,'handle('+target+')']
}
