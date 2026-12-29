const assert=require('node:assert/strict'),fs=require('node:fs')
const sdk=require(process.env.DDRAW_SDK||require('node:path').resolve('sdk'))
const studies=JSON.parse(fs.readFileSync('output/dd/guides.json'))
const edits=[
 ['6,u,7','6,u,10'],['-3,4','-2,2'],['-1,1','1,1'],['cos(t)','sin(t)'],['1,1,u','1,.6,u'],
 ['4,3,4,1','3,4,3,1'],['20,2,2','20,2,4'],['2,3,4','2,2,4'],['.5,-.65','-.4,-.65'],
 ['B,1,7','B,.8,7'],['O,2','O,3'],['drag(1','drag(2'],['1,1,1,1,0','1,1,1,1,1'],
 ['smooth(.6','smooth(1'],['.8,0','1.1,0'],['x^2','x^2/2'],['2,1,1,3','3,2,1,3'],['.25,.75','.5,.5'],
 ['u,4','u,5'],['drag(1000','drag(2000'],['cos(t)','2*cos(t)'],['2,3,1','2,3,.6'],['.2,1','.8,1'],
 ['1,1,2','1,1,3'],['relaxation(1,1)','relaxation(.5,1)'],['000001,5','000002,5'],
 ['xor','or'],['b,4,1','b,6,1'],['N1,1','N1,-1'],['1,0','1,1'],['2,0','2,.5'],['C3,1','C3,0'],
 ['C2,C3','C1,C3'],['C9,C10','C9'],['13','14'],['q_0->f("a")','q_0->f("c")'],['~>q("x")','~>q("u")'],['final(E)','final(O)'],
 ['p->p("a")','p->p("x")'],['2<=x<4','1<=x<4'],['n<2','n<3'],['"4"','"1"'],['"3"','"5"'],['A--D','B--D'],['nfa("ab")','nfa("aa")'],
 ['.4,left','.6,left'],['aabb','abab'],['aab','aaa'],['g:A--D','g:B--D'],['arrange(A,B,C,D)','arrange(A,B,C,D,E,F)'],['"7"','"9"'],['B->D("1")','B->D("2")'],['O->B;',''],['Y,B,C,D','Y,A,C,D'],['60','84'],['12,8','12,9'],['6','7'],['5','4'],['aab','abb'],['aabb','aaab'],['abcd','abce'],['aabb','aaabbb'],['"11"','"111"'],[',1)',',2)'],['expand(3)','expand(2)'],['→E','MP'],['q,y,x','q,x,x'],['B,2,3,4','B,3,4'],['P -> Q','P & Q'],['forall','exists'],['.5,3','.5,2'],['0,6,0','0,4,0'],['1/z','2/z'],['2,1,3','2.5,1,3'],['1.7,0,4','2.1,0,4'],['1,.25','1.5,.25'],['.5,.1','.75,.1'],['-1,0,0','0,0,0'],['H,L,3','H,L,2'],['x^3-x','x^3-.5*x'],
 ['.45,.01','.6,.01'],['C,-y,x,0,1','C,-y,x,0,-1'],['G,0,0,1,1','G,0,0,1,-1'],['2*pi,4','2*pi,5'],['2,3,4','2,3,8'],['3.8','3.6'],['.08','.12'],
 ['F,.7','F,1.9'],['0,-.6','0,.4'],['A,1,1','A,1,2'],['0,1.7','0,.6'],['5,1200','3,1200'],['28,5','28,3'],['1.6,-2','-.3,-2'],['1,.4','1,.2'],['1.96,0,1','1.96,4,1'],['0,-1.5','0,-.8'],
 ['-1,2','-1,3'],['parameter(1','parameter(.5'],['1,1,0)','1,.8,0)'],['.6,3,5','.4,3,5'],['.5,-5','.5,-4'],['1,t,0','1,t/2,0'],
 ['2,.5,2,.4','2,.5,2,.2'],
 ['V,7','V,6'],['parameter(30','parameter(20'],['(45,','(52,'],['(2,1,1','(2,1.5,1'],['(2,4,1','(2,3,1'],['.01,','.012,'],['boost(A,.6)','boost(A,.3)'],['cos(5','cos(4'],['spinor(1,0,0,1)','spinor(1,0,0,2)'],['W,.2','W,.25'],['1,.4,0','1,.8,0'],['S,1,.25','S,1,.35'],
 ['C4,C7)','C4,C7,C8)'],['wedge(C,F)','dash(C,F)'],['-.8,-.6','-.7,-.6'],['.25,1,0','.45,1,0'],['.5,0,4','.9,0,4']
]
assert.equal(edits.length,studies.length)
let count=0
for(const [i,[from,to]] of edits.entries()){
 const {source,svg}=studies[i],edited=source.replace(from,to)
 try{
  assert.notEqual(source,edited)
  for(const format of ['static-svg','interactive-svg','animated-svg']){
   if(format==='animated-svg'&&!studies[i].moving)continue
   const r=sdk.createRevision(edited,{format,theme:'dark'})
   if(format==='static-svg')assert.ok(svg!==r.artifact,'unchanged static output')
   if(format==='animated-svg')assert.doesNotMatch(r.artifact,/<script/)
   assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact)).manifest.source.input,edited)
   assert.ok(sdk.rebuildRevision(r.manifest).artifact===r.artifact)
   count++
  }
 }catch(e){console.error(i+1,e.message.slice(0,100));process.exitCode=1}
}
console.log(count+' edited artifacts recovered and reproduced')
