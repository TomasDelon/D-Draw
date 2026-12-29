'use strict'
const fs=require('node:fs')
const {compileProgram,composeScene}=require('./scene-program.cjs')
const number=value=>{
 if(typeof value!=='string'||!value.trim()||!Number.isFinite(Number(value)))throw TypeError('Expected a finite number')
 return Number(value)
}
function read(file){
 if(!file?.endsWith('.dd'))throw Error('Use an explicit .dd file')
 return fs.readFileSync(file,'utf8').trim()
}
function machineArgs(args){
 let id
 if(args[0]==='--machine'){
  id=args[1];args=args.slice(2)
  if(!id||!args.length)throw Error('Use --machine name --word text')
 }
 if(args.length&&!(args[0]==='--word'&&(args.length===2||args.length===4&&args[2]==='--times')))
  throw Error('Use --word text [--times 0,1.5,2]')
 const times=args[3]===undefined?undefined:args[3]===''?[]:args[3].split(',').map(number)
 return [args[1],times,id]
}
module.exports=function run(cmd,[file,...args]){
 if(cmd==='bundle'){
  const output=args.shift()
  if(!output?.endsWith('.dd')||!args.length)throw Error('Use bundle main.dd output.dd library.dd [...]')
  const result=composeScene(read(file),args.map(read))
  require('./revision-cli.cjs').writeNew(output,result+'\n')
  return console.log(output)
 }
 if(cmd==='compare'){
  if(args.length!==1)throw Error('Use compare left.dd right.dd')
  return console.log(JSON.stringify(require('./machine-program.cjs').compareMachines(read(file),read(args[0]))))
 }
 let source=read(file)
 if(cmd==='format'){
  if(args.length)throw Error('Use format file.dd')
  return process.stdout.write(require('./scene-program.cjs').formatScene(source))
 }
 if(/^graph\(\s*\)/.test(source)){
  if(cmd==='table')throw Error('Use table with a program or scene containing observe()')
  if(args[0]==='--machine')throw Error('A graph already represents one machine')
  return console.log(JSON.stringify(require('./machine-program.cjs').compileMachine(source)(...machineArgs(args))))
 }
 const start=args.findIndex(a=>a==='--word'||a==='--machine')
 if(start>=0)source=require('./machine-program.cjs').withWord(source,...machineArgs(args.splice(start)))
 let time,samples,sweep,csv=false
 const inputs=Object.create(null)
 for(let i=0;i<args.length;i++){
  const arg=args[i]
  if(arg==='--time'&&time===undefined){time=number(args[++i]);continue}
  if(cmd==='table'){
   if(arg==='--samples'&&samples===undefined){samples=number(args[++i]);continue}
   if(arg==='--sweep'&&sweep===undefined&&args[i+1]){sweep=args[++i];continue}
   if(arg==='--csv'&&!csv){csv=true;continue}
  }
  const pair=/^([A-Za-z]\w*)=(.*)$/.exec(arg)
  if(!pair||Object.hasOwn(inputs,pair[1]))throw Error('Use run source.dd [--time seconds] [name=number ...] with distinct inputs')
  inputs[pair[1]]=number(pair[2])
 }
 if(cmd==='table'){
  const table=require('./scene-program.cjs').programTable(source,{samples,sweep,inputs,time})
  return console.log(csv?[table.columns,...table.rows].map(row=>row.join(',')).join('\n'):JSON.stringify(table))
 }
 console.log(JSON.stringify(compileProgram(source)(time,inputs)))
}

module.exports.machineArgs=machineArgs
