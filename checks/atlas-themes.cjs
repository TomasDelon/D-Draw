'use strict'
// Check the shipped worker, not a second copy of the Studio implementation.
// The worker and the website's palettes are trusted local build products.
// No authored drawing is passed to the JavaScript parser.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {gunzipSync}=require('node:zlib')
const {createHash}=require('node:crypto')
const sdk=require('../sdk')
const site=path.resolve(__dirname,'../output/gallery/site')
const html=fs.readFileSync(path.join(site,'index.html'),'utf8')
const rows=JSON.parse(html.split('const {rows,palette,library}=')[1].split('\n')[0]).rows
const asset=html.match(/data-url="compiler-([a-f0-9]{64})\.bin"/)[1]
const bytes=fs.readFileSync(path.join(site,'compiler-'+asset+'.bin'))
assert.equal(createHash('sha256').update(bytes).digest('hex'),asset)
const bundle=gunzipSync(bytes).toString().split('\n;(function serve(')[0]
const dd=new Function(bundle+'\nreturn dd')()
const doc={documentElement:{style:{setProperty(){}},dataset:{}},querySelector(){}}
const settings=fs.readFileSync(path.resolve(__dirname,'../gallery/site/theme.js'),'utf8')
const appearance=new Function('document',settings+'\nreturn createAppearance')(doc)(sdk.defaultProfile().palette)
const classic=rows.find(r=>r.id==='triangle-altitude').source
const modern='scene(400,200,2)\nP=palette()\ncircle(110,110,15,P.primary)'
const small=[
 'visual-weave','visual-wave','visual-geometry','triangle-altitude','lab-rack-and-pinion','studio-torus',
 'tl-grammar-cyk','machine-01','machine-07','discipline-53','studio-physicslab-odd-harmonics',
 ...require('../gallery/site/template.cjs').galleryHighlights
]
const selected=process.argv.includes('--all')?rows:small.map(id=>{
 const row=rows.find(r=>r.id===id)
 assert(row,id);return row
})
function equal(a,b,description){
 if(a!==b){
  let i=0
  while(a[i]===b[i])i++
  assert.fail(description+' differs at '+i+' '+a.slice(i,i+55)+' / '+b.slice(i,i+55))
 }
}
// A full-bleed paper rectangle must match the part of the square outside the
// viewBox. Ignore masks, transparent hit regions and intentional gradients.
function checkPaper(svg,paper,id){
 const [,width,height]=svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/)||[]
 if(!width)return
 const top=svg.split('<script',1)[0].replace(/<defs[^>]*>[^]*?<\/defs>/g,'').slice(0,4000)
 for(const [rect] of top.matchAll(/<rect\b[^>]+>/g)){
  const a=Object.fromEntries([...rect.matchAll(/([\w-]+)="([^"]+)"/g)].map(([,k,v])=>[k,v]))
  if(!a.fill?.startsWith('#')||a.opacity==='0'||a['fill-opacity']==='0'||+a.x||+a.y)continue
  if(![width,'100%'].includes(a.width)||![height,'100%'].includes(a.height))continue
  assert.equal(a.fill,paper,id+' full-size paper must match the gallery surface')
 }
}
async function check(source,format,label,portable=false){
 const {theme,colors}=appearance.settings()
 const result=await dd.compile(source,format,theme,null,colors,!portable)
 const expected=sdk.generateDiagram(source,result.options)
 equal(result.svg,expected.svg,label+' '+theme)
 checkPaper(result.svg,appearance.values().paper,label)
 if(!portable){assert.equal(result.portable,null);return}
 const {manifest}=sdk.recoverRevision(result.portable)
 assert.equal(manifest.source.input,source)
 const original=await dd.recover(result.portable)
 assert.equal(original.input,source)
 assert.equal(original.theme,theme)
 assert.deepEqual(original.palette?.[theme]||null,colors)
 return result
}
async function run(){
 const skip=await dd.compile(modern,'interactive-svg','dark',null,null,true)
 const hostile={...sdk.defaultProfile().palette.dark,primary:'#123456"'}
 for(const invalid of [hostile,{ink:'#ffffff'},[],{...hostile,primary:'#efefef',paper:hostile.ink}]){
  await assert.rejects(dd.compile(modern,'interactive-svg','dark',null,invalid),/palette|contrast/)
 }
 let count=0
 for(const [preset,mode] of [['Atlas','light'],['Iris','dark'],['Cobalt','light']]){
  assert(appearance.update(preset,mode))
  const literal='scene(500,400,1)\n// #82b7e5\nlabel("#82b7e5",15,15,12,#82b7e5)'
  assert(appearance.source(literal).includes('// #82b7e5\nlabel("#82b7e5"'))
  assert(appearance.source(literal).endsWith(appearance.values().primary+')'))
  const steel='scene(500,400,1)\nColors=palette()\ncircle(210,160,40,#82b7e5,Colors.ink,2)'
  assert.equal(appearance.source(steel),steel,'palette-aware scenes keep intentionally literal paints')
  const asset='scene(500,400,1)\nasset(rim,ink,metal)\n circle(90,80,40,metal,ink,2)\nend()\nrim(#101418,#e2b279)'
  assert(appearance.source(asset).endsWith('rim('+appearance.values().paper+',#e2b279)'),'only known asset inks follow the theme')
  for(const row of selected){
   for(const text of [row.source,row.usSource].filter(Boolean)){
    const source=appearance.source(text)
    if(mode==='light'&&row.id==='scene-disk')assert(!source.includes('#121922'),'light disk behind the angle labels')
    if(mode==='light'&&row.id==='world-gear-pair'){
     assert(source.includes(appearance.values().paper),'gear openings match the paper')
     assert.doesNotMatch(source,/#101418|#253e58|#50382b/,'gear faces use the light palette')
    }
    try{
     await check(source,row.format,row.id)
     count++
    }catch(error){throw new Error(row.id+' '+preset+' '+mode+' '+error.message.slice(0,240),{cause:error})}
   }
  }
  console.log(preset,mode,selected.length,'programs')
 }
 assert(appearance.update('Ember','dark',{paper:'#162636',ink:'#f0f3f5'}))
 const record=appearance.settings()
 assert(!appearance.update('Ember','dark',{ink:'#151515'}))
 assert.deepEqual(appearance.settings(),record)
 for(const source of [classic,modern,rows.find(r=>r.id==='tl-grammar-cyk').source])
  for(const format of ['static-svg','interactive-svg','animated-svg']){
   const {svg}=await check(source,format,'custom palette',true)
   assert(svg.includes(record.colors.primary)||svg.includes(record.colors.ink))
  }
 // Palette changes are scoped to a request and cannot contaminate the default.
 const restored=await dd.compile(modern,'interactive-svg','dark',null,null,true)
 equal(skip.svg,restored.svg,'restored default')
 console.log(count,'browser/SDK comparisons plus nine portable custom-palette round trips passed')
}
run().catch(e=>{console.error(e);process.exitCode=1})
