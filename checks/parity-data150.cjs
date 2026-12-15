// Direct reconstructions of the data and set examples in original-scenes.cjs.
// Register with {entry, near, vector}; no historical renderer is used here.
module.exports = ({entry, near, vector}) => {
  const data = [[.3,1.1],[.8,1.6],[1.3,1.4],[1.8,2.4],[2.3,2],[2.8,3.1],[3.3,2.9],[3.8,3.8],[4.3,3.4],[4.8,4.3],[5.3,4]];
  entry('regression','verified','The original observations, fitted line, vertical residuals and fitted equation are editable.', [0,.5].map(offset => [
    `data();scatter();x("x","",0,6);y("y","",0,6);fit("least-squares");equation();`+data.map(([x,y])=>`row(${x},${y+offset})`).join(';'),offset
  ]),(observe,input,offset,_parameterization,sdk)=>{
    const a=observe(0), rows=data.map(([x,y])=>[x,y+offset]);
    const mx=rows.reduce((s,p)=>s+p[0],0)/rows.length, my=rows.reduce((s,p)=>s+p[1],0)/rows.length;
    const slope=rows.reduce((s,[x,y])=>s+(x-mx)*(y-my),0)/rows.reduce((s,[x])=>s+(x-mx)**2,0);
    near(a.fit.slope,slope); near(a.fit.intercept,my-slope*mx);
    require('node:assert/strict').match(sdk.generateDiagram(input,{format:'static-svg'}).svg, /ŷ =/);
    rows.forEach(([x,y],i)=>{vector(a.rows[i],[x,y]);near(a.residuals[i],y-a.fit.intercept-slope*x);});
  },false);
  const samples=[-2.6,-2.1,-1.8,-1.5,-1.4,-1.2,-1.1,-.9,-.9,-.8,-.7,-.6,-.5,-.4,-.3,-.25,-.2,-.12,0,.05,.1,.15,.22,.3,.38,.45,.5,.56,.64,.78,.85,.98,1.1,1.25,1.4,1.62,1.9,2.3,2.55];
  entry('histogram','verified','The original samples, normalized bins and standard normal reference density are editable.',[0,.1].map(shift=>[
    `data();histogram();x("x","",-3,3);bins(-3,-2.4,-1.8,-1.2,-0.6,0,0.6,1.2,1.8,2.4,3);density();normal(0,1);values(${samples.map(x=>x+shift)})`,shift
  ]),(observe,input,shift,_parameterization,sdk)=>{
    const edges=[-3,-2.4,-1.8,-1.2,-.6,0,.6,1.2,1.8,2.4,3], counts=Array(10).fill(0);
    for(const x of samples.map(x=>x+shift)){let i=edges.findIndex(e=>x<e); counts[i<0?9:i-1]++;}
    const a=observe(0); vector(a.counts,counts); near(a.total,samples.length);
    a.densities.forEach((height,i)=>near(height,counts[i]/samples.length/(edges[i+1]-edges[i])));
    near(a.densities.reduce((s,h,i)=>s+h*(edges[i+1]-edges[i]),0),1);
    near(a.normal.mean,0); near(a.normal.deviation,1);
    require('node:assert/strict').match(sdk.generateDiagram(input,{format:'static-svg'}).svg, /Normal density/);
  },false);
  entry('ball','verified','A dashed disk distinguishes interior from exterior with the set definition and norm inequalities.',[1,1.4].map(r=>[
    `math(.5,.065,"B(x,r)=⦃y ∈ ℝ^2 ∣ ‖y−x‖_2 < r⦄");math(.5,.94,"‖y−x‖_2 < r < ‖z−x‖_2");O=(0,0);Y=(${.4*r},${.45*r});Z=(${1.4*r},0);R=(${r},0);circle(O,${r}).dash.fill;D=segment(O,R);segment(O,Y).dash;symbol(D,r);symbol(O,x);symbol(Y,y);symbol(Z,z)`,r
  ]),(observe,input,r)=>{
    const {O,Y,Z,R}=observe(0).points; vector(O,[0,0]); vector(R,[r,0]);
    near(Math.hypot(...Y),r*Math.hypot(.4,.45)); near(Math.hypot(...Z),1.4*r);
    require('node:assert/strict').ok(Math.hypot(...Y)<r && Math.hypot(...Z)>r);
  },false);
  entry('probability','verified','Two labeled sets overlap in a bounded sample space with the conditional probability identity.',[110/70,1].map(d=>[
    `math(.5,.075,"P(A|B)={P(A∩B)}/{P(B)}");math(.5,.935,"P(B)>0");math(.5,.62,"A∩B");L=(-2.65,-1.2).hide;R=(2.65,-1.2).hide;T=(2.65,1.2).hide;U=(-2.65,1.2).hide;polygon(L,R,T,U).muted;W=(2.35,.9).hide;note(W,Ω,left);A=(${-d/2},0).hide;B=(${d/2},0).hide;circle(A,1).fill;circle(B,1).fill.secondary;note(A,A,left);note(B,B,right)`,d
  ]),(observe,input,d,_,sdk)=>{
    const {A,B,L,T}=observe(0).points;
    near(B[0]-A[0],d);
    require('node:assert/strict').ok(d<2&&A[0]-1>L[0]&&B[0]+1<T[0]);
    const note=sdk.sampleDrawing(input,0).svg.split('data-math-note="2"')[1].match(/<text[^>]*>(.*?)<\/text>/)[1];
    require('node:assert/strict').equal(note.replace(/<\/?tspan[^>]*>/g,''),'A∩B');
  },false);
  const pascal = rows => {
    const statements=['math(.5,.065,"C(n,k)=C(n−1,k−1)+C(n−1,k)")'];
    let last=[];
    for(let n=0;n<rows;n++){
      const row=[];
      for(let k=0;k<=n;k++){
        const id='P'+n+'_'+k;
        row[k]=n?(last[k-1]||0)+(last[k]||0):1;
        statements.push(id+'=('+(k-n/2)+','+(-n)+')','symbol('+id+','+row[k]+',above)');
        if(k>0)statements.push('segment(P'+(n-1)+'_'+(k-1)+','+id+').muted');
        if(k<n)statements.push('segment(P'+(n-1)+'_'+k+','+id+').muted');
      }
      last=row;
    }
    return statements.join(';');
  };
  entry('pascal','verified','Coefficient labels agree with binomial values and parent links for both row counts.',[6,5].map(n=>[pascal(n),n]),(observe,input,n,_,sdk)=>{
    const points=observe(0).points,spec=sdk.expandDrawing(input).spec;
    const fact=i=>i?i*fact(i-1):1;
    near(spec.shapes.length,n*(n-1));
    for(let row=0;row<n;row++)for(let k=0;k<=row;k++){
      const id='P'+row+'_'+k;
      vector(points[id],[k-row/2,-row]);
      near(+spec.symbols.find(s=>s.target===id).text,fact(row)/fact(k)/fact(row-k));
    }
  },false);
  const triangles = depth => {
    const result=[];
    const mid=(a,b)=>a.map((v,i)=>(v+b[i])/2);
    function recur(a,b,c,n) {
      if(!n){result.push([a,b,c]);return;}
      const ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);
      recur(a,ab,ca,n-1);recur(ab,b,bc,n-1);recur(ca,bc,c,n-1);
    }
    recur([0,2],[ -1,0],[1,0],depth);return result;
  };
  const sierpinski=depth=>'math(.5,.07,"dim_H S={log 3}/{log 2}");A=(0,2).hide;B=(-1,0).hide;C=(1,0).hide;copies('+depth+',.5,A,B,C).fill.secondary';
  entry('sierpinski','verified','Each filled triangle agrees with independent midpoint subdivision at depths four and five.',[5,4].map(n=>[sierpinski(n),n]),(observe,input,n,_,sdk)=>{
    const paths=sdk.expandDrawing(input).spec.traces,expected=triangles(n);
    near(paths.length,3**n);
    expected.forEach((tri,i)=>tri.forEach((p,j)=>vector(paths[i].samples[j],p)));
    near((sdk.sampleDrawing(input,0).svg.match(/<polygon /g)||[]).length,3**n);
  },false);
};
