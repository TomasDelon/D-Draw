// Disposable measurement. Run with Node and js-tiktoken accessible on NODE_PATH.
// Only load the checked-in prototype. Incoming SVG is always inert text.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {getEncoding}=require('js-tiktoken')
const encoding=getEncoding('o200k_base')
const tokens=s=>encoding.encode(s).length
const html=fs.readFileSync(path.join(__dirname,'section-prototype.html'),'utf8')
const moduleText=html.split('<script>')[1].split('</script>')[0]
const renderer=moduleText+'\n'+html.slice(html.indexOf('function bind('),html.indexOf('\nbind(stage,'))+'\n'+html.slice(html.indexOf('function interactive('),html.indexOf('const scenarios='))
const {parse,figure,interactive}=Function(renderer+';return {parse,figure,interactive}')()
const source='cut(sphere(2),1)', edit='.radius'
const modes={static:figure,interactive,animated:v=>figure(v,true)}
const formats=['sidecar','embedded']
const meta=s=>'<metadata id="dd-v1">'+s+'</metadata>'
const pack=(s,mode,format)=>{
 const v=parse(s)
 if(!v)throw Error('invalid source')
 const svg=modes[mode](v)
 return format==='sidecar'?{'figure.svg':svg,'figure.dd':s}:{'figure.svg':svg.replace('>', '>'+meta(s))}
}
function recover(dir,mode){
 const svg=fs.readFileSync(path.join(dir,'figure.svg'),'utf8')
 const side=path.join(dir,'figure.dd')
 const embedded=svg.match(/<metadata id="dd-v1">([^<]+)<\/metadata>/)?.[1]
 const s=fs.existsSync(side)?fs.readFileSync(side,'utf8'):embedded
 if(!s)return 'missing'
 if(!parse(s)||pack(s,mode,embedded?'embedded':'sidecar')['figure.svg']!==svg)return 'conflict'
 return s
}
function roundtrip(files,mode){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'dd-edit-'))
 try{
 for(const [name,value] of Object.entries(files))fs.writeFileSync(path.join(dir,name),value)
 return recover(dir,mode)
 }finally{fs.rmSync(dir,{recursive:true})}
}
for(const mode of Object.keys(modes))for(const format of formats){
 const files=pack(source,mode,format),svg=files['figure.svg']
 const s=roundtrip(files,mode)
 if(s!==source)throw Error('recovery')
 const edited=pack(s+edit,mode,format)
 if(roundtrip(edited,mode)!==source+edit||!edited['figure.svg'].includes('data-radius'))throw Error('edit')
 const lost=roundtrip({'figure.svg':svg.replace(meta(source),'')},mode)
 const direct=roundtrip({...files,'figure.svg':svg.replace('#487498','#000000')},mode)
 if(lost!=='missing'||direct!=='conflict')throw Error('loss detection')
 console.log(mode,format,Object.values(files).reduce((a,v)=>a+Buffer.byteLength(v),0),tokens(svg),tokens(s),tokens(edit),tokens(s+edit),lost,direct)
}
