const assert=require('node:assert/strict')
const {chromium}=require('../sdk/node_modules/playwright')
const {execFileSync}=require('node:child_process')
const fs=require('node:fs'),path=require('node:path')
const dir=path.resolve(process.env.DDRAW_SDK||'sdk'),sdk=require(dir)
const source='O=(0,0);P=on(O,1,0);segment(O,P);spin(P);time(2)'
function expected(i){
 const a=2*Math.PI*i/24
 return [160+310/7*Math.cos(a),91-310/7*Math.sin(a)]
}
function checkGif(output){
 const data=execFileSync('ffmpeg',['-v','error','-i',output,'-pix_fmt','rgb24','-f','rawvideo','-'],{maxBuffer:6000000})
 const pixels=320*180
 assert.equal(data.length,pixels*24*3)
 for(let i=0;i<24;i++){
  const [x,y]=expected(i)
  let n=0,sx=0,sy=0
  for(let j=0;j<pixels;j++){
   const k=3*(i*pixels+j)
   if(data[k+2]-data[k]<70)continue
   sx+=j%320+.5
   sy+=Math.floor(j/320)+.5
   n++
  }
  assert.ok(n>=3&&Math.hypot(sx/n-x,sy/n-y)<1.5,JSON.stringify({i,n,x,y,cx:sx/n,cy:sy/n}))
 }
}
const out=fs.mkdtempSync(path.resolve('output/dd/formats-'))
async function run(){
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true})
  const requests=[],errors=[]
  page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
  page.on('pageerror',e=>errors.push(e.message))
  for(const format of ['static-svg','interactive-svg','animated-svg','html','inline-svg']){
   const {svg,html,module}=sdk.generateDiagram(format.endsWith('-svg')&&format!=='inline-svg'?source:'vector',{format})
   if(format==='html'){
    await page.goto('about:blank')
    fs.writeFileSync(path.join(out,'vector.html'),html)
    await page.goto(require('node:url').pathToFileURL(path.join(out,'vector.html')).href)
    await page.waitForFunction(()=>window.MathDiagram?.snapshot()||window.diagrams?.[0]?.mode==="interactive",null,{timeout:5000})
   }else if(format==='inline-svg'){
    await page.goto('about:blank')
    const ok=await page.evaluate(async code=>{
     const api=await import('data:text/javascript;charset=utf-8,'+encodeURIComponent(code))
     const div=document.createElement('div')
     document.body.append(div)
     const instance=api.mount(div)
     return instance.mode==='interactive'&&!!instance.api.snapshot()&&!!div.shadowRoot.querySelector('svg')
    },module)
    assert.ok(ok)
   }else{
    await page.goto('data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64'))
    assert.ok(await page.locator('svg circle').count())
    const centers=await page.evaluate(motion=>{
     const root=document.documentElement,p=root.querySelectorAll('circle')[1]
     if(motion)root.pauseAnimations()
     return Array.from({length:motion?24:1},(_,i)=>{
      if(motion)root.setCurrentTime(i/12)
      return [p.cx.animVal.value/2,p.cy.animVal.value/2]
     })
    },format==='animated-svg')
    centers.forEach(([x,y],i)=>{
     const [a,b]=expected(i)
     assert.ok(Math.hypot(x-a,y-b)<.1,JSON.stringify({format,i,x,y,a,b}))
    })
    assert.equal(/<script\b/.test(svg),format==='interactive-svg')
    if(format==='animated-svg'){
     const changed=await page.evaluate(()=>{
      const svg=document.documentElement
      svg.pauseAnimations()
      function circles(t){svg.setCurrentTime(t);return Array.from(svg.querySelectorAll('circle'),p=>p.getBoundingClientRect().x)}
      const start=circles(0)
      return circles(1).some((x,i)=>Math.abs(x-start[i])>50)
     })
     assert.ok(changed)
    }
   }
   console.log(format,Buffer.byteLength(html||module||svg),'bytes')
  }
  for(const format of ['svg','png']){
   const {bytes}=await sdk.renderStatic('vector',{format})
   const size=await page.evaluate(async data=>{
    const img=new Image()
    img.src=data;await img.decode()
    return [img.naturalWidth,img.naturalHeight]
   },'data:image/'+(format==='svg'?'svg+xml':'png')+';base64,'+bytes.toString('base64'))
   assert.ok(size.every(x=>x>0))
   console.log('renderStatic',format,bytes.length,'bytes',size)
  }
  for(const format of ['gif','mp4']){
   const output=path.join(out,'spin.'+format)
   execFileSync(process.execPath,[path.join(dir,'generate-cli.cjs'),format,source,output,'320','12'])
   if(format==='gif')checkGif(output)
   const frames=execFileSync('ffmpeg',['-v','error','-i',output,'-pix_fmt','rgb24','-f','framemd5','-'],{encoding:'utf8'}).split('\n').filter(l=>/^0,/.test(l))
   assert.equal(frames.length,24)
   const distinct=new Set(frames.map(l=>l.split(',').at(-1).trim())).size
   assert.ok(distinct>=20)
   console.log(format,fs.statSync(output).size,'bytes',frames.length,'decoded frames',distinct,'distinct')
  }
  assert.deepEqual(errors,[])
  assert.deepEqual(requests,[])
  console.log('Offline Chromium, no HTTP requests, local FFmpeg and Python export passed')
 }finally{await browser.close();fs.rmSync(out,{recursive:true,force:true})}
}
run().catch(e=>{console.error(e);process.exitCode=1})
