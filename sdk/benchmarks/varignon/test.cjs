// Independent audit of the unmodified submissions. Both artifacts use the
// same mathematical brief; their interaction feature sets are not identical.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {generateDiagram,prepareDirect,acceptDirect,auditSVG}=require('../../index.cjs');
const dir=__dirname,read=n=>fs.readFileSync(path.join(dir,n),'utf8'),hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const spec=read('spec.json'),authored=read('artifact.svg');assert.equal(hash(spec),'c25a23c425a099ca8dda0f496ba03be0c79ed48adec9b6af4242dc790200ca48');assert.equal(hash(authored),'8df8826e2d8b8a59a701ce253e3f6b76681e796fb501da9fb153f5a8c148b2b9');
const compiled=generateDiagram(JSON.parse(spec),{mode:'compiled'}),context=prepareDirect({mode:'direct'}),direct=acceptDirect({kind:'direct-svg',id:'varignon-direct',svg:authored,profileHash:context.profileHash,theme:context.theme,format:context.format});
const op=(op,...args)=>({op,args}),pathTo=(...path)=>({path});
function invariants(prefix,areas){const P=k=>pathTo(...prefix,k),component=(k,j)=>pathTo(...prefix,k,j),sub=(a,b)=>[0,1].map(j=>op('sub',component(a,j),component(b,j)));
 const outer=op('area',...['A','B','C','D'].map(P)),inner=op('area',...['E','F','G','H'].map(P));
 const checks=[{name:'Varignon area ratio',left:op('mul',2,inner),right:outer},{name:'Opposite sides EF and HG parallel',left:op('cross',sub('F','E'),sub('G','H')),right:0},{name:'Opposite sides FG and EH parallel',left:op('cross',sub('G','F'),sub('H','E')),right:0},
 {name:'Outer readout agrees with independent shoelace',left:areas[0],right:outer},{name:'Inner readout agrees with independent shoelace',left:areas[1],right:inner}];
 for(const [m,a,b]of [['E','A','B'],['F','B','C'],['G','C','D'],['H','D','A']])for(const j of [0,1])checks.push({name:m+' midpoint coordinate '+j,left:component(m,j),right:op('div',op('add',component(a,j),component(b,j)),2)});return checks;}
const common={reviewed:true,browser:process.env.MD_BROWSER||'chromium'};
const c=auditSVG(compiled.svg,{...common,checks:invariants(['observations','points'],[pathTo('observations','quantities','quantity-0'),pathTo('observations','quantities','quantity-1')]),gestures:[{selector:'#canvas .halo[data-link="D"]',dx:33,dy:39,steps:14}]});
const d=auditSVG(direct.svg,{...common,checks:invariants(['points'],[pathTo('area'),pathTo('midpointArea')]),gestures:[{selector:'#D',dx:33,dy:39,steps:14}]});
const report={brief:'Varignon parallelogram, same quadrilateral and bounded D',model:'Codex CLI default; exact model ID not recorded',reasoningEffort:'low',externalCorrectionsBeforeScoring:0,compiled:{elapsedMs:35088,inputTokens:48138,cachedInputTokens:33792,outputTokens:816,sourceBytes:Buffer.byteLength(spec),sourceLines:26,artifactBytes:compiled.metrics.bytes,audit:c},direct:{elapsedMs:90759,inputTokens:103613,cachedInputTokens:88960,outputTokens:3374,sourceBytes:Buffer.byteLength(authored),sourceLines:162,artifactBytes:direct.metrics.bytes,audit:d},limitations:['One task and two simultaneous runs do not establish a general speed advantage.','The direct submission has no zoom or standard host message protocol; its smaller size is not a feature-equivalent runtime comparison.','The compiled path supports a reusable retained renderer, semantic linking, profiles, undo/redo and zoom.']};
const output=path.join(dir,'../../output/varignon');fs.mkdirSync(output,{recursive:true});
fs.writeFileSync(path.join(output,'report.json'),JSON.stringify(report,null,2)+'\n');fs.writeFileSync(path.join(output,'compiled.svg'),compiled.svg);
console.log(JSON.stringify({compiled:{passed:c.passed,bytes:compiled.metrics.bytes,samples:c.samples.length},direct:{passed:d.passed,bytes:direct.metrics.bytes,samples:d.samples.length}},null,2));if(!c.passed||!d.passed)process.exitCode=1;
