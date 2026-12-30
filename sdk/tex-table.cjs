'use strict'
const measure=require('./typeset.cjs')
const ink='#e5ebee',mint='#79d8be',blue='#90caff',amber='#ffc078',muted='#a3afbf'
function picture(w,h){
 if(w>4096||h>4096)throw RangeError('Split the grammar view into smaller examples')
 const out=[`scene(${w},${h},1)`,`rect(0,0,${w},${h},#101010)`]
 const add=(...lines)=>out.push(...lines)
 const tex=(s,x,y,color=ink,size=20)=>add(`tex("${s}",${x},${y},${size},${color})`)
 const source=()=>{
  const text=out.join('\n')
  if(text.length>8192)throw RangeError('The expanded scene exceeds 8192 characters. Shorten the word or grammar.')
  return text
 }
 return {add,tex,source}
}
function table(headers,rows,interactive=false,steps=rows.length){
 const widths=headers.map((s,i)=>Math.ceil(36+20*Math.max(...[s,...rows.map(row=>row[i][0])].map(t=>measure(t).width))))
 const w=widths.reduce((a,b)=>a+b,32),h=90+rows.length*41
 const {add,tex,source}=picture(w,h)
 if(interactive&&steps>1)add(`step=choice(0,0,${steps-1})`)
 add(`rect(16,54,${w-32},1,#546370)`)
 function line(row,y){
  let x=16
  row.forEach(([s,color],i)=>{tex(s,x+widths[i]/2,y,color);x+=widths[i]})
 }
 line(headers.map(t=>[t,blue]),32)
 rows.forEach((row,i)=>{
  const y=79+i*41
  if(i===steps)add(`rect(16,${y-21},${w-32},1,#546370)`)
  if(interactive&&steps>1&&i<steps)add(`onClick(step,${i},"Step ${i+1}")`,`roundRect(16,${y-19},${w-32},38,5,${mint},none,0,.01+.14*(step==${i}))`)
  line(row,y)
  if(interactive&&steps>1&&i<steps)add('end()')
 })
 return source()
}
module.exports={picture,table}
