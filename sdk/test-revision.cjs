const assert=require('node:assert/strict');
const {createRevision,reviseRevision,verifyRevision,rebuildRevision}=require('./revision.cjs');
const spec=require('./examples/cubic-tangent.json');
const initial=structuredClone(spec);
for(const format of ['interactive-svg','static-svg','inline-svg','html']){
 const a=createRevision(spec,{format,theme:'light'});
 assert.equal(a.manifest.parentRevisionId,null);
 assert.equal(a.manifest.artifact.format,format);
 assert.deepEqual(rebuildRevision(a.manifest),a);
 assert.deepEqual(createRevision(spec,{theme:'light',format}),a);
 assert.equal(verifyRevision(a.manifest,Buffer.from(a.artifact)).artifactVerified,true);
 assert.throws(()=>verifyRevision(a.manifest,a.artifact+' '),/integrity/);
 const b=reviseRevision(a.manifest,[{op:'replace',path:'/input/points/0/x/initial',value:1.2},{op:'replace',path:'/options/theme',value:'dark'}]);
 assert.equal(b.manifest.parentRevisionId,a.manifest.revisionId);
 assert.notEqual(b.manifest.artifact.sha256,a.manifest.artifact.sha256);
 assert.equal(b.manifest.source.input.points[0].x.initial,1.2);
 assert.equal(a.manifest.source.input.points[0].x.initial,1.9);
 assert.deepEqual(rebuildRevision(b.manifest),b);
 assert.throws(()=>reviseRevision(a.manifest,[{op:'replace',path:'/input/points/0/x/initial',value:9}]));
 assert.throws(()=>reviseRevision(a.manifest,[{op:'add',path:'/input/__proto__/polluted',value:true}]),/Invalid/);
 assert.throws(()=>reviseRevision(a.manifest,[{op:'replace',path:'/input/points/00/x/initial',value:1}]),/index/);
 assert.throws(()=>reviseRevision(a.manifest,[{op:'replace',path:'/input/title',value:spec.title}]),/does not change/);
 const tampered=structuredClone(a.manifest);tampered.source.input.title='Changed';assert.throws(()=>verifyRevision(tampered),/integrity/);
 const c=reviseRevision(a.manifest,[{op:'remove',path:'/input/constructions/1'},{op:'add',path:'/input/constructions/-',value:spec.constructions[1]},{op:'replace',path:'/input/title',value:'Revised cubic'}]);
 assert.equal(c.manifest.source.input.title,'Revised cubic');
 assert.deepEqual(c.manifest.source.input.constructions,initial.constructions);
 console.log('PASS '+format);
}
assert.deepEqual(spec,initial);
const registered=createRevision('vector',{format:'static-svg'});
assert.equal(verifyRevision(registered.manifest).artifactVerified,false);
assert.equal(reviseRevision(registered.manifest,[{op:'add',path:'/options/theme',value:'dark'}]).manifest.artifact.theme,'dark');
assert.throws(()=>createRevision(spec,{mode:'direct'}),/compiled mode/);
assert.throws(()=>createRevision({...spec,invalid:Infinity}),/JSON data/);
assert.throws(()=>createRevision({...spec,get invalid(){throw Error('must not invoke')}}),/enumerable JSON data/);
assert.equal({}.polluted,undefined);
console.log('PASS registered catalog, immutable inputs, integrity and invalid patches');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawnSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'md-revision-'));
try{
 const cli=(...args)=>spawnSync(process.execPath,[path.join(__dirname,'generate-cli.cjs'),...args],{encoding:'utf8'});
 const a=path.join(dir,'a.svg'),am=path.join(dir,'a.json'),b=path.join(dir,'b.svg'),bm=path.join(dir,'b.json'),p=path.join(dir,'patch.json'),c=path.join(dir,'rebuilt.svg');
 fs.writeFileSync(p,JSON.stringify([{op:'add',path:'/options/theme',value:'dark'}]));
 const check=(...args)=>{const r=cli(...args);assert.equal(r.status,0,r.stderr);return JSON.parse(r.stdout)};
 const created=check('revision-create','vector',a,am);
 const edited=check('revision-edit',am,p,b,bm);
 assert.equal(edited.parentRevisionId,created.revisionId);
 assert.equal(check('revision-verify',bm,b).artifactVerified,true);
 check('revision-rebuild',bm,c);assert.deepEqual(fs.readFileSync(b),fs.readFileSync(c));
 const saved=fs.readFileSync(a);assert.notEqual(cli('revision-create','vector',a,am).status,0);assert.deepEqual(fs.readFileSync(a),saved);
 const failed=path.join(dir,'failed.svg');assert.notEqual(cli('revision-create','vector',failed,am).status,0);assert.equal(fs.existsSync(failed),false);
 assert.notEqual(cli('revision-create','vector',path.join(dir,'bad.mjs'),path.join(dir,'bad.json')).status,0);
 console.log('PASS CLI create, edit, verify, exact rebuild and no overwrite');
}finally{fs.rmSync(dir,{recursive:true,force:true})}

// A released compiler must validate the old hash before creating a new child revision.
for(const version of ['1.3.0-dev.0','1.3.0']){
 const {digest}=require('./json-data.cjs')
 const {embed}=require('./drawing-document.cjs')
 const {recoverRevision}=require('./revision.cjs')
 const {manifest,artifact}=createRevision('torus(2,.7)',{format:'interactive-svg'})
 const {revisionId,...old}=manifest
 old.sdkVersion=version
 const prior={...old,revisionId:digest(old)}
 assert.notEqual(prior.revisionId,revisionId)
 const recovered=recoverRevision(embed(prior,artifact))
 assert.deepEqual(recovered.manifest,prior)
 assert.deepEqual(rebuildRevision(prior).manifest,prior)
 const edited=reviseRevision(prior,[{op:'replace',path:'/input',value:'torus(3,.7)'}])
 assert.equal(edited.manifest.sdkVersion,require('./package.json').version)
 assert.equal(edited.manifest.parentRevisionId,prior.revisionId)
}

// A prior viewport floor is part of the recorded SVG program.
for(const input of ['sphere(1)','sphere','tangent(sin,0)','cut(sphere(2),1)']){
 const previous=require('./viewport.cjs').previousZoom(()=>createRevision(input,{format:'interactive-svg'}))
 const current=createRevision(input,{format:'interactive-svg'})
 assert.notEqual(current.manifest.artifact.sha256,previous.manifest.artifact.sha256)
 assert.equal(rebuildRevision(previous.manifest).artifact,previous.artifact)
 assert.equal(createRevision(input,{format:'interactive-svg'}).artifact,current.artifact)
}
for(const minZoom of [0,.49,1.1,'0.8',null]){
 assert.throws(()=>createRevision('sphere(1)',{profile:{interaction:{minZoom}}}),/minZoom/)
}
