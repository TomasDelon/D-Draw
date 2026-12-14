const assert=require('node:assert/strict');
const {inspectDrawing,editDrawing,reviseDrawing,undoDrawing}=require('./intent.cjs');
const {createRevision,recoverRevision,shareRevision,rebuildRevision}=require('./revision.cjs');
const {sampleDrawing}=require('./motion.cjs');
const {readStudy}=require('./studies.cjs');

const detail=(source,target)=>inspectDrawing(source,{target}).object;
const sphere=readStudy('oblique-sphere');
const foot=inspectDrawing(sphere,{target:'perpendicular-foot'});
assert.deepEqual(foot.object.world,[2,1,2]);
assert.deepEqual(foot.object.parents,['sphere','plane']);
assert.deepEqual(foot.parents[1].editable.signedDistance,{value:3,interval:[-5,5],interactive:true});
assert.match(foot.object.fixedReason,/Orthogonal projection/);
assert.equal(foot.object.visible,false);
assert.equal(detail(sphere,'rim').radius,4);
assert.equal(detail(sphere,'rim').inverse.branch,'positive');

const planeEdit={op:'replace-plane',target:'cutting-plane',coefficients:[2,1,2,-9]};
const moved=editDrawing(sphere,planeEdit);
assert.equal(moved,sphere.replace('2,1,2,9','2,1,2,-9'));
assert.deepEqual(detail(moved,'sphere'),detail(sphere,'sphere'));
assert.deepEqual(detail(moved,'foot').world,[-2,-1,-2]);
assert.equal(detail(moved,'rim').inverse.branch,'negative');
assert.equal(sampleDrawing(moved,0).observations.radius,4);

const marked=editDrawing(moved,{op:'show-foot',target:'foot',visible:true});
assert.equal(detail(marked,'foot').visible,true);
assert.equal(editDrawing(marked,{op:'show-foot',target:'foot',visible:false}),moved);
const named='S=sphere(5); H=plane(2,1,2,9); cut(S, H).linked.inverse.range(-6,6)\r\n';
const contact=editDrawing(named,{...planeEdit,coefficients:[2,1,2,15]});
assert.equal(contact,'S=sphere(5); H=plane(2,1,2,9); cut(S, plane(2,1,2,15)).linked.inverse.range(-6,6)\r\n');
assert.deepEqual(inspectDrawing(contact).warnings,['SECTION_TANGENT']);
assert.equal(detail(contact,'rim').inverse.active,false);
assert.deepEqual(inspectDrawing(editDrawing(named,{...planeEdit,coefficients:[2,1,2,18]})).warnings,['SECTION_EMPTY']);
assert.deepEqual(inspectDrawing(editDrawing(named,{...planeEdit,coefficients:[2,1,2,0]})).warnings,['INVERSE_BRANCH_UNDETERMINED']);
assert.throws(()=>editDrawing(sphere,{...planeEdit,coefficients:[0,0,0,9]}),{code:'INTENT_INVALID_SOURCE'});

const median=readStudy('median');
assert.throws(()=>inspectDrawing(median,{target:'midpoint'}),{code:'INTENT_AMBIGUOUS'});
assert.throws(()=>inspectDrawing(median,{target:'missing'}),{code:'INTENT_UNKNOWN_TARGET'});
assert.throws(()=>inspectDrawing('A=mid(X,Y)'),{code:'INTENT_INVALID_SOURCE'});
assert.throws(()=>inspectDrawing('tangent(sin,1)'),{code:'INTENT_UNSUPPORTED'});
const replace={op:'replace-relationship',target:'D',relationship:'foot',parents:['C','A','B']};
const revisedMedian=editDrawing(median,replace);
assert.equal(revisedMedian,median.replace('D=mid(A,B)','D=foot(C,A,B)'));
assert.deepEqual(detail(revisedMedian,'D').world,[1,-1]);
assert.deepEqual(detail(revisedMedian,'D').parents,['C','A','B']);
for(const id of ['A','B','C','E','F','G'])assert.deepEqual(detail(revisedMedian,id),detail(median,id));
const comment=' # retain this comment';
const crlf=median.replace('D=mid(A,B).below','D = mid(A,B).below'+comment).replaceAll('\n','\r\n');
assert.equal(editDrawing(crlf,replace),crlf.replace('D = mid(A,B)','D = foot(C,A,B)'));
const add={op:'add-point',id:'H',relationship:'mid',parents:['C','D']};
const added=editDrawing(revisedMedian,add);
assert.deepEqual(detail(added,'H').world,[1,.5]);
assert.throws(()=>editDrawing(added,add),{code:'INTENT_CONFLICT'});
assert.throws(()=>editDrawing(median,{...replace,sourceHash:inspectDrawing(revisedMedian).sourceHash}),{code:'INTENT_STALE'});
assert.throws(()=>editDrawing(median,{...replace,parents:['C','A','A']}),{code:'INTENT_INVALID_SOURCE'});

const nested='A=(0,0); B=(4,0); C=(0,4); D=mid( mid(A,B) , C ).above # A stays\nsegment(D,A)';
const nestedEdit={op:'replace-nested',target:'D',path:[0],expression:'foot(C,A,B)'};
const nestedResult=editDrawing(nested,nestedEdit);
assert.equal(nestedResult,nested.replace('mid(A,B) ,','foot(C,A,B) ,'));
assert.deepEqual(detail(nestedResult,'D').parents,['C','A','B']);
assert.throws(()=>editDrawing(nested,{...nestedEdit,path:[1,0]}),{code:'INTENT_EDIT'});
const renamed=editDrawing(nested,{op:'rename',target:'A',id:'Anchor'});
assert.equal(renamed,'Anchor=(0,0); B=(4,0); C=(0,4); D=mid( mid(Anchor,B) , C ).above # A stays\nsegment(D,Anchor)');
assert.throws(()=>editDrawing(nested,{op:'rename',target:'A',id:'B'}),{code:'INTENT_CONFLICT'});
const namedShape='A=(0,0);B=(4,0);C=(0,4);edge=segment(A,mid(B,C))';
assert.deepEqual(detail(namedShape,'edge').parents,['A','B','C']);
const nestedRevision=createRevision(nested,{format:'static-svg'});
assert.equal(reviseDrawing(nestedRevision.manifest,nestedEdit,nestedRevision.manifest.revisionId).manifest.parentRevisionId,nestedRevision.manifest.revisionId);

const share=({manifest,artifact})=>shareRevision(manifest,artifact);
for(const [source,edit,changed] of [[sphere,planeEdit,moved],[median,replace,revisedMedian],[revisedMedian,add,added]]){
 const options={format:'interactive-svg',theme:'dark'};
 const base=createRevision(source,options);
 const saved=structuredClone(base);
 const embedded=share(base);
 assert.deepEqual(recoverRevision(embedded),base);
 assert.deepEqual(inspectDrawing(recoverRevision(embedded).manifest.source.input),inspectDrawing(source));
 const fromSource=reviseDrawing(base.manifest,edit,base.manifest.revisionId);
 const fromEmbedded=reviseDrawing(embedded,edit,base.manifest.revisionId);
 assert.deepEqual(fromEmbedded,fromSource);
 assert.equal(fromSource.manifest.source.input,changed);
 assert.equal(fromSource.manifest.parentRevisionId,base.manifest.revisionId);
 assert.deepEqual(fromSource.manifest.source.options,base.manifest.source.options);
 assert.equal(fromSource.artifact,createRevision(changed,options).artifact);
 assert.deepEqual(rebuildRevision(fromSource.manifest),fromSource);
 assert.deepEqual(recoverRevision(share(fromSource)),fromSource);
 assert.deepEqual(undoDrawing(fromSource.manifest,base.manifest),base);
 assert.deepEqual(base,saved);
 assert.throws(()=>undoDrawing(fromSource.manifest,fromSource.manifest),{code:'INTENT_CONFLICT'});
 assert.throws(()=>reviseDrawing(fromSource.manifest,edit,base.manifest.revisionId),{code:'INTENT_STALE'});
 assert.throws(()=>reviseDrawing(embedded+'<!-- hand edit -->',edit,base.manifest.revisionId),/Portable SVG conflict/);
 assert.throws(()=>recoverRevision(base.artifact),/metadata/);
 assert.throws(()=>recoverRevision(embedded.replace(/(<metadata id="dd-source">)[^<]+/,'$1AAAA')),/metadata/);
 const wrongVersion=embedded.replace(/(<metadata id="dd-source">)([^<]+)/,(_,tag,data)=>{
  const payload=JSON.parse(Buffer.from(data,'base64'));
  payload.sdkVersion='0.0.0';
  return tag+Buffer.from(JSON.stringify(payload)).toString('base64');
 });
 assert.throws(()=>recoverRevision(wrongVersion),/SDK version mismatch/);
}

console.log('PASS intent inspection, local edits, portable conflicts and immutable undo');
assert.equal(editDrawing('A=(0,0);B=(1,1);segment(A,B);label(A,A)',{op:'rename',target:'A',id:'P'}),'P=(0,0);B=(1,1);segment(P,B);label(P,A)');
