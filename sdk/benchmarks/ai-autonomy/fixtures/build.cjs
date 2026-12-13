#!/usr/bin/env node
// Handwritten test fixture builder. NOT model-generated evidence.
const fs=require('node:fs');
const path=require('node:path');
const sdk=require('../../../index.cjs');
const {optionsFor}=require('../evaluator.cjs');
const manifest=require('../manifest.json');
function build(directory) {
  fs.mkdirSync(directory,{recursive:true});
  for(const task of manifest.tasks) {
    const c={schemaVersion:1,task:task.id,route:task.route,
      rationale:'Handwritten evaluator fixture using the requested SDK route; not an agent trial.',
      options:optionsFor(task),artifact:task.id+(task.format==='html'?'.html':'.svg')};
    switch(task.id) {
      case 'recipe': c.input='vector'; break;
      case 'midpoint': c.input={schemaVersion:1,kind:'construction',id:'midpoint-fixture',title:'Midpoint',
        viewport:{x:[-3,3],y:[-3,3]},points:[
          ...['A','B'].map((id,i)=>({id,type:'free',initial:[i?1:-1,0],domain:{type:'box',x:[-2,2],y:[-2,2]}})),
          {id:'M',type:'midpoint',points:['A','B']}],
        shapes:[{id:'AB',type:'segment',points:['A','B']}],
        readouts:[{kind:'distance',points:['A','M'],label:'AM',link:'AB'}]}; break;
      case 'revision': {
        c.parent=sdk.createRevision(require('../../../examples/cubic-tangent.json'),c.options).manifest;
        c.patch=[{op:'replace',path:'/input/points/0/x/initial',value:1.2}];
        c.manifest=sdk.reviseRevision(c.parent,c.patch).manifest; break;
      }
      case 'hybrid': c.input={schemaVersion:1,kind:'composition',base:'vector',
        layers:[{input:'triangle',x:8,y:8,width:90,height:54}]}; break;
      case 'direct': {
        c.intent={kind:'binomial-mass',n:2,p:0.5};
        const {profileHash,theme,format}=sdk.prepareDirect(c.options);
        c.input={kind:'direct-svg',id:'binomial-fixture',profileHash,theme,format,
          svg:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 160"><title>Binomial n=2 p=0.5</title>'+[.25,.5,.25].map((p,k)=>
            `<rect id="bar-${k}" x="${30+80*k}" y="${140-200*p}" width="40" height="${200*p}" fill="#315b91"/>`+
            `<text id="label-${k}" x="${50+80*k}" y="155" fill="#111111" text-anchor="middle">${p}</text>`).join('')+'</svg>'}; break;
      }
      case 'html': c.input=require('../../../examples/projection.json'); break;
    }
    const r=task.id==='revision'?null:sdk.generateDiagram(c.input,c.options);
    const artifact=task.id==='revision'?sdk.rebuildRevision(c.manifest).artifact:r.html??r.svg;
    if(typeof artifact!=='string') throw Error('Fixture failed: '+task.id);
    fs.writeFileSync(path.join(directory,c.artifact),artifact);
    fs.writeFileSync(path.join(directory,task.id+'.json'),JSON.stringify(c,null,2)+'\n');
  }
}
if(require.main===module) {
  if(!process.argv[2]) throw Error('Usage: node fixtures/build.cjs NEW_OUTPUT_DIRECTORY');
  if(fs.existsSync(process.argv[2])) throw Error('Refusing to overwrite an existing directory');
  build(process.argv[2]);
}
module.exports={build};
