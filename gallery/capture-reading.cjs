'use strict'
const fs=require('node:fs')
const assert=require('node:assert/strict')
const {chromium}=require('../sdk/node_modules/playwright')
const {read}=require('./language.cjs')
const {generateDiagram}=require('../sdk')
const sha=value=>require('node:crypto').createHash('sha256').update(value).digest('hex')
const before=process.argv[2]==='before'
const poses=[
 ['C02-C',before?['steps(1,','steps(2,']:['steps(0,','steps(1,']],
 ['F06-A',['parameter(1.18,','parameter(.4,']],
 ['C01-A',['choice(9,','choice(8,'],['steps(1,','steps(3,']],
 ['M02-B',['steps(2,','steps(1,'],['choice(4,','choice(1,']]
]
async function run(){
 const out=__dirname+'/../output/pilot-check/'+(process.argv[2]||'reading')
 fs.mkdirSync(out,{recursive:true})
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true,viewport:{width:420,height:420}})
  const record={browser:browser.version(),images:{}},errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  for(const [index,[id,...edits]] of poses.entries()){
   let source=before?require('node:child_process').execFileSync('git',['show','5e1c08b:gallery/studies/atlas/'+id+'.dd'],{cwd:__dirname,encoding:'utf8'}).trim():read(id,'atlas')
   for(const state of ['initial','other']){
    if(state==='other')for(const [from,to] of edits){
     assert(source.includes(from),id+' missing '+from)
     source=source.replace(from,to)
    }
    const {svg}=generateDiagram(source,{theme:'dark',format:'interactive-svg'})
    await page.setContent('<style>body{background:#101010;margin:0}</style>'+svg)
    const key=state+(index+1)
    const bytes=await page.locator('svg').first().screenshot({path:out+'/'+key+'.png'})
    record.images[key]={id,source:sha(source),svg:sha(svg),png:sha(bytes)}
   }
  }
  assert.deepEqual(errors,[])
  fs.writeFileSync(out+'/record.json',JSON.stringify(record,null,2)+'\n')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
