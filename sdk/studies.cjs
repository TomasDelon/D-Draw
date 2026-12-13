const fs=require('node:fs'),path=require('node:path');
const keys=require('./examples/studies/index.json').map(item=>item.key);
function readStudy(key){
 if(!keys.includes(key))throw Error('Unknown study. Request the list for valid keys');
 return fs.readFileSync(path.join(__dirname,'examples/studies',key+'.dd'),'utf8').trim();
}
module.exports={keys:Object.freeze(keys),readStudy};
