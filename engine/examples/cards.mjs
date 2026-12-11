import { raw } from "../src/core.js";
import { treeDiagram } from "../examples/card-trees.js";

  const esc = s => String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const T=(x,y,s,o="")=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" '+o+'>'+esc(s)+'</text>';
  const M=(x,y,s,o="")=>T(x,y,s,o.includes('class="')?o.replace('class="','class="fm '):'class="fm" '+o);
  const L=(x1,y1,x2,y2,o="")=>'<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" '+o+'/>';
  const R=(x,y,w,h,o="")=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="2" '+o+'/>';
  const C=(x,y,r=3,o="")=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" '+o+'/>';
  const P=(d,o="")=>'<path d="'+d+'" '+o+'/>';
  const A=(x1,y1,x2,y2,o="")=>L(x1,y1,x2,y2,'marker-end="url(#figure-arrow)" '+o);
  const muted='class="fmute"', fill='class="fshade"', dot='class="fdot"', emph='class="fstrong"', dash='stroke-dasharray="4 3"';
  const fig = (title, height, body) => ({
    viewBox: [0, 0, 320, height], title,
    attrs: { class: "card-diagram", "aria-label": title },
    children: [raw('<defs><marker id="figure-arrow" viewBox="0 0 7 7" refX="6" refY="3.5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L7 3.5 L0 7" fill="currentColor" stroke="none"/></marker></defs>'), raw(body)]
  });
  const points = (coords, attrs=dot)=>coords.map(([x,y])=>C(x,y,3,attrs)).join("");
  const leaf=(x,y,s)=>C(x,y,9,fill)+M(x,y+3.8,s);
  const word=(x,y,s)=>R(x-17,y-11,34,22,fill)+M(x,y+4,s);
  const chain=(vals,ys=45)=>vals.map((v,i)=>{let x=30+i*65;return C(x,ys,12,fill)+M(x,ys+4,v)+(i<vals.length-1?A(x+15,ys,x+48,ys):"");}).join("");

export const cardParts = { T, M, L, R, C, A, P, muted, fill, dot, emph, dash, fig, points, leaf, word, chain };

export const cardFigures = (() => {
  // Properties
  const group=(()=>{let b=M(79,13,"ℤ/3ℤ, +",muted);
    const sx=31,sy=20,w=24;
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      const isHead=i===0||j===0;
      const isInv=!isHead&&(i+j-2)%3===0;
      b+=R(sx+j*w,sy+i*20,w,20,isInv?'class="fshade"':isHead?'class="faintfill"':'class="fthin"');
      const v=i===0&&j===0?"+":i===0?j-1:j===0?i-1:(i+j-2)%3;
      b+=M(sx+j*w+w/2,sy+i*20+14,v);
    }
    return fig("Exemple de groupe : addition modulo 3, neutre 0 et inverses",108,b+M(225,45,"e = 0")+M(225,67,"1 + 2 = 0")+M(225,87,"2 + 1 = 0",muted));
  })();
  const metric=fig("Exemple de distance euclidienne : triangle de côtés 3, 4 et 5",96,
    P("M45 77 L125 77 L125 17 Z")+P("M115 77 V67 H125",muted)+points([[45,77],[125,77],[125,17]])+
    M(34,90,"x")+M(136,90,"y")+M(137,15,"z")+M(85,92,"4")+M(138,49,"3")+M(76,39,"5")+
    M(236,46,"5 ≤ 4 + 3")+T(236,65,"Inégalité triangulaire",muted));
  const sigma=(()=>{let b=M(160,13,"ℱ = {∅, A, Aᶜ, Ω}");
    ["∅","A","Aᶜ","Ω"].forEach((v,i)=>{const x=9+i*80,y=27;b+=R(x,y,62,43);
      if(i===1||i===3)b+=R(x+1,y+1,30,41,fill);if(i===2||i===3)b+=R(x+31,y+1,30,41,fill);
      b+=L(x+31,y,x+31,y+43,dash)+M(x+31,85,v);});
    return fig("Tribu engendrée par une partition en deux parties",93,b);})();
  const order=fig("Exemple d’ordre total : 1 ≤ 2 ≤ 3 ≤ 4",75,
    [1,2,3,4].map((n,i)=>C(35+i*83,40,12,fill)+M(35+i*83,44,n)+(i<3?A(49+i*83,40,102+i*83,40)+M(76+i*83,31,"≤",muted):"")).join("")+
    P("M35 24 Q118 -7 201 24",'marker-end="url(#figure-arrow)" '+dash)+M(118,12,"≤",muted)+T(160,69,"Tous les éléments sont comparables.",muted));
  const probability=fig("Trois événements disjoints de probabilités 1/4, 1/2 et 1/4",86,
    R(20,21,280,30)+R(20,21,70,30,fill)+R(90,21,140,30,fill)+L(90,21,90,51)+L(230,21,230,51)+
    M(55,40,"¼")+M(160,40,"½")+M(265,40,"¼")+M(55,15,"A")+M(160,15,"B")+M(265,15,"C")+
    P("M20 58 V62 H230 V58")+M(125,77,"P(A ∪ B) = ¾")+M(265,77,"Σ = 1",muted));
  // Aristotelian
  const abelian=fig("Les deux translations +1 et +2 commutent dans les entiers",100,
    A(74,21,217,21)+A(74,80,217,80)+A(64,31,64,69)+A(228,31,228,69)+
    [[64,21,"0"],[228,21,"1"],[64,80,"2"],[228,80,"3"]].map(([x,y,s])=>C(x,y,10,fill)+M(x,y+4,s)).join("")+
    M(146,15,"+1")+M(146,74,"+1")+M(45,53,"+2")+M(249,53,"+2"));
  const banach=fig("Dans ℝ, la suite de Cauchy 1/n converge vers 0",78,
    A(30,40,296,40)+C(45,40,5,fill)+M(45,59,"0")+M(285,59,"1")+
    [1,2,3,4,5,7,10,20].map((n)=>C(45+240/n,40,2.7,dot)).join("")+
    A(263,20,62,20,dash)+M(163,14,"xₙ = 1/n")+T(45,75,"limite ∈ ℝ",muted));
  const hilbert=fig("Exemple dans ℝ² : une suite de vecteurs converge vers le vecteur nul",92,
    A(52,76,151,76)+A(52,76,52,5)+M(157,82,"x")+M(43,16,"y")+M(41,88,"0")+
    P("M52 76 L119 9",dash)+[1,2,3,4,6].map(n=>C(52+67/n,76-67/n,3,dot)).join("")+
    A(112,17,63,65)+M(228,33,"uₙ = (1/n, 1/n)")+M(228,57,"uₙ → (0, 0)")+T(228,75,"ℝ² euclidien",muted));
  const normalized=fig("Loi uniforme sur [0,1] : l’aire sous la densité vaut 1",91,
    A(42,72,296,72)+A(50,81,50,5)+R(50,16,194,56,fill)+P("M34 72 H50 V16 H244 V72 H284",emph)+
    M(35,21,"1")+M(50,86,"0")+M(244,86,"1")+M(147,46,"Aire = 1")+M(300,85,"x")+M(64,15,"f",muted));
  const field=fig("Dans ℝ, tout réel non nul possède un inverse multiplicatif",79,
    M(160,13,"ℝ ∖ {0}",muted)+
    [[35,"2","½"],[189,"−3","−⅓"]].map(([x,a,b])=>R(x,25,40,27,fill)+M(x+20,43,a)+A(x+45,38,x+82,38)+R(x+88,25,40,27,fill)+M(x+108,43,b)+M(x+64,24,"x⁻¹",muted)+M(x+64,69,a+" · "+b+" = 1")).join(""));
  // Expression
  const varianceFig=(()=>{let b="";
    [[27,1,"Var = 1"],[72,2,"Var = 4"]].forEach(([y,s,label])=>{
      b+=A(18,y,219,y)+L(118,y-8,118,y+8,dash)+M(118,y+17,"0",muted);
      const dx=39*s;b+=C(118-dx,y,4,dot)+C(118+dx,y,4,dot)+M(118-dx,y-9,"−"+s)+M(118+dx,y-9,s)+M(269,y+4,label);});
    return fig("Deux lois équiprobables centrées, de dispersions différentes",96,b);})();
  const covariance=(()=>{let b="";[[12,1],[174,-1]].forEach(([left,s])=>{
    const cx=left+64,cy=39;b+=A(left+6,cy,left+127,cy)+A(cx,cy+32,cx,cy-33);
    const xx=[-44,-26,-9,11,26,44],yy=[-22,-15,-7,4,12,25];
    b+=points(xx.map((x,i)=>[cx+x,cy-s*yy[i]]))+M(cx,90,s===1?"Cov > 0":"Cov < 0");});
    return fig("Nuages de points : covariance positive et covariance négative",98,b);})();
  const product=(()=>{let b=A(83,73,239,73)+A(83,73,83,8)+M(245,77,"A")+M(74,16,"B");
    [125,190].forEach((x,i)=>{b+=M(x,88,"a"+(i===0?"₁":"₂"));[18,41,64].forEach((y,j)=>{if(i===0)b+=M(67,y+4,["b₃","b₂","b₁"][j]);b+=L(83,y,x,y,dash)+L(x,y,x,73,dash)+C(x,y,3.8,dot);});});
    return fig("Produit de deux ensembles de tailles 2 et 3 : six couples",96,b+M(274,40,"2 × 3")+M(274,56,"= 6"));})();
  const ball=fig("Boule ouverte dans le plan euclidien",106,
    C(113,52,43,'stroke-dasharray="4 3" class="fshade"')+L(113,52,156,52)+M(137,44,"r")+
    points([[113,52],[94,32],[174,21]])+M(110,66,"x")+M(88,22,"y")+M(185,19,"z")+
    M(243,39,"d(x,y) < r")+M(243,61,"d(x,z) > r")+T(243,80,"Bord exclu",muted));
  const abs=fig("Graphe de la fonction valeur absolue",106,
    A(31,83,291,83)+A(160,94,160,6)+P("M79 10 L160 83 L241 10",emph)+
    M(299,88,"x")+M(170,16,"y")+M(150,97,"0")+M(78,98,"−1")+M(241,98,"1")+
    L(79,83,79,10,dash)+L(241,83,241,10,dash)+L(79,10,241,10,dash)+M(151,19,"1")+
    M(83,36,"−x")+M(237,36,"x"));
  // Inductive
  const words=(()=>{const positions=[[160,13],[87,44],[233,44],[47,78],[127,78],[193,78],[273,78]];
    let b="";for(let i=1;i<positions.length;i++){const [x,y]=positions[i], [px,py]=positions[Math.floor((i-1)/2)];b+=A(px,py+10,x,y-11);}
    b+=positions.map(([x,y],i)=>word(x,y,["ε","a","b","aa","ab","ba","bb"][i])).join("");
    return fig("Construction des mots sur l’alphabet {a,b}",101,b+M(160,98,"Σ = {a,b}",muted));})();
  const naturals=fig("Construction de ℕ par le successeur n ↦ n+1",80,chain(["0","1","2","3","…"],42)+
    [0,1,2,3].map(i=>M(62+i*65,26,"+1",muted)).join("")+T(160,72,"0, puis tous ses successeurs.",muted));
  const parens=fig("Exemples d’encadrement puis de concaténation de parenthèses",95,
    word(30,24,"ε")+A(50,24,112,24)+word(135,24,"()")+A(155,24,241,24)+word(267,24,"(())")+
    T(80,13,"Encadrement",muted)+T(200,13,"Encadrement",muted)+
    M(64,69,"()  +  (())")+A(105,65,191,65)+M(249,69,"()(())")+T(150,54,"Concaténation",muted));
  const trees=fig("Une feuille est un arbre ; Node combine deux arbres en un nouvel arbre",104,
    leaf(37,34,"•")+T(37,59,"Base",muted)+A(62,34,108,34)+
    L(205,16,163,43)+L(205,16,248,43)+L(248,43,222,72)+L(248,43,274,72)+
    leaf(205,16,"•")+leaf(163,43,"•")+leaf(248,43,"•")+leaf(222,72,"•")+leaf(274,72,"•")+
    M(163,62,"T₁",muted)+M(289,47,"T₂",muted)+T(205,98,"Node(T₁,T₂)",muted));
  const formulas=fig("Arbre syntaxique de la formule (¬p ∧ q)",109,
    L(160,14,109,45)+L(160,14,211,45)+L(109,45,109,75)+
    leaf(160,14,"∧")+leaf(109,45,"¬")+leaf(211,45,"q")+leaf(109,75,"p")+M(160,103,"(¬p ∧ q)"));
  // Recursive
  const length=fig("La longueur augmente de 1 à chaque lettre ajoutée",83,
    ["ε","a","ab","aba"].map((s,i)=>{const x=32+i*83;return word(x,26,s)+M(x,55,String(i))+(i<3?A(x+20,26,x+63,26)+A(x+9,52,x+71,52):"");}).join("")+
    [0,1,2].map(i=>M(73+i*83,44,"+1",muted)).join("")+T(160,78,"Longueur du préfixe",muted));
  const factorial=fig("La factorielle : chaque valeur est obtenue en multipliant la précédente",88,
    ["1","1","2","6","24"].map((v,i)=>{const x=30+i*65;return M(x,15,i+"!")+C(x,43,13,fill)+M(x,47,v)+(i<4?A(x+16,43,x+49,43)+M(x+32,29,"×"+(i+1),muted):"");}).join("")+
    M(160,79,"0! = 1",muted));
  const fib=(()=>{let b=L(21,70,299,70),values=[0,1,1,2,3,5];values.forEach((v,i)=>{const x=26+i*48,h=v*10;b+=R(x,70-Math.max(2,h),27,Math.max(2,h),i>=3?fill:"class=\"faintfill\"")+M(x+13.5,65-Math.max(2,h),v)+M(x+13.5,85,i,muted);});
    b+=P("M183 43 Q216 4 269 11",'marker-end="url(#figure-arrow)" '+dash)+P("M232 30 Q255 8 269 11",'marker-end="url(#figure-arrow)" '+dash)+M(202,11,"2 + 3",muted);
    return fig("Suite de Fibonacci : 0,1,1,2,3,5",94,b);})();
  return {
    properties:[group,metric,sigma,order,probability],
    aristotelian:[abelian,banach,hilbert,normalized,field],
    expression:[varianceFig,covariance,product,ball,abs],
    inductive:[words,naturals,parens,trees,formulas],
    recursive:[length,factorial,fib,treeDiagram("size"),treeDiagram("height")]
  };
})();
