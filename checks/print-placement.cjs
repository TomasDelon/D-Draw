const assert=require('node:assert/strict')
const {chromium}=require('../sdk/node_modules/playwright')
const {execFileSync}=require('node:child_process')
const fs=require('node:fs')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const sources=['O=(0,0);A=(2,0);segment(O,A)','sphere(1)','model();F=plot(x^2,-1,1);show(F)','fn(sin(x))','cut(sphere(5),3).linked','graph();layer(A);layer(B);A->B("x")','molecule();C(0,0);O(1,0);bond(C,O)','space();cube(2)','gallery(trefoil)','field3(-y,x,0).grid(3)','data();histogram();x("Time","ms",0,3);bins(0,1,2,3);values(0.5,1.3,2.4)']
const render=(s,width,paper)=>sdk.publicationSVG(s,{width,paper})
async function run(){
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true})
  const widths=[320,640]
  for(const s of sources)for(const paper of ['transparent','white']){
   const svg=render(s,320,paper)
   const [alpha,ink]=await page.evaluate(async svg=>{
    const img=new Image()
    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
    await img.decode()
    const c=document.createElement('canvas')
    c.width=img.width;c.height=img.height
    const ctx=c.getContext('2d')
    ctx.drawImage(img,0,0)
    const p=ctx.getImageData(0,0,c.width,c.height).data
    let ink=0
    for(let i=0;i<p.length;i+=4)if(p[i+3]>100&&p[i]<165)ink++
    return [p[3],ink]
   },svg)
   assert.equal(alpha,paper==='white'?255:0,s)
   assert.ok(ink>30,s)
  }
  for(const width of widths){
   const file='output/dd/placed-'+width+'.pdf'
   const rows=['transparent','white'].map((paper,i)=>'<div style="position:absolute;left:64px;top:'+(48+i*400)+'px">'+render(sources[0],width,paper)+'</div>')
   await page.setContent('<style>body{margin:0;background:#c8e0f8;-webkit-print-color-adjust:exact}</style>'+rows.join(''))
   const pdf=await page.pdf({path:file,width:'768px',height:'864px',printBackground:true})
   assert.ok(!pdf.includes(Buffer.from('/Subtype /Image')),'unexpected raster fallback')
   const png=execFileSync('pdftoppm',['-singlefile','-r','96','-png',file],{maxBuffer:4000000})
   const result=await page.evaluate(async encoded=>{
    const img=new Image()
    img.src='data:image/png;base64,'+encoded
    await img.decode()
    const c=document.createElement('canvas')
    c.width=img.width;c.height=img.height
    const ctx=c.getContext('2d')
    ctx.drawImage(img,0,0)
    const pixel=(x,y)=>Array.from(ctx.getImageData(x,y,1,1).data).slice(0,3)
    const rects=[48,448].map(y=>{
     const p=ctx.getImageData(0,y,c.width,375).data
     let left=Infinity,right=0,top=Infinity,bottom=0
     for(let j=0;j<p.length;j+=4)if(p[j]<130){
      const x=j/4%c.width,h=Math.floor(j/4/c.width)
      left=Math.min(x,left);right=Math.max(x,right);top=Math.min(h,top);bottom=Math.max(h,bottom)
     }
     return {left,right,top,bottom}
    })
    return {rects,back:pixel(5,5),clear:pixel(70,54),paper:pixel(70,454),outside:pixel(70,444)}
   },png.toString('base64'))
   assert.deepEqual(result.clear,result.back)
   assert.deepEqual(result.outside,result.back)
   assert.deepEqual(result.paper,[255,255,255])
   assert.ok(result.back[0]<230)
   const [a,b]=result.rects
   for(const key of Object.keys(a))assert.ok(Math.abs(a[key]-b[key])<=1)
   const step=width/640
   assert.ok(Math.abs((a.left+a.right)/2-(64+width/2))<2)
   assert.ok(Math.abs((a.top+a.bottom)/2-182*step)<2)
   if(width===320)run.span=a.right-a.left
   else assert.ok(Math.abs(a.right-a.left-2*run.span)<3)
   console.log(width,result)
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
