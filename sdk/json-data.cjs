// Shared lexical form for data-only inputs and content identities.
const {createHash}=require('node:crypto');
const sha=value=>createHash('sha256').update(value).digest('hex');
const {canonical,clone,plain,hex,own,reserved}=require('./canonical.cjs');
const digest=value=>sha(canonical(value));
const keysAre=(obj,keys)=>plain(obj)&&Object.keys(obj).length===keys.length&&keys.every(k=>own(obj,k));
module.exports={canonical,clone,digest,plain,keysAre,sha,hex,own,reserved};
