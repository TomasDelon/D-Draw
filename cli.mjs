// Compile a scientific JSON document or execute a trusted local JS recipe.
import {resolve,parse,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
const args=process.argv.slice(2)
if(!args.length||args.includes('--help')){
  console.log("node cli.mjs figure.json [--dark] [--gif] [--out output]\nnode cli.mjs drawing.mjs [--light] [--svg-only] [--width 1040] [--out output]\nnode cli.mjs --info [component]")
}else if(args[0]==='--info'){
  const {describeComponent}=await import('./Math-Diagrams.mjs')
  console.log(JSON.stringify(describeComponent(args[1]),null,2))
}else{
  const input=resolve(args.shift())
  const json=parse(input).ext==='.json'
  let gif=false,theme=json?'light':'dark',width=1040,raster=!json,dir='output'
  while(args.length){
    const a=args.shift()
    if(a==='--light')theme='light'
    else if(a==='--dark')theme='dark'
    else if(a==='--width'&&!json)width=Number(args.shift())
    else if(a==='--gif'&&json)gif=true
    else if(a==='--out')dir=args.shift()
    else if(a==='--svg-only')raster=false
    else throw Error('Unrecognized option '+a)
  }
  const spec=json?JSON.parse(await readFile(input,'utf8')):null
  if(gif && !(spec?.kind==='curve' && Number.isFinite(spec.at) && Array.isArray(spec.domain))){
    throw TypeError('--gif requires a compact curve with a single at and an explicit domain')
  }
  let xml,labels,png,animation
  if(json && spec?.kind==='graph'){
    const {graphFromSpec,renderGraph}=await import('./graph.mjs')
    const result=renderGraph(graphFromSpec(spec),theme)
    const {checkLabels}=await import('./components/placement.mjs')
    labels=checkLabels(result.scene)
    xml=result.artifact.svg
  }else if(json){
    const {generateDiagram}=await import('./sdk/generation.cjs')
    const result=generateDiagram(spec,{mode:'compiled',theme})
    xml=result.svg
    if(result.geometryWarnings?.length)console.warn(result.geometryWarnings)
    if(gif){
      const {animate}=await import('./media.mjs')
      const [lo,hi]=spec.domain
      animation=await animate(t=>generateDiagram({...spec,at:lo+(1-Math.cos(2*Math.PI*t))*.5*(hi-lo)},
        {mode:'compiled',theme,format:'static-svg'}).svg,{format:'gif',seconds:3,fps:20,width:640})
    }
  }else{
    const api=await import('./Math-Diagrams.mjs')
    const scene=(await import(pathToFileURL(input).href)).default
    if(!scene?.viewBox||!scene?.children)throw TypeError('Default export must be a diagram scene')
    xml=api.svg(scene,{theme})
    labels=api.checkLabels(scene)
    png=api.png
  }
  if(/\bNaN\b|\bInfinity\b|data-mjx-error|<merror\b/.test(xml))throw Error('Invalid math or geometry')
  if(labels&&(labels.issues.length||labels.skipped))console.warn('Review label placement',labels)
  await mkdir(dir,{recursive:true})
  const base=join(dir,parse(input).name)
  await writeFile(base+'.svg',xml)
  console.log(base+'.svg')
  if(animation){
    await writeFile(base+'.gif',animation)
    console.log(base+'.gif')
  }
  if(raster){
    await writeFile(base+'.png',await png(xml,width))
    console.log(base+'.png')
  }
}
