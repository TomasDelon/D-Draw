'use strict'
const fs = require('node:fs')
const path = require('node:path')
const {gzipSync} = require('node:zlib')
const sdk = require('../sdk')
const {studies,readStudy} = require('../sdk/studies.cjs')
const profile = require('../sdk/profiles.cjs').defaultProfile()
const historical = require('../sdk/examples/verification/scientific150.json')
const connected = require('../sdk/examples/verification/connected.json')
const networks = require('../sdk/examples/verification/networks.json')
const rows = []
const seen = new Set()
function add(group,title,source,mode){
  source=source.trim()
  if(seen.has(source))return
  seen.add(source)
  if(/\bgallery\(/.test(source))throw Error('Use an independent source for '+title)
  const formats=mode==='static-svg' ? [mode] : [mode||'interactive-svg','static-svg']
  let error
  for(const format of formats){
    try{
      const {svg}=sdk.generateDiagram(source,{theme:'dark',format})
      if(!svg)throw Error('Empty export')
      rows.push({group,title,source,format,svg})
      return
    }catch(e){error=e}
  }
  throw Error(title+' '+error.message)
}
add('Geometry','Unit circle projections','O=(0,0);P=on(O,1,37);U=map(P,1,0,0,0).secondary;V=map(P,0,0,0,1).tertiary;axes();circle(O,1);segment(U,P).muted.dash;segment(V,P).muted.dash;segment(O,P);segment(O,U).secondary;segment(O,V).tertiary;view(-1.36,1.36,-1.36,1.36);spin(P)')
add('Convex analysis','Projection onto a closed segment','A=(-1,0);B=(1,0);P=drag(1.6,1.2,-2.5,2.5,-1.8,1.8);Q=nearest(P,A,B);segment(A,B);segment(P,Q).secondary.dash;view(-2.8,2.8,-2,2)')
add('Light and waves','Photon emission',fs.readFileSync(__dirname+'/studies/emission.dd','utf8'),'static-svg')
const automata='Automata'
add(automata,'Even parity',networks.Parity)
add(automata,'Input trace',connected.dfa)
add(automata,'Epsilon closure','graph();layout(compact);layer(A);layer(B);layer(C);initial(A);final(C);A->B("ε");B->A("ε");B->C("x");C->C("y");alphabet("xy");nfa("xyy")')
add(automata,'Binary suffix','graph();layout(compact);layer(A);layer(B);initial(A);final(B);A->A("0");A->B("1");B->A("0");B->B("1");run("0110")')
add('Engineering','Moving load',connected.truss)
add('Engineering','Voltage divider',connected.divider)
add('Chemistry','Skeletal and explicit views',connected.molecule)
add('Mechanics','Vector addition',networks.Forces)
for(const row of require('./disciplines.json'))add(row.group,row.title,row.source)
for(const [title,source] of Object.entries(require('../sdk/examples/verification/domains.json')))add('Mathematical models',title,source)
const categories={
  'Surfaces and curves':'hyperboloid monkey-saddle viviani spherical-spiral cone-spiral torus-slice sphere-slice helicoid',
  'Data and statistics':'normal probability probability-tree regression normal-area histogram',
  'Graphs':'recursion shortest-path parse-tree euler',
  'Calculus':'integral tangent taylor critical-points fourier newton slope-field derivative asymptote',
  'Physics':'phase-portrait damped-flow cycloid',
  'Light and waves':'diffraction beats damped-wave',
  'Mappings':'complex-plane complex-square roots-unity eigenvectors matrix',
  'Geometry':'ball triangle projection-line sierpinski',
  'Regions and level sets':'cassini gradient inequality-region studio-lens rose',
  'Automata':'automaton parity'
}
for(const t of studies){
  const archive=t.key.startsWith('gallery-')
  const id=t.key.slice(8)
  let source=archive?historical[id][0]:readStudy(t.key)
  if(archive&&['automaton','parity'].includes(id)){
    source=source.slice(source.indexOf('graph()')).replaceAll(',secondary)',')')
  }
  let group=t.group
  if(archive){
    group=t.group==='Original 3D'?'Surfaces and curves':'Further mathematics'
    for(const [section,ids] of Object.entries(categories))if(ids.split(' ').includes(id))group=section
  }
  if(t.key==='cycle-graph-parity')group=automata
  if(t.key==='cycle-graph-estuary')continue
  add(group,t.title,source,archive?undefined:t.mode)
}
const out=path.resolve(__dirname,'../output/gallery')
fs.mkdirSync(out,{recursive:true})
const pack=s=>gzipSync(s).toString('base64')
const index=rows.map(({svg,...rest})=>({...rest,svg:pack(svg)}))
fs.writeFileSync(out+'/compiled.json',JSON.stringify(index))
console.log(rows.length,'direct drawings')
require('./assemble.cjs')
