'use strict'
const {execFileSync}=require('node:child_process')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict')
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'ddraw-stdin-'))
const cli=(input,...args)=>execFileSync(process.execPath,[path.join(__dirname,'ddraw.cjs'),...args],{cwd:temp,input,encoding:'utf8',stdio:['pipe','pipe','pipe']})
try{
 const source='torus(2,.7)\n'
 fs.writeFileSync(path.join(temp,'shape.dd'),source)
 for(const mode of ['static','animated','interactive']){
  cli(source,'draw','-',mode+'.svg',mode)
  cli('','draw','shape.dd','file.svg',mode)
  assert.equal(cli('','source',mode+'.svg').trim(),source.trim())
  assert.deepEqual(fs.readFileSync(path.join(temp,mode+'.svg')),fs.readFileSync(path.join(temp,'file.svg')))
  for(const ext of ['svg','json'])fs.rmSync(path.join(temp,'file.'+ext),{force:true})
 }
 assert.throws(()=>cli(' \n','draw','-','empty.svg'),/Expected D Draw source/)
 assert.ok(!fs.existsSync(path.join(temp,'empty.svg')))
}finally{fs.rmSync(temp,{recursive:true,force:true})}
