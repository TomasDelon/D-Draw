// Extract only supplied vector artwork into a script-disabled, offline page.
const {chromium}=require('../sdk/node_modules/playwright');
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const html=fs.readFileSync(process.argv[2],'utf8');
const out='output/100/references';
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch();
 try{
  const parser=await browser.newPage({offline:true});
  const artworks=await parser.evaluate(markup=>{
   const doc=new DOMParser().parseFromString(markup,'text/html');
   return Object.fromEntries([...doc.querySelectorAll('article[data-id]')].flatMap(card=>{
    const svg=card.querySelector('.drawing>svg');
    return svg?[[card.dataset.id,svg.outerHTML]]:[];
   }));
  },html);
  const p=await browser.newPage({offline:true,javaScriptEnabled:false,viewport:{width:720,height:460}});
  const report={inputSha256:crypto.createHash('sha256').update(html).digest('hex'),images:[]};
  for(const key of ['trefoil','mobius','sphere-grid','sphere-section','tangent','taylor','roots-unity','frenet','helix','saddle']){
   const svg=artworks[key];assert.ok(svg,key);
   assert.doesNotMatch(svg,/<script|<foreignObject|\son\w+=/i);
   for(const theme of ['light','dark']){
    const [bg,ink]=theme==='dark'?['#101010','#ededed']:['#fcfcfc','#202020'];
    await p.setContent('<style>body{margin:0;color:'+ink+';background:'+bg+'}body>svg{width:720px;height:460px;display:block}</style>'+svg);
    const file=key+'-'+theme+'.png';
    await p.screenshot({path:out+'/'+file});
    report.images.push(file);
   }
  }
  fs.writeFileSync(out+'/manifest.json',JSON.stringify(report,null,2));
  console.log(report.images.length,'reference captures');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,200));process.exitCode=1});
