// Register direct analysis studies with the scientific-parity harness.
// The comparisons below follow the equations and visible components in
// sdk/original-scenes.cjs; missing simultaneous components are called out.
module.exports = function registerAnalysis150({entry, assert, near, vector}) {
  entry('complex-plane','verified','The polar angle, radius arrow, indexed coordinates and projections share the same two positive parameters.',
    [[2,1.5],[1,2]].map(([x,y])=>[
      'param(u,'+x+');param(v,'+y+');O=(0,0).hide;Z=(u,v);A=(u,0).hide;B=(0,v).hide;R=vector(O,Z);segment(A,Z).dash;segment(B,Z).dash;'+
      'plot(.55*cos(t),.55*sin(t),0,atan(v/u)).tertiary;T=(.65,.12).hide;note(T,θ,right);symbol(R,r,above);symbol(Z,z,right);note(A,a,below);note(B,b,left);axes()',[x,y]
    ]),(observe,input,[x,y],_,sdk)=>{
      const {O,A,B,Z}=observe(0).points;
      vector(O,[0,0]);vector(A,[x,0]);vector(B,[0,y]);vector(Z,[x,y]);
      const arc=sdk.expandDrawing(input).spec.traces[0].samples;
      for(const p of arc)near(Math.hypot(...p),.55);
      near(Math.atan2(arc.at(-1)[1],arc.at(-1)[0]),Math.atan2(y,x));
      const svg=sdk.sampleDrawing(input,0).svg;
      for(const label of ['θ','a','b','r','z'])assert.ok(svg.includes('>'+label+'</text>'));
    },false);

  entry('slope-field','verified','The 117 slope elements and three exact solution curves share the same coordinate system.',
    [[.25,1,2],[.5,1.2,2.1]].map(cs=>{
      const curves=cs.map((c,i)=>{
        let lo=-3,hi=0;
        for(let j=0;j<48;j++){
          const x=(lo+hi)/2;
          if(x-1+c*Math.exp(-x)>2.65)lo=x;else hi=x;
        }
        return 'plot(x-1+'+c+'*exp(-x),'+hi+',3).'+['primary','tertiary','secondary'][i];
      });
      return ['slopes(x-y,-3,3,-2.4,2.4,13,9);'+curves.join(';')+';axes()',cs];
    }),(observe,input,cs,_,sdk)=>{
      const traces=sdk.expandDrawing(input).spec.traces;
      assert.equal(traces.length,120);
      for(const {samples:[[x,y],[u,v]]} of traces.slice(0,117))near((v-y)/(u-x),(u+x-v-y)/2);
      traces.slice(-3).forEach(({samples},i)=>samples.forEach(([x,y])=>near((y-x+1)*Math.exp(x),cs[i])));
    },false);

  const levels=[.35,1,2,3.5];
  entry('gradient','verified','Four contours and a normalized gradient field share a moving coefficient.',
    [2,1].map(a=>['sweep3('+a+',3,4);P=(0,1/sqrt(t),0);mark(P);field(2*x,2*t*y,-2,2,-1.3,1.3,13,9);'+
      levels.map(k=>'path(sqrt('+k+')*cos(u),sqrt('+k+'/t)*sin(u),0,0,2*pi)').join(';'),a]),
    observe=>{
      for(const q of [0,.25,.5]){
        const {layers,t:a}=observe(q);
        layers.slice(1).forEach((line,i)=>line.forEach(([x,y])=>near(x*x+a*y*y,levels[i])));
        for(const [[x,y],[u,v]] of layers[0]){
          near((u-x)*a*(y+v)-(v-y)*(x+u),0);
          assert.ok((u-x)*(x+u)+(v-y)*a*(y+v)>0);
        }
      }
    },true);

  entry('inequality-region','verified','The fill follows both moving intersections and stays inside the disk above the parabola.',
    [.38,.8].map(a=>['sweep3('+a+',.6,4);B=(sqrt((2*t-1+sqrt(5-4*t))/2),0,0);P=(0,-t,0);mark(P);band(u^2-t,sqrt(1-u^2),-B.x,B.x);path(cos(u),sin(u),0,0,2*pi);path(u,u^2-t,0,-1.35,1.35)',a]),
    observe=>{
      for(const phase of [0,.25,.5]){
        const {layers:[fill,circle,curve],t}=observe(phase);
        circle.forEach(([x,y])=>near(x*x+y*y,1));
        curve.forEach(([x,y])=>near(y,x*x-t));
        const b=Math.abs(fill[0][0]);
        near(b*b+(b*b-t)**2,1);
        let twice=0;
        fill.forEach(([x,y],i)=>{
          assert.ok(x*x+y*y<=1+1e-8&&y>=x*x-t-1e-8);
          const [u,v]=fill[(i+1)%fill.length];
          twice+=x*v-y*u;
        });
        near(Math.abs(twice)/2,b*Math.sqrt(1-b*b)+Math.asin(b)-2*b**3/3+2*t*b,.001);
      }
    },true);

  entry('asymptote','verified','The labeled pole and two disjoint branches translate together.',
    [.45,-.5].map(a=>['sweep3('+a+',-1.25,4);A=(t,-2.3,0);B=(t,2.3,0);P=(t,1.75,0);guide(A,B);mark(P);tag(P,x=a);path(u,1/(u-t),0,-3.2,t-1/2.3);path(u,1/(u-t),0,t+1/2.3,3.2).details()',a]),
    (observe,input,a,_,sdk)=>{
      for(const q of [0,.25,.5]){
        const {layers,t}=observe(q);
        assert.equal(layers.length,2);
        layers.forEach((line,i)=>line.forEach(([x,y])=>{
          assert.equal(x<t,i===0);
          near((x-t)*y,1);
        }));
      }
      assert.match(sdk.sampleDrawing(input,0).svg,/>x=a<\/text>/);
    },true);
};
