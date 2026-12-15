const fs=require('node:fs'),path=require('node:path')
const {randomInt}=require('node:crypto')
const {chromium}=require('../sdk/node_modules/playwright')
const packages=[require(path.resolve(process.argv[2])),require(process.env.DDRAW_SDK||'../sdk')]
const items={...require('../sdk/examples/verification/networks.json'),
 Section:'cut(sphere(5),3).linked',
 Helix:'frenet(2*cos(t),2*sin(t),t,0,2*pi,0)',
 Surface:'model();G=graph((x^2-y^2)/2,-2,2);show(G.glass);orbitCamera(0,360,35)',
 Tangent:'tangent(sin,0)'}
async function run(){
 const browser=await chromium.launch()
 try{
  const dir=path.resolve(process.argv[3])
  fs.mkdirSync(dir,{recursive:true})
  const key=[]
  const page=await browser.newPage({offline:true})
  for(const [id,[label,src]] of Object.entries(items).entries()){
   const theme=id%2?'dark':'light'
   const first=randomInt(2)
   const pair=[first,1-first].map(n=>packages[n].generateDiagram(src,{theme,format:'static-svg'}).svg)
   const code='pair-'+String(id+1).padStart(2,'0')
   key.push({code,label,current:first?'left':'right',identical:pair[0]===pair[1]})
   for(const width of [365,640,1024]){
    await page.setViewportSize({width:width*2+8,height:width})
    await page.setContent('<style>body{display:flex;align-items:center;margin:0;gap:8px;background:#888}img{width:'+width+'px}</style>'+pair.map(s=>'<img src="data:image/svg+xml;base64,'+Buffer.from(s).toString('base64')+'">').join(''))
    await page.evaluate(()=>Promise.all(Array.from(document.images,i=>i.decode())))
    await page.locator('body').screenshot({path:path.join(dir,code+'-'+width+'.png')})
   }
  }
  fs.writeFileSync(dir+'-key.json',JSON.stringify(key,null,2))
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
