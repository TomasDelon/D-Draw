// Verify the downloadable Studio file in isolation with network disabled.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const sdk=require('../sdk')
const {version}=require('../sdk/package.json')
const dir=path.resolve(__dirname,'../output',process.argv.includes('--candidate')?'candidate':'release','v'+version)
const file='D-Draw-Studio.html'
const checksums=fs.readFileSync(path.join(dir,'SHA256SUMS'),'utf8').trim().split('\n')
for(const name of [file,'d-draw-'+version+'.tgz']){
 const hash=createHash('sha256').update(fs.readFileSync(path.join(dir,name))).digest('hex')
 assert.ok(checksums.includes(hash+'  '+name))
}
const triangle=fs.readFileSync(path.join(__dirname,'../README.md'),'utf8').split('```text\n')[1].split('```')[0].trim()
async function main(){
 const browser=await require('../sdk/node_modules/playwright').chromium.launch()
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'ddraw-html-'))
 try{
  const target=path.join(tmp,file)
  fs.copyFileSync(path.join(dir,file),target)
  const page=await browser.newPage({offline:true})
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url())})
  await page.goto(pathToFileURL(target).href)
  for(const src of ['torus(2,.7)',triangle,'graph();mathjax();layer(q_0);layer(q_1);initial(q_0);final(q_1);q_0->q_1("\\varepsilon");nfa("")']){
   const svg=await page.evaluate(async src=>(await window.dd.compile(src,'interactive-svg','dark')).portable,src)
   assert.equal(sdk.recoverRevision(svg).manifest.source.input,src)
   assert.equal(await page.evaluate(async svg=>(await window.dd.recover(svg)).input,svg),src)
  }
  assert.deepEqual(errors,[])
  console.log('Release hashes, offline Studio, README drawings, MathJax and portable SVG recovery passed')
 }finally{await browser.close();fs.rmSync(tmp,{recursive:true,force:true})}
}
main().catch(e=>{console.error(e);process.exitCode=1})
