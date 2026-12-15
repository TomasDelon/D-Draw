'use strict'
const sdk=require('./index.cjs')
const assert=require('node:assert/strict')
const base='model();u=parameter(1,0,2*pi);P=dot(cos(u),sin(u));show(P);handle(P);cycle()'
const render=(count,format='animated-svg')=>sdk.generateDiagram(base.replace('cycle()','cycle('+count+')'),{format}).svg
const samples=svg=>svg.match(/<animate attributeName="cx" values="([^"]+)"/)[1].split(';').map(Number)
assert.equal(samples(render('')).length,49)
for(const n of [96,192,288]){
 const svg=render(n),x=samples(svg)
 assert.equal(x.length,n+1)
 assert.equal(x[0],x.at(-1))
 assert(!svg.includes('<script'))
 const r=sdk.createRevision(base.replace('cycle()','cycle('+n+')'),{format:'animated-svg'})
 assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact)).artifact,r.artifact)
}
assert.equal(render(192,'static-svg'),render('','static-svg'))
for(const n of ['-2','0','48.5','289','32,64','NaN'])assert.throws(()=>render(n),/cycle/i)
// A tilted ellipse around an arbitrary pivot provides a second use beyond gears.
const trajectory=(x,y)=>'model();u=time(0,2*pi,4);X=trajectory('+x+','+y+',0,2*pi,64);show(X);cycle(96)'
const ellipse=trajectory('1+2*cos(t)*cos(u)-sin(t)*sin(u)','-3+2*cos(t)*sin(u)+sin(t)*cos(u)')
const exportMotion=s=>sdk.generateDiagram(s,{format:'animated-svg'}).svg
assert.match(exportMotion(ellipse),/<animateTransform [^>]+to="-360 /)
for(const other of [
 ellipse.replace('2*cos(t)*cos(u)','(2+.1*sin(u))*cos(t)*cos(u)'),
 ellipse.replaceAll('cos(u)','cos(u^2/(2*pi))').replaceAll('sin(u)','sin(u^2/(2*pi))'),
 ellipse.replace('1+2','1+sin(u)+2'),
 ellipse.replace('cycle(96)','cycle()')
]){
 const svg=exportMotion(other)
 assert.doesNotMatch(svg,/<animateTransform/)
 assert.match(svg,/<animate attributeName="d"/)
}
const driven=ellipse.replace('time(0,2*pi,4)','parameter(1,0,2*pi)').replace('show(X)','P=dot(cos(u),sin(u));show(X,P);handle(P)')
const live=s=>sdk.generateDiagram(s,{format:'interactive-svg'}).svg
assert(live(driven).length<.5*live(driven.replace('cycle(96)','cycle()')).length)
