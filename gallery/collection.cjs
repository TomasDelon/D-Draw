'use strict'
const fs=require('node:fs')
const vm=require('node:vm')
const {study,tools}=require('./quartet.cjs')
const {plane,rows}=require('./new-M.cjs')
const groups={M:'Mathematics',F:'Physics',I:'Engineering',C:'Computer science'}
const plan=fs.readFileSync(__dirname+'/IDEAS.md','utf8').split('\n').filter(l=>/^\| [MFIC]\d/.test(l))
function scene(api){
 const illustration=ILLUSTRATION
 let t=.4
 return {
  move(id,x){t=api.clamp((x-40)/320,0,1)},
  draw(){
   const x=40+320*t
   return '<g transform="translate(10 0) scale(.95)">'+illustration(api,t)+'</g>'+
    '<g opacity=".8">'+api.line(40,303,360,303,api.dim,.85)+api.point(x,303,api.green,'phase')+'</g>'
  }
 }
}
function create(draw,id,title){
 const api=tools(),symbols={}
 const label=api.label
 api.label=(key,...args)=>{
  symbols[key]=({mean:'\\bar{x}',med:'\\widetilde{x}',epsilon:'\\varepsilon'})[key]||(/^(alpha|beta|theta|omega|phi|pi|delta|mu|lambda|sigma|tau|rho|gamma)$/.test(key)?'\\'+key:String(key))
  return label(key,...args)
 }
 const source=id[0]==='M'? `(api,t)=>{const plane=${plane}
 const p=plane(api,t)
 const draw=${draw.toString().replace(/\bevolute\b/g,String(id==='M11-B'))}
 draw(p,t)
 return p.end()}`:String(draw)
 // Serialize the same local function used in the standalone SVG. No gallery input is executed.
 const factory=vm.runInThisContext('('+scene.toString().replace('ILLUSTRATION',()=>source)+')')
 const sample=factory(api)
 for(let step=0;step<=100;step++){
  sample.move('phase',40+320*step/100)
  if(/NaN|undefined|Infinity/.test(sample.draw()))throw Error(id+' invalid at '+step)
 }
 const row=study([factory,title,symbols])
 let rebuilt=''
 vm.runInNewContext(row.source,{process:{stdout:{write:s=>rebuilt=s}}})
 if(rebuilt!==row.svg)throw Error(id+' source mismatch')
 return row
}
module.exports=function collection(keys='MFIC'){
 const results=[]
 for(const key of keys){
  const drawings=key==='M'?rows:require('./new-'+key+'.cjs')
  const sections=plan.filter(l=>l[2]===key)
  if(drawings.length!==sections.length*3)throw Error(key+' count '+drawings.length)
  drawings.forEach((draw,i)=>{
   const [,group,...cols]=sections[Math.floor(i/3)].split('|').map(s=>s.trim())
   const id=group.slice(0,3)+'-'+'ABC'[i%3]
   const title=cols[i%3].split('**')[1].replace(/\.$/,'')
   try{results.push({...create(draw,id,title),id,group,discipline:groups[key]})}
   catch(e){throw Error(id+' '+e.stack)}
  })
 }
 return results
}
