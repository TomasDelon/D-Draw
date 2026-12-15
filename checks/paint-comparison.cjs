// Isolate paint submission and frame pacing. Both paths use identical preprojected
// paths. No compiler, projection, or pointer processing runs inside the timed loop.
const assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const engines=require('../sdk/node_modules/playwright')
const quantiles=values=>{
 const sorted=values.slice().sort((a,b)=>a-b)
 return [.5,.95].map(q=>+sorted[Math.ceil(q*sorted.length)-1].toFixed(2))
}
async function run(){
 const results=[]
 for(const n of [8,16,32]){
  const source='model();box(-2,2,-2,2,-4,4,'+n+');G=graph((x^2-y^2)/2,-2,2);show(G.glass);orbitCamera(0,360,35)'
  const frames=Array.from({length:24},(_,i)=>sdk.createRevision(source.replace('0,360,',i*15+',360,'),{theme:'dark',format:'static-svg'}).artifact)
  assert.equal(new Set(frames).size,24)
  for(const name of ['chromium','firefox','webkit']){
   const browser=await engines[name].launch()
   try{
    const p=await browser.newPage({offline:true,viewport:{width:640,height:380}})
    await p.setContent('<body style="margin:0">'+frames[0]+'<canvas width="640" height="380"></canvas>')
    const {samples,error,paths}=await p.evaluate(async frames=>{
     const root=document.querySelector('svg'),canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d')
     const paths=Array.from(root.querySelectorAll('path'))
     const commands=frames.map(svg=>{
      const doc=new DOMParser().parseFromString(svg,'image/svg+xml')
      if(doc.querySelectorAll('path').length!==paths.length)throw Error('changing path count')
      return Array.from(doc.querySelectorAll('path'),path=>({
       d:path.getAttribute('d'),stroke:path.getAttribute('stroke'),fill:path.getAttribute('fill'),
       width:Number(path.getAttribute('stroke-width')),alpha:Number(path.getAttribute('stroke-opacity')??path.getAttribute('fill-opacity')??1)
      }))
     })
     ctx.lineJoin=ctx.lineCap='round'
     function paint(mode,i){
      if(mode==='svg'){
       commands[i].forEach((cmd,k)=>{
        const path=paths[k]
        for(const [key,value] of Object.entries({d:cmd.d,stroke:cmd.stroke,fill:cmd.fill,'stroke-width':cmd.width,'stroke-opacity':cmd.alpha,'fill-opacity':cmd.alpha})){
         if(key==='d'||path.getAttribute(key)!==String(value))path.setAttribute(key,value)
        }
       })
       return
      }
      ctx.globalAlpha=1
      ctx.fillStyle=root.querySelector('rect').getAttribute('fill')
      ctx.fillRect(0,0,640,380)
      for(const cmd of commands[i]){
       const path=new Path2D(cmd.d)
       ctx.globalAlpha=cmd.alpha
       if(cmd.fill!=='none'){ctx.fillStyle=cmd.fill;ctx.fill(path)}
       if(cmd.stroke!=='none'){ctx.strokeStyle=cmd.stroke;ctx.lineWidth=cmd.width;ctx.stroke(path)}
      }
     }
     const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve)),samples=[]
     for(const mode of ['svg','canvas','canvas','svg']){
      canvas.style.display=mode==='svg'?'none':'block'
      root.style.display=mode==='svg'?'block':'none'
      let last=await frame()
      for(let j=-4;j<24;j++){
       const start=performance.now()
       paint(mode,(j+24)%24)
       const cost=performance.now()-start
       const time=await frame()
       if(j>=0)samples.push([mode,cost,time-last])
       last=time
      }
     }
     const error=[]
     for(const i of [0,5,11,17,23]){
      const img=new Image()
      img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(frames[i].replace('<svg ', '<svg width="640" height="380" '))
      await img.decode()
      ctx.globalAlpha=1
      ctx.drawImage(img,0,0,640,380)
      const reference=ctx.getImageData(0,0,640,380).data
      paint('canvas',i)
      const candidate=ctx.getImageData(0,0,640,380).data
      let different=0,painted=0
      for(let k=0;k<reference.length;k+=4){
       if(reference[k+2]!==reference[2])painted++
       if(Math.max(...[0,1,2].map(c=>Math.abs(reference[k+c]-candidate[k+c])))>8)different++
      }
      if(painted<1000)throw Error('blank fallback')
      error.push(different/painted)
     }
     return {samples,error,paths:paths.length}
    },frames)
    const result={name,version:browser.version(),n,paths,bytes:Buffer.byteLength(frames[0]),maxMismatch:Math.max(...error)}
    for(const mode of ['svg','canvas']){
     const rows=samples.filter(row=>row[0]===mode)
     result[mode]={submit:quantiles(rows.map(row=>row[1])),interval:quantiles(rows.map(row=>row[2]))}
    }
    console.error(JSON.stringify(result))
    results.push(result)
   }finally{await browser.close()}
  }
 }
 console.log(JSON.stringify(results,null,2))
}
run().catch(e=>{console.error(e);process.exitCode=1})
