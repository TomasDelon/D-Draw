// Lower mathematical shorthand into existing model statements. Never evaluate text.
const {args}=require('./lab-api.cjs')()
module.exports=function author(source){
 const rows=source.split(/[;\n]/).map(s=>s.trim()).filter(Boolean)
 if(!rows.some(s=>/^[a-z]\w*\(x\)\s*=/.test(s))||rows.includes('model()'))return source
 let n=0
 const definitions=new Map(),plots=[],marks=[]
 for(const row of rows){
  const m=/^([a-z]\w*)\(x\)\s*=\s*(.+)$/.exec(row)
  if(!m)continue
  if(definitions.has(m[1]))throw TypeError('Repeated function '+m[1])
  let id
  do id='Function'+(++n);while(source.includes(id))
  definitions.set(m[1],id)
  plots.push(id+'=plot('+m[2]+',-2,2)')
 }
 const replace=name=>definitions.get(name)||name
 function resolve(item){
  const styled=/^(.+\))\.(\w+)$/.exec(item)
  if(styled)return resolve(styled[1])+'.'+styled[2]
  const m=/^(\w+)\((.*)\)$/.exec(item)
  if(!m)return replace(item)
  const a=args(m[2])
  if(['on','at','derivative','roots','extrema','integral','tangent','perpendicular','simplify','exactRoots'].includes(m[1]))a[0]=replace(a[0])
  return m[1]+'('+a.join(',')+')'
 }
 const body=[]
 for(const row of rows){
  if(/^[a-z]\w*\(x\)\s*=/.test(row))continue
  const mark=/^mark\((.*)\)$/.exec(row)
  if(mark){marks.push(resolve(mark[1]));continue}
  const named=/^([A-Z]\w*)\s*=\s*(.*)$/.exec(row)
  body.push(named?named[1]+'='+resolve(named[2]):row)
 }
 const show=body.findIndex(s=>s.startsWith('show('))
 body[show]='show('+args(body[show].slice(5,-1)).map(resolve).concat(marks).join(',')+')'
 return [...plots,...body].join(';')
}
