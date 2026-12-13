import test from 'node:test';
import assert from 'node:assert/strict';
import {GraphFigure} from '../components/connectivity.mjs';
import {DirectedGraph} from '../components/network.mjs';
import {prepareDirect} from '../sdk/generation.cjs';
import {allShowcases} from '../examples/scientific/connectivity-showcases.mjs';
import {automaton,divisorHasse} from '../examples/scientific/connectivity.mjs';

const sceneFor=(g,profile={})=>GraphFigure(g,prepareDirect({format:'static-svg',profile}));
const edge=(s,id)=>s.children.find(n=>n.attrs?.['data-edge-id']===id).children[0].attrs;
const node=(s,id)=>s.children.find(n=>n.attrs?.['data-node-id']===id).children;
const near=(a,b,msg)=>assert.ok(Math.abs(a-b)<1e-7,msg+' (got '+a+', expected '+b+')');

// Measure the actual marker in the emitted scene. Compare its round join
// and wings to the *outer* stroke of the rendered target, independently
// of the renderer's root finder and the model's nominal node dimensions.
function checkContact(scene,shaft,target,name){
  const defs=scene.children.filter(n=>n.tag==='defs').flatMap(n=>n.children);
  const m=defs.find(n=>shaft['marker-end']==='url(#'+n.attrs.id+')');
  assert.ok(m,name);
  const {refX,refY,orient,markerWidth,markerUnits}=m.attrs;
  assert.equal(markerUnits,'userSpaceOnUse');
  const [cx,cy,x,y]=shaft.d?shaft.d.match(/-?[\d.]+/g).map(Number).slice(-4):[shaft.x1,shaft.y1,shaft.x2,shaft.y2];
  const angle=orient==='auto'?Math.atan2(y-cy,x-cx):orient*Math.PI/180;
  const scale=markerWidth/10,u=scale*Math.cos(angle),v=scale*Math.sin(angle);
  function clearance(mx,my){
    const px=x+(mx-refX)*u-(my-refY)*v,py=y+(mx-refX)*v+(my-refY)*u;
    const a=target.attrs;
    if(target.tag==='circle')return Math.hypot(px-a.cx,py-a.cy)-a.r-a['stroke-width']/2;
    const dx=Math.abs(px-a.x-a.width/2)-a.width/2,dy=Math.abs(py-a.y-a.height/2)-a.height/2;
    const distance=dx<=-a.rx?dy:dy<=-a.rx?dx:Math.hypot(dx+a.rx,dy+a.rx)-a.rx;
    return distance-a['stroke-width']/2;
  }
  const head=m.children[0].attrs;
  assert.equal(head['stroke-linejoin'],'round');
  const [lx,ly,tx,ty,rx,ry]=head.d.match(/[\d.]+/g).map(Number);
  const radius=head['stroke-width']*scale/2;
  near(clearance(tx,ty),radius,name);
  for(const [wx,wy] of [[lx,ly],[rx,ry]]){
    for(let i=1;i<=10;i++)assert.ok(clearance(tx+i*(wx-tx)/10,ty+i*(wy-ty)/10)>=radius-1e-7,name+' wing');
  }
  if(clearance(refX,refY)<shaft['stroke-width']/2-1e-7){
    assert.ok(defs.some(n=>n.tag==='clipPath'&&shaft['clip-path']==='url(#'+n.attrs.id+')'),name+' shaft cap');
  }
}
function inspect(g,profile){
  const scene=sceneFor(g,profile);
  for(const e of g.edges){
    const shaft=edge(scene,e.id);
    if(e.directed===false)assert.equal(shaft['marker-end'],undefined);
    else checkContact(scene,shaft,node(scene,e.to)[0],g.id+'/'+e.id);
  }
  for(const n of g.nodes.filter(n=>n.initial)){
    const parts=node(scene,n.id);
    checkContact(scene,parts.find(n=>n.tag==='line').attrs,parts[0],g.id+'/initial-'+n.id);
  }
}
test('all directed showcase edges, loops and initial arrows meet the painted target',()=>{
  for(const create of allShowcases)inspect(create());
});
test('circle and box sides, round corners, curved links and loops honor marker and stroke scales',()=>{
  for(const shape of ['circle','box'])for(const side of ['top','bottom','left','right']){
    const g={id:'contact',title:'Contact',nodes:[
      {id:'s',at:[80,60],r:18},
      {id:'t',at:[380,210],shape,width:100,height:50,cornerRadius:18,initial:side,fillOpacity:.12}
    ],edges:[
      {id:'corner',from:'s',to:'t',width:4,dashed:true},
      {id:'arc',from:'s',to:'t',bend:25,width:.45},
      {id:'loop',from:'t',to:'t',side,width:4}
    ]};
    for(const arrowhead of ['open','filled']){
      for(const [arrowSize,strokeScale] of [[6,1.6],[15,.65]])inspect(g,{vectors:{arrowSize,arrowhead},geometry:{strokeScale}});
    }
  }
});
test('legacy circles, reciprocal routes and undirected paths preserve their original geometry',()=>{
  const legacy=DirectedGraph({},({state})=>state('a',[140,150],{r:27,initial:true}));
  assert.equal(legacy.children.find(n=>n.tag==='line').attrs.x2,111);
  const parity=sceneFor(automaton());
  assert.equal(edge(parity,'one01').d,'M165.2704106591409,137.94154465930623 Q259.53831572958734,98.2528338355441 353.80622080003377,137.5546823572993');
  const hasse=sceneFor(divisorHasse());
  assert.equal(edge(hasse,'2-4').d,'M150,167.99999999973807 Q150,150.50000000013097 150,133.00000000052387');
  const bare=sceneFor(automaton(),{vectors:{arrowhead:'none'}});
  for(const e of automaton().edges){
    assert.equal(edge(bare,e.id).d,edge(parity,e.id).d);
    assert.equal(edge(bare,e.id)['marker-end'],undefined);
  }
  assert.equal(node(bare,'q0').find(n=>n.tag==='line').attrs['marker-end'],undefined);
});
