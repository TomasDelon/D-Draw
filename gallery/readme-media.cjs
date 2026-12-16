'use strict'
const {chromium}=require('../sdk/node_modules/playwright')
const {sampleDrawing}=require('../sdk')
const {execFileSync}=require('node:child_process')
const fs=require('node:fs'),path=require('node:path')
async function main(){
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({viewport:{width:520,height:390}})
  const dir=path.join(__dirname,'../docs/preview')
  fs.mkdirSync(dir,{recursive:true})
  for(const [name,phase] of Object.entries({lorenz:0,membrane:.16,caustic:.21,disk:.34,salts:.4,press:.29})){
   const source=fs.readFileSync(path.join(__dirname,'../sdk/examples/scenes/'+name+'.dd'),'utf8')
   async function render(t,file){
    const {svg}=sampleDrawing(source,t,{theme:'dark'})
    await page.setContent('<style>body{margin:0;background:#101010}img{width:100%;height:100%}</style><img src="data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')+'">')
    await page.evaluate(()=>document.images[0].decode())
    await page.screenshot({path:file})
   }
   if(name!=='press'){await render(phase,dir+'/'+name+'.png');continue}
   const frames=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'dd-media-'))
   try{
    const fps=15,n=Math.round(fps*Number(source.match(/scene\(\d+,\d+,([\d.]+)/)[1]))
    for(let i=0;i<n;i++)await render(i/n,frames+'/'+i+'.png')
    execFileSync('ffmpeg',['-loglevel','error','-y','-framerate',String(fps),'-i',frames+'/%d.png','-filter_complex','[0:v]split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=bayer','-loop','0',dir+'/'+name+'.gif'])
   }finally{fs.rmSync(frames,{recursive:true,force:true})}
  }
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
