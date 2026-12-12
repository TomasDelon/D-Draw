{
// Keep lines and Newton steps inside their own coordinate systems.
function coordinatePlane(g,box,xRange,yRange){
  const [xl,xr,yt,yb]=box,[lo,hi]=xRange,[bot,top]=yRange;
  const X=x=>xl+(xr-xl)*(x-lo)/(hi-lo),Y=y=>yb-(yb-yt)*(y-bot)/(top-bot);
  const inside=([x,y])=>x>=lo&&x<=hi&&y>=bot&&y<=top;
  const project=([x,y])=>[X(x),Y(y)];
  // Parametric clipping also handles nearly horizontal lines and very steep
  // steps. No huge or infinite coordinates ever reach the renderer.
  const clip=([x,y],[u,v])=>{
    let a=0,b=1;
    for(const [p,d,min,max] of [[x,u-x,lo,hi],[y,v-y,bot,top]]){
      if(!d){if(p<min||p>max)return [];continue}
      const s=(min-p)/d,t=(max-p)/d;
      a=Math.max(a,Math.min(s,t));b=Math.min(b,Math.max(s,t));
      if(a>b)return [];
    }
    return [a,b].map(t=>[X(g.clamp(x+t*(u-x),lo,hi)),Y(g.clamp(y+t*(v-y),bot,top))]);
  };
  const ticks=g.zoom>=2.5?4:g.zoom>=1.5?2:1;
  for(let n=Math.ceil(lo*ticks);n<=hi*ticks;n++){
    const t=n/ticks,x=X(t);
    g.line([x,yt],[x,yb],'light',{w:n%ticks ? .65 : 1,opacity:n%ticks ? .5 : .7});
    if(n&&!(n%ticks))g.text([x,Math.min(yb+17,334)],g.f(t),'muted',{size:15});
  }
  for(let n=Math.ceil(bot*ticks);n<=top*ticks;n++){
    const t=n/ticks,y=Y(t);
    g.line([xl,y],[xr,y],'light',{w:n%ticks ? .65 : 1,opacity:n%ticks ? .5 : .7});
    if(!(n%(2*ticks)))g.text([xl-11,y],g.f(t),'muted',{size:15,anchor:'end'});
  }
  g.line([xl,Y(0)],[xr,Y(0)],'muted',{w:1.35});
  g.line([X(0),yt],[X(0),yb],'muted',{w:1.35});
  return {X,Y,inside,clip,project};
}
function display(g,x,d=3){
  if(Math.abs(x)>9999||(x!==0&&Math.abs(x)<10**-d))return x.toExponential(2).replaceAll('-','−');
  return g.f(x,d);
}
const vertical={cursor:'ns-resize'},horizontal={cursor:'ew-resize'};
const precision=g=>3;

add({
  id:'line-system',group:'Algebra',title:'Two lines, how many solutions?',
  hint:'Drag the orange line up or down. Move the point at x = 1 to change the slope. Try matching both coefficients.',
  note:'Different slopes give one intersection. When the slopes match, the intercepts determine whether the lines coincide or stay apart.',
  initial:{m:-1,b:-.5},
  presets:[['Zero slope',{m:0,b:0}],['Parallel',{m:.5,b:-1}],['Coincident',{m:.5,b:1}],['Off the chart',{m:.45,b:-1}]],
  draw(s,g){
    const {X,Y,clip,inside,project}=coordinatePlane(g,[67,355,31,319],[-4,4],[-4,4]);
    const {m,b}=s,sameSlope=m===.5,identical=sameSlope&&b===1;
    const first=[[-4,-1],[4,3]].map(project),second=clip([-4,b-4*m],[4,b+4*m]);
    const intercept=project([0,b]),control=project([1,b+m]);
    const xx=sameSlope?0:(b-1)/(.5-m),yy=.5*xx+1;
    const verdict=identical?'Every point on the line':sameSlope?'No solution':'One solution';
    const f=x=>display(g,x,precision(g));
    g.poly(first,'blue',{key:'fixed',w:identical?3:2.5});
    g.poly(second,'gold',{key:'offset',w:identical?3:2.5,dash:identical?'8 8':undefined});
    g.poly([intercept,[X(1),Y(b)],control],'gold',{key:'slope',dash:'4 4',w:1.3});
    if(!sameSlope&&inside([xx,yy])){
      const P=project([xx,yy]);
      g.poly([[P[0],Y(0)],P,[X(0),P[1]]],'green',{key:'solution',dash:'4 5',w:1.3});
      g.circle(P,6,'green',{w:2.2,fill:'paper',fillOpacity:1,key:'solution'});
    }
    g.dot(intercept,'gold',{key:'offset'});g.dot(control,'gold',{key:'slope'});
    g.text([489,68],'y = ½x + 1','blue',{size:22,key:'fixed'});
    const coefficient=m===0?'':m===1?'x':m===-1?'−x':f(m)+'x';
    const constant=m===0?f(b):b===0?'':(b>0?' + ':' − ')+f(Math.abs(b));
    g.text([489,113],'y = '+coefficient+constant,'gold',{size:21,key:'offset',id:'line-system-equation',fixed:true});
    g.text([489,183],verdict,'green',{size:19,key:'solution',id:'line-system-status',caption:true,fixed:true});
    if(sameSlope){
      g.text([489,223],identical?'Same line':'Parallel lines','muted',{key:'solution',id:'line-system-detail',caption:true,fixed:true});
    }else{
      g.text([489,223],'('+f(xx)+', '+f(yy)+')','green',{size:18,key:'solution',id:'line-system-detail',caption:true,fixed:true});
      if(!inside([xx,yy]))g.text([489,257],'Outside the plot','muted',{key:'solution'});
    }
    g.link('fixed','Fixed equation','The blue line has slope ½ and intercept 1.');
    g.link('slope','Slope m','The vertical change when x increases from 0 to 1 equals m.');
    g.link('offset','Intercept b','Translating the line vertically changes the intercept while preserving the slope.');
    g.link('solution','Common points',identical?'Every point satisfies both equations.':sameSlope?'Equal slopes and different intercepts give no intersection.':'At the intersection, (½ − m)x = b − 1.');
    const coefficientAt=v=>g.snap(g.clamp(v,-2,2),[-2,-1.5,-1,-.5,0,.5,1,1.5,2],.09);
    g.target('offset',second,'Slide the line vertically',(p,start,base)=>({b:coefficientAt(base.b+(start[1]-p[1])/36)}),vertical);
    g.handle('offset',intercept,'Change the intercept',p=>({b:coefficientAt((175-p[1])/36)}),vertical);
    g.handle('slope',control,'Adjust the slope',p=>({m:coefficientAt((175-p[1])/36-b)}),vertical);
    g.formula(['fixed','½x + 1','blue'],' = ',['slope','mx','gold'],' + ',['offset','b','gold']);
    g.formula(['slope','m ≈ '+g.f(m),'gold'],'    ',['offset','b ≈ '+g.f(b),'gold'],'    ',['solution',identical?'∞ solutions':sameSlope?'0 solutions':'1 solution','green']);
  }
});

add({
  id:'newton-root',group:'Algebra',title:'When Newton’s method gets stuck',
  hint:'Drag the starting value below the graph. Click the blue curve to advance one iteration. Try starting at zero.',
  note:'The tangent meets the x-axis at the next estimate. Starting at zero alternates between 0 and 1. A horizontal tangent away from a root makes the next step undefined.',
  initial:{seed:-1.35,step:0},
  presets:[['Two-cycle',{seed:0}],['Zero slope',{seed:Math.sqrt(2/3)}],['Large step',{seed:.78}],['Convergence',{seed:-2.1,step:3}]],
  draw(s,g){
    const lo=-2.2,hi=1.4,F=x=>x*x*x-2*x+2,D=x=>3*x*x-2;
    const {X,Y,inside,clip,project}=coordinatePlane(g,[65,389,53,252],[lo,hi],[-4,4]);
    const critical=Math.sqrt(2/3),root=-1.7692923542386314;
    const trajectory=[s.seed];
    for(let i=0;i<s.step;i++){
      const a=trajectory.at(-1);
      if(Math.abs(D(a))<1e-10||Math.abs(F(a))<1e-9)break;
      trajectory.push(a-F(a)/D(a));
    }
    const x=trajectory.at(-1),y=F(x),m=D(x),stop=Math.abs(m)<1e-10,done=Math.abs(y)<1e-9;
    const z=stop?null:x-y/m,cycle=x===0||x===1;
    const curve=Array.from({length:181},(_,i)=>{const q=lo+(hi-lo)*i/180;return project([q,F(q)])});
    const segment=(p,q,color,key,dash,w)=>{
      const points=clip(p,q);
      if(points.length)g.poly(points,color,{key,dash,w});
    };
    const showDot=(p,color,key,r)=>{if(inside(p))g.dot(project(p),color,{r,key})};
    const f=x=>display(g,x,precision(g)+1);
    g.text([227,30],'f(x) = x³ − 2x + 2','blue',{key:'function',size:20,italic:true});
    g.poly(curve,'blue',{w:2.5,key:'function'});
    for(let i=1;i<trajectory.length;i++){
      const u=trajectory[i-1],v=trajectory[i];
      segment([u,F(u)],[v,0],'muted','tangent','5 4',1.3);
      segment([v,0],[v,F(v)],'muted','current','5 4',1.3);
    }
    if(inside([x,y])){
      segment([x,0],[x,y],'green','current','5 4',1.7);
      segment([lo,y+m*(lo-x)],[hi,y+m*(hi-x)],'gold','tangent',undefined,2.3);
      showDot([x,y],'green','current',4.5);
    }
    if(z!==null)showDot([z,0],'gold','tangent',4.5);
    const status=stop?'Horizontal tangent':done?'Root found':cycle?'Two-cycle':!inside([x,y])?'Current point off plot':!inside([z,0])?'Next point off plot':'Tangent step';
    g.text([504,67],'Step '+s.step,'muted',{size:17,key:'current'});
    g.text([504,110],'xₖ ≈ '+f(x),'green',{size:19,key:'current'});
    g.text([504,151],stop?'No next iterate':done?'|f(xₖ)| < 10⁻⁹':'xₖ₊₁ ≈ '+f(z),'gold',{size:18,key:'tangent',id:'newton-next',caption:true,fixed:true});
    g.text([504,203],status,stop?'red':'ink',{size:17,key:'tangent',id:'newton-status',caption:true,fixed:true});
    const again=stop||done||s.step>=12,newSeed=again&&s.step===0;
    g.text([504,242],newSeed?'Click for a new seed':again?'Click curve to restart':'Click curve to advance','muted',{size:15,key:'function',id:'newton-action',caption:true,fixed:true});
    const L=[X(lo),308],R=[X(hi),308],T=[X(s.seed),308];
    g.line(L,R,'light',{w:3});g.line(L,T,'green',{key:'start',w:2.5});
    for(const n of [-2,-1,0,1]){
      g.line([X(n),303],[X(n),313],'muted',{w:1});g.text([X(n),328],g.f(n,0),'muted',{size:15});
    }
    g.dot(T,'green',{key:'start'});
    g.text([504,308],'x₀ ≈ '+f(s.seed),'green',{size:18,key:'start'});
    g.link('start','Starting value','Changing the seed starts a new sequence.');
    g.link('function','Cubic function','A root is an input at which the blue graph meets the horizontal axis.');
    g.link('current','Current iterate','The green point records the function value at the current estimate.');
    g.link('tangent','Newton step',stop?'The tangent is horizontal and misses the x-axis.':'The orange point marks the horizontal intercept of the tangent when visible.');
    g.target('function',curve,newSeed?'Try a new starting value':again?'Restart from the seed':'Advance one step',null,{click:s=>newSeed?{seed:-1.35,step:0}:{step:again?0:s.step+1}});
    g.handle('start',T,'Move the starting value',p=>({
      seed:g.snap(g.clamp(lo+(p[0]-65)/90,lo,hi),[-2,root,-1,-critical,0,critical,1],.045),step:0
    }),horizontal);
    g.formula(['tangent','xₖ₊₁','gold'],' = ',['current','xₖ','green'],' − ',['function','f(xₖ)','blue'],' / ',['tangent','f ′(xₖ)','gold']);
  }
});

add({
  id:'binomial',group:'Probability',title:'Counting successes in 12 trials',
  hint:'Drag p below the bars. Click a bar to choose k. Click that bar again to cycle through exactly, at most and at least.',
  note:'Each bar gives the probability of k successes in 12 independent trials with the same success probability. At either endpoint, a single outcome has probability one.',
  initial:{p:.4,k:5,mode:0},
  presets:[['No successes',{p:0,k:0}],['12 successes',{p:1,k:12}],['At most 4',{p:.5,k:4,mode:1}],['At least 9',{p:.75,k:9,mode:2}]],
  draw(s,g){
    const {p,k,mode}=s,n=12,X=i=>81+40*i;
    const mass=[];
    let choose=1;
    // Direct evaluation is safe at p = 0 and 1, since x**0 = 1 even at x = 0.
    for(let i=0;i<=n;i++){
      mass.push(choose*p**i*(1-p)**(n-i));
      choose=choose*(n-i)/(i+1);
    }
    const select=i=>mode===0?i===k:mode===1?i<=k:i>=k;
    const total=mass.reduce((v,w,i)=>v+(select(i)?w:0),0);
    const max=Math.ceil(4*Math.max(...mass))/4,Y=y=>238-y*162/max;
    const A=[X(0),308],B=[X(n),308],P=[X(n*p),308],mean=[[P[0],65],[P[0],238]];
    const event='P(X '+['=','≤','≥'][mode]+' '+k+')',num=v=>display(g,v,precision(g)+1);
    g.text([321,34],event+' ≈ '+num(total),'gold',{size:22,key:'event',id:'probability-event',caption:true,fixed:true});
    for(let j=0;j<=4;j++){
      const h=max*j/4,y=Y(h);
      g.line([60,y],[584,y],j===0?'muted':'light',{w:1.1});
      g.text([58,y],g.f(h*100,2)+'%','muted',{anchor:'end',size:13});
    }
    for(let i=0;i<=n;i++){
      const x=X(i),y=Y(mass[i]),selected=select(i),c=selected?'gold':'blue';
      const key='outcome'+i,shape=[[x-14,238],[x-14,y],[x+14,y],[x+14,238]];
      if(mass[i]>0)g.poly(shape,c,{closed:true,key:selected?'event':key,fill:c,fillOpacity:selected ? .50 : .19,w:1.5});
      g.text([x,258],String(i),c,{key:selected?'event':key,size:i===k?21:16});
      if(i===k)g.line([x-9,274],[x+9,274],'gold',{w:2.5,key:'event'});
      if(g.zoom>=1.5&&(g.zoom>=2.5||mass[i]>.012))g.text([x,y-11],g.f(100*mass[i],1)+'%',c,{size:14,key});
      const name=i+(i===1?' success':' successes');
      g.link(key,name,'Probability of exactly '+name+' at the current setting is about '+num(mass[i])+'.');
      g.target(key,[[x,Math.min(y,230)],[x,259]],i===k?'Change the event':'Select '+name,null,{
        radius:14,click:s=>({k:i,mode:i===s.k?(s.mode+1)%3:s.mode})
      });
    }
    g.poly(mean,'green',{dash:'5 5',key:'mean',w:1.9,opacity:.8});
    g.line(A,B,'light',{w:3});g.line(A,P,'green',{w:3,key:'prob'});
    for(const q of [0,.25,.5,.75,1]){
      const x=X(q*n);
      g.line([x,303],[x,313],'muted',{w:1.1});g.text([x,329],g.f(q),'muted',{size:15});
    }
    g.text([47,308],'p','green',{italic:true,key:'prob',size:20});
    g.dot(P,'green',{key:'prob',r:5});
    g.link('prob','Success probability','p is the probability of success in one trial.');
    g.link('mean','Expected count','The dashed line marks the average number of successes, which need not be an integer.');
    g.link('event','Selected event','The highlighted bars contribute to the probability of the event. The underline marks k.');
    g.handle('prob',P,'Adjust the success probability',q=>({
      p:g.snap(g.clamp((q[0]-81)/480,0,1),Array.from({length:n+1},(_,j)=>j/n),.012)
    }),horizontal);
    g.formula(['prob','p ≈ '+g.f(p),'green'],'    ',['mean','E[X] = 12p ≈ '+g.f(n*p),'green']);
    g.formula(['event',event+' ≈ '+g.f(total,4),'gold']);
  }
});
}
