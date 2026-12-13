// Shared lexical form for data-only inputs and content identities.
const {createHash}=require('node:crypto');
const sha=value=>createHash('sha256').update(value).digest('hex');
const hex=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const plain=o=>o!==null&&typeof o==='object'&&Object.getPrototypeOf(o)===Object.prototype;
const reserved=new Set(['__proto__','prototype','constructor']);
// Strict JSON, no getters, hidden fields, sparse arrays, cycles or prototype keys.
function canonical(value,ancestors=new Set()){
 if(value===null||typeof value==='boolean'||typeof value==='string'||typeof value==='number'&&Number.isFinite(value))return JSON.stringify(value);
 if(!Array.isArray(value)&&!plain(value))throw TypeError('Expected JSON data');
 if(ancestors.has(value))throw TypeError('Cyclic JSON data');
 ancestors.add(value);
 const desc=Object.getOwnPropertyDescriptors(value),keys=Reflect.ownKeys(desc);
 const get=k=>{const d=desc[k];if(!d||!d.enumerable||!own(d,'value'))throw TypeError('Expected enumerable JSON data');return canonical(d.value,ancestors)};
 let result;
 if(Array.isArray(value)){
  if(keys.length!==value.length+1)throw TypeError('Expected a dense JSON array');
  result='['+Array.from({length:value.length},(_,i)=>get(String(i))).join(',')+']';
 }else{
  if(keys.some(k=>typeof k!=='string'||reserved.has(k)))throw TypeError('Invalid JSON key');
  result='{'+keys.sort().map(k=>JSON.stringify(k)+':'+get(k)).join(',')+'}';
 }
 ancestors.delete(value);return result;
}
const clone=value=>JSON.parse(canonical(value));
const digest=value=>sha(canonical(value));
const keysAre=(obj,keys)=>plain(obj)&&Object.keys(obj).length===keys.length&&keys.every(k=>own(obj,k));
module.exports={canonical,clone,digest,plain,keysAre,sha,hex,own,reserved};
