'use strict'
const {chromium}=require('../sdk/node_modules/playwright'),sdk=require('../sdk'),fs=require('fs')
const modes=process.argv.slice(2).filter(s=>s!=='--budget'&&s!=='--steady')
const budget=process.argv.includes('--budget')
if(!modes.length)modes.push('normal')
if(modes.some(m=>!['normal','native','plain','hidden','layer'].includes(m)))throw Error('Use normal, native, plain, hidden or layer')
;(async()=>{
 const b=await chromium.launch()
 try{
  const p=await b.newPage({viewport:{width:640,height:500},offline:true})
  p.on('pageerror',e=>{throw e})
  for(const name of ['black-hole','sun','earth']){
   const svg=sdk.generateDiagram(fs.readFileSync(__dirname+'/../sdk/examples/worlds/astronomy/'+name+'.dd','utf8'),{format:'interactive-svg',theme:'dark'}).svg
   for(const mode of modes){
    await p.goto('about:blank')
    await p.setContent('<style>body{margin:0}svg{width:640px;height:500px}'+(mode==='plain'?'g{filter:none!important}':mode==='layer'?'g[filter]{will-change:transform}':mode==='hidden'?'svg{visibility:hidden}':'')+'</style>'+(mode==='native'?svg.replaceAll('data-cache="','data-disabled="'):svg))
    if(process.argv.includes('--steady')&&mode==='normal'){
     const start=Date.now()
     await p.waitForFunction(()=>[...document.querySelectorAll('g[data-cache]')].every(g=>g.style.display==='none'&&g.nextElementSibling?.localName==='image'),null,{timeout:8000})
     console.log(name,'paint ready ms',Date.now()-start)
    }
    const result=await p.evaluate(async()=>{
     const times=[]
     for(let i=0;i<42;i++)times.push(await new Promise(requestAnimationFrame))
     const ms=times.slice(6).map((t,i)=>t-times[i+5]).sort((a,b)=>a-b)
     return [ms[18],ms[34]].map(x=>Math.round(x*10)/10)
    })
    console.log(name,mode,...result)
    if(budget&&mode==='normal'&&(result[0]>20||result[1]>34))process.exitCode=1
   }
  }
 }finally{await b.close()}
})()
