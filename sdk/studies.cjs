const fs=require('node:fs'),path=require('node:path');
const catalog=require('./examples/studies/index.json');
const keys=catalog.map(item=>item.key);
const problems=require('./examples/studies/problems.json');
const studies=Object.freeze(catalog.concat(problems));
const allKeys=Object.freeze([...keys,...problems.map(item=>item.key)]);
function readStudy(key){
 if(!allKeys.includes(key))throw Error('Unknown study. Request the list for valid keys');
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
module.exports={studies,allKeys,problems,keys:Object.freeze(keys),readStudy,findStudies};
