const fs=require('node:fs'),path=require('node:path');
const catalog=require('./examples/studies/index.json');
const keys=catalog.map(item=>item.key);
const problems=require('./examples/studies/problems.json');
const cycle=fs.readdirSync(path.join(__dirname,'examples/studies')).filter(f=>/^cycle-[a-z]+\.json$/.test(f)).sort()
 .flatMap(file=>JSON.parse(fs.readFileSync(path.join(__dirname,'examples/studies',file),'utf8')));
const {flatMotion}=require('./original-motion.cjs');
const originals=Object.entries(require('./original-scenes.cjs').catalog).map(([id,item])=>{
 const linked=Object.keys(item.params||{}).length>0;
 const archived=['recursion','regression','histogram','shortest-path','automaton','euler','parity','parse-tree','probability-tree'].includes(id);
 const group=item.extra?'New science':archived?'Archive':item.type==='spatial'?'Original 3D':linked?'Linked views':'Original 2D';
 const source=id==='sphere-section'?'cut(sphere(1),.38).gallery':'gallery('+id+')';
 const motion=item.type==='spatial'||linked||flatMotion.has(id);
 return {key:'gallery-'+id,group,title:item.title,description:item.description,mode:'interactive-svg',source,motion};
});
const studies=Object.freeze(catalog.concat(problems,cycle,originals));
const allKeys=Object.freeze(studies.map(item=>item.key));
function readStudy(key){
 if(!allKeys.includes(key))throw Error('Unknown study. Request the list for valid keys');
 if(key.startsWith('gallery-'))return originals.find(item=>item.key===key).source;
 return fs.readFileSync(path.join(__dirname,'examples/studies',key+'.dd'),'utf8').trim();
}
function findStudies(query){
 if(typeof query!=='string'||!query.trim()||query.length>100)throw Error('Use a search query of 1 to 100 characters');
 const terms=query.trim().toLowerCase().split(/\s+/);
 return studies.filter(({key,title,description,group})=>{
  const text=[key,title,description,group].join(' ').toLowerCase();
  return terms.every(term=>text.includes(term));
 }).map(item=>item.key);
}
// Exact key and title matches come first, then the shortest matching source.
function bestStudy(query){
 const matches=new Set(findStudies(query)),q=query.trim().toLowerCase();
 let best,score=Infinity;
 for(const {key,title,mode} of studies){
  if(!matches.has(key)||key.startsWith('gallery-')&&key!==q)continue;
  const source=readStudy(key);
  const cost=key===q?-2:title.toLowerCase()===q?-1:source.length;
  if(cost<score){score=cost;best={key,mode:mode||'interactive-svg',source}}
 }
 return best||null;
}
module.exports={studies,originals,cycle,bestStudy,allKeys,problems,keys:Object.freeze(keys),readStudy,findStudies};
