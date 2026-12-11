import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {svg,png,checkLabels} from '../Math-Diagrams.mjs'
import {calls as c} from './observe.mjs'
const eq=assert.deepEqual,near=(x,y,e=1e-7)=>assert(Math.abs(x-y)<e,x+' differs from '+y)
const sample=(fn,[lo,hi],test)=>{for(let i=0;i<=200;i++){const x=lo+(hi-lo)*i/200;test(fn(x),x)}}
const get=name=>c.get(name).map(t=>t.args)
const file=(dir,name)=>new URL('../'+dir+'/'+name,import.meta.url)
if(process.argv.includes('--export'))mkdirSync(new URL('../assets/',import.meta.url),{recursive:true})
for(const name of ['area','density','chain','binary','dfa','ellipse','cylinder','helicoid','saddle']){
  c.clear()
  const source=read(file('examples',name+'.mjs'),'utf8')
  assert(!/\b(?:list|draw|figure|raw|catalog|embeddedSvg)\s*\(/.test(source))
  const code=source.replace('../Math-Diagrams.mjs',new URL('./observe.mjs',import.meta.url).href)
  const {default:pic}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))
  const xml=svg(pic,{theme:'dark'})
  eq(xml,svg((await import(file('examples',name+'.mjs'))).default,{theme:'dark'}))
  const q=checkLabels(pic)
  eq(q.issues,[]);eq(q.skipped,0)
  for(const theme of ['dark','light']){
    const out=svg(pic,{theme})
    assert(!/NaN|Infinity|data-mjx-error|<image\b|<foreignObject|<script/.test(out))
    if(process.argv.includes('--export')){
      const dest=name+(theme==='light'?'-light':'')
      write(file('assets',dest+'.svg'),out)
      write(file('assets',dest+'.png'),await png(out,1040))
    }
  }
  if(name==='area'||name==='density'){
    const area=name==='area',[f,h,dom]=area?get('between')[0]:[get('area')[0][0],()=>0,get('area')[0][1]]
    eq(dom,area?[0,2]:[.25,.75])
    const [a,b]=dom
    let integral=0
    for(let i=0;i<=1000;i++){
      const x=a+(b-a)*i/1000
      near(f(x),area?2*x:2*(1-x));near(h(x),area?x*x:0)
      integral+=(f(x)-h(x))*(i===0||i===1000?1:i%2?4:2)
    }
    near(integral*(b-a)/3000,area?4/3:.5)
    if(area)eq(get('mark').map(x=>x[0]),[[0,0],[2,4]])
    else{near(get('curve')[0][0](-.1),0);near(get('curve')[2][0](1.1),0)}
  }else if(name==='ellipse'){
    const [p,tip]=get('vector')[0],t=get('curve')[0][0]
    eq(p,[1,1]);near(t(1),1);near(t(3),0)
    near(tip[0]-1,2/5);near(tip[1]-1,4/5);near(2+4*(t(2)-t(1)),0)
    for(const [[x,y],[a,b]] of c.get('p').slice(0,240).map(e=>[e.args[0],e.out])){
      near(x*x+2*y*y,3);near(a,211+68*x);near(b,191-68*y)
    }
  }else if(['chain','binary','dfa'].includes(name)){
    const states=c.get('state').map(s=>s.out)
    const arcs=get('edge').map(([a,b,z])=>[states.indexOf(a),states.indexOf(b),z])
    for(const [a,z] of get('loop'))arcs.push([states.indexOf(a),states.indexOf(a),z])
    if(name==='chain'){
      const P=[[0,0],[0,0]]
      eq(arcs.length,4)
      for(const [a,b,z] of arcs){const [,u,v]=z.match(/\\frac\{(\d+)\}\{(\d+)\}/);P[a][b]=u/v}
      eq(P,[[.75,.25],[.5,.5]])
      for(const i of [0,1])near((2*P[0][i]+P[1][i])/3,[2/3,1/3][i])
    }else{
      eq(states.length,3);eq(arcs.length,6)
      const binary=name==='binary',alphabet=binary?'01':'ab'
      eq(get('state').map(s=>!!s[2]?.initial),[true,false,false])
      eq(get('state').map(s=>!!s[2]?.final),binary?[true,false,false]:[false,false,true])
      const next=(s,ch)=>{const matches=arcs.filter(([a,b,z])=>a===s&&z===ch);eq(matches.length,1);return matches[0][1]}
      for(let i=0;i<3;i++)for(const ch of alphabet)eq(next(i,ch),binary?(2*i+Number(ch))%3:ch==='a'?1:i===1?2:0)
      for(let k=0;k<=10;k++)for(let j=0;j<2**k;j++){
        const word=k===0?'':j.toString(2).padStart(k,'0').replace(/[01]/g,x=>alphabet[+x])
        eq([...word].reduce(next,0)===(binary?0:2),binary?j%3===0:word.endsWith('ab'))
      }
    }
  }else{
    const {options,fn}=c.get('surface')
    eq(options.u,name==='cylinder'?[0,2*Math.PI]:[-1,1])
    eq(options.v,name==='helicoid'?[-Math.PI,Math.PI]:[-1,1])
    for(let i=0;i<=10;i++)for(let j=0;j<=10;j++){
      const [u,v]=[options.u,options.v].map(([a,b],k)=>a+(b-a)*[i,j][k]/10)
      const [x,y,z]=fn(u,v)
      if(name==='cylinder'){near(x*x+y*y,1);near(z,v)}
      if(name==='helicoid'){near(x,u*Math.cos(v));near(y,u*Math.sin(v));near(z,v/3)}
      if(name==='saddle'){near(x,u);near(y,v);near(z,u*u-v*v)}
    }
    const lines=c.get('lines');assert(lines.length>60)
    for(const {a,b} of lines)for(const [x,y,z] of [a,b]){
      if(name==='cylinder'){near(x*x+y*y,1);near(z,x/2)}
      if(name==='helicoid'){near(x,Math.cos(3*z));near(y,Math.sin(3*z))}
      if(name==='saddle'){near(y,.5);near(z,x*x-.25)}
    }
    if(name==='cylinder')lines[0].a.forEach((v,i)=>near(v,lines.at(-1).b[i]))
    if(name==='saddle'){
      const pts=pic.children.filter(x=>x.tag==='circle')
      eq(pts.length,2)
      for(const p of pts)assert(pic.children.some(e=>e.tag==='line'&&e.attrs.stroke==='#e48628'&&e.attrs.x1===p.attrs.cx&&e.attrs.y1===p.attrs.cy))
    }
  }
  console.log(name,'passed',q.checked,'labels')
}
