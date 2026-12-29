// Run from a checkout with the SDK build dependencies installed.
'use strict'
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {execFileSync}=require('node:child_process')
const {createHash}=require('node:crypto')
const assert=require('node:assert/strict')
const root=path.resolve(__dirname,'..'),sdk=path.join(root,'sdk')
const {version}=require('../sdk/package.json')
const out=path.join(root,'output',process.argv.includes('--candidate')?'candidate':'release','v'+version)
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'ddraw-release-'))
const npm=(cwd,...args)=>execFileSync(process.env.npm_execpath?process.execPath:'npm',
 [...(process.env.npm_execpath?[process.env.npm_execpath]:[]),...args],
 {cwd,encoding:'utf8',env:{...process.env,NODE_PATH:'',npm_config_audit:'false',npm_config_fund:'false'}})
try{
 assert.deepEqual(fs.readFileSync(path.join(root,'LICENSE')),fs.readFileSync(path.join(sdk,'LICENSE')))
 execFileSync(process.execPath,['scripts/studio-build.cjs'],{cwd:sdk,stdio:'inherit'})
 const [pkg]=JSON.parse(npm(sdk,'pack','--json','--offline','--ignore-scripts','--pack-destination',tmp))
 for(const name of ['LICENSE','MathJax-LICENSE.txt','THIRD-PARTY-NOTICES.md','ddraw.cjs','generate-cli.cjs'])
  assert(pkg.files.some(f=>f.path===name),name)
 const archive='d-draw-'+version+'.tgz'
 fs.renameSync(path.join(tmp,pkg.filename),path.join(tmp,archive))
 const files=[archive,'D-Draw-Studio.html']
 const notices=['LICENSE','THIRD-PARTY-NOTICES.md','MathJax-LICENSE.txt'].map(f=>fs.readFileSync(path.join(sdk,f),'utf8')).join('\n')
 const html=fs.readFileSync(path.join(sdk,'output/studio/index.html'),'utf8')
 fs.writeFileSync(path.join(tmp,files[1]),html+'\n<!--\n'+notices.replaceAll('--','- -')+'\n-->\n')
 npm(tmp,'install','--global','--prefix',path.join(tmp,'tools'),'--offline','--ignore-scripts','./'+archive)
 const windows=process.platform==='win32'
 const bin=path.join(tmp,'tools',windows?'':'bin')
 const run=(cmd,...args)=>execFileSync(path.join(bin,cmd+(windows?'.cmd':'')),args,
  {cwd:tmp,encoding:'utf8',shell:windows,env:{...process.env,NODE_PATH:''}}).trim()
 for(const cmd of ['ddraw','math-diagrams'])assert.equal(run(cmd,'--version'),version)
 assert.match(run('ddraw','help','surfaces'),/ddraw draw/)
 const source='torus(2,.7)'
 run('ddraw','draw',source,'donut.svg','interactive')
 assert.equal(run('ddraw','source','donut.svg'),source)
 execFileSync(path.join(bin,windows?'ddraw.cmd':'ddraw'),['draw','-','piped.svg','interactive'],
  {cwd:tmp,input:source+'\n',shell:windows,env:{...process.env,NODE_PATH:''}})
 assert.deepEqual(fs.readFileSync(path.join(tmp,'piped.svg')),fs.readFileSync(path.join(tmp,'donut.svg')))
 fs.writeFileSync(path.join(tmp,'altitude.dd'),run('ddraw','studies','altitude'))
 for(const mode of ['static','animated'])run('ddraw','draw','altitude.dd',mode+'.svg',mode)
 const hashes=files.map(f=>createHash('sha256').update(fs.readFileSync(path.join(tmp,f))).digest('hex')+'  '+f)
 fs.writeFileSync(path.join(tmp,'SHA256SUMS'),hashes.join('\n')+'\n')
 fs.mkdirSync(out,{recursive:true})
 for(const f of [...files,'SHA256SUMS'])fs.copyFileSync(path.join(tmp,f),path.join(out,f))
 console.log('Offline install and CLI checks passed',out)
}finally{fs.rmSync(tmp,{recursive:true,force:true})}
