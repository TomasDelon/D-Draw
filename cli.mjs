// Execute a trusted local JS recipe and export a vector master and preview.
import {resolve,parse,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {svg,png,checkLabels,describeComponent} from './Math-Diagrams.mjs'
const args=process.argv.slice(2)
if(!args.length||args.includes('--help')){
  console.log("node cli.mjs drawing.mjs [--light] [--svg-only] [--width 1040] [--out output]\nnode cli.mjs --info [component]")
}else if(args[0]==='--info'){
  console.log(JSON.stringify(describeComponent(args[1]),null,2))
}else{
  const input=resolve(args.shift())
  let theme='dark',width=1040,raster=true,dir='output'
  while(args.length){
    const a=args.shift()
    if(a==='--light')theme='light'
    else if(a==='--width')width=Number(args.shift())
    else if(a==='--out')dir=args.shift()
    else if(a==='--svg-only')raster=false
    else throw Error('Unrecognized option '+a)
  }
  const {default:scene}=await import(pathToFileURL(input).href)
  if(!scene?.viewBox||!scene?.children)throw TypeError('Default export must be a diagram scene')
  const xml=svg(scene,{theme}),labels=checkLabels(scene)
  if(/\bNaN\b|\bInfinity\b|data-mjx-error|<merror\b/.test(xml))throw Error('Invalid math or geometry')
  if(labels.issues.length||labels.skipped)console.warn('Review label placement',labels)
  await mkdir(dir,{recursive:true})
  const base=join(dir,parse(input).name)
  await writeFile(base+'.svg',xml)
  console.log(base+'.svg')
  if(raster){
    await writeFile(base+'.png',await png(xml,width))
    console.log(base+'.png')
  }
}
