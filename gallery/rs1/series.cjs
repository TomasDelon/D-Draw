// Roles stay stable even when two labels happen to be identical.
const conventions=[
 {A:'A',B:'B',C:'C',M:'m',session:'K',pub:'\\mathrm{PK}_{@}',priv:'\\mathrm{SK}_{@}',sig:'\\sigma_{@}',shared:'K_{@#}'},
 {A:'X',B:'Y',C:'Z',M:'M',session:'k',pub:'K_{@}^{+}',priv:'K_{@}^{-}',sig:'s_{@}',shared:'k_{@#}'},
 {A:'U',B:'V',C:'W',M:'x',session:'k_s',pub:'e_{@}',priv:'d_{@}',sig:'S_{@}',shared:'K_{@,#}'}
]
function series(n,measure){
 for(const [role,v] of Object.entries(n)){
  if(!v.trim()||v.length>54||/["\r\n;<>]/.test(v))throw Error('Revisa el campo '+role)
  if(['pub','priv','sig','shared'].includes(role)&&!v.includes('@'))throw Error('Falta @ en '+role)
 }
 if(new Set([n.A,n.B,n.C]).size!==3)throw Error('Distingue las tres identidades.')
 if(n.pub===n.priv)throw Error('Distingue las claves pública y privada.')
 const shade={A:'gold',B:'sky',C:'lilac'}
 const label=(role,id='A',other='B')=>n[role].replaceAll('@',()=>n[id]).replaceAll('#',()=>n[other])
 const fit=(t,w,max=28)=>{
  const size=Math.floor(Math.min(max,w/measure(t).width,1.15*max/measure(t).height))
  if(size<13)throw Error('Usa un símbolo más corto para '+t)
  return size
 }
 const P=(x,y)=>'point('+x+','+y+')'
 const text=(x,y,t,c='ink',s=27,w=108)=>'tex("'+t+'",'+x+','+y+','+fit(t,w,s)+','+c+')'
 const word=(x,y,t)=>text(x,y,'\\mathrm{'+t+'}','sub',22,143)
 const name=(x,y,id)=>text(x,y,n[id],shade[id],30,83)
 const key=(x,y,id,role='pub')=>'key('+P(x,y)+',1.18,'+shade[id]+')\n'+text(x,y+40,label(role,id),shade[id],27,113)
 const arrow=(x,y,X,Y,c='sub')=>'link('+P(x,y)+','+P(X,Y)+','+c+')'
 const check=(x,y,ok)=>'checkMark('+P(x,y)+',1.15,'+(ok?'mint,1':'red,0')+')'
 const sheet=(x,y,k=2)=>'document('+P(x,y)+','+k+',ink,panel)'
 const badge=(x,y,id)=>'badge('+P(x,y)+',1.15,'+shade[id]+',panel,"'+label('sig',id)+'",'+fit(label('sig',id),34,22)+')'
 const signed=(x,y,id)=>[sheet(x,y,2.4),badge(x+34,y+44,id)]
 const cert=(x,y,id,by)=>[
  sheet(x,y,2.85),'rect('+(x-43)+','+(y-58)+',58,30,panel)',name(x-18,y-44,id),
  'rect('+(x-45)+','+(y-25)+',90,90,panel)',
  'key('+P(x,y-9)+',.83,'+shade[id]+')',
  text(x,y+17,label('pub',id),shade[id],24,83),badge(x+39,y+55,by)]
 const lock=(x,y,c)=>'padlock('+P(x,y)+',1.14,'+c+',panel)'
 const mail=(x,y,c)=>['envelope('+P(x,y)+',1.1,ink,panel)',lock(x,y+6,c)]
 const msg=(x,y,t=n.M)=>[sheet(x,y,1.74),'rect('+(x-28)+','+(y-15)+',56,56,panel)',text(x,y+5,t,'ink',28,52)]
 const header='scene(600,340,1)\nload(network,credentials)\nrect(0,0,600,340,#101214)\nink=#e2e8eb\nsub=#a5b7c3\npanel=#152029\ngold=#ffc079\nsky=#83caff\nmint=#69ddc0\nlilac=#c7a6ff\nred=#ff897a\n'
 const link='asset(link,P,Q,c)\n D=Q-P\n group(P.x,P.y,180*atan2(D.y,D.x)/pi,1,1)\n  w=hypot(D.x,D.y)\n  path(none,c,2,1,M(0,0),L(w,0),l(-10,-5),M(w,0),l(-10,5))\n end()\nend()\n'
 const result=[]
 function card(title,...parts){
  const body=parts.flat(Infinity).join('\n')
  result.push({title,source:header+(body.includes('link(')?link:'')+body})
 }
 card('Firma de un documento',
  msg(78,100),key(78,234,'A','priv'),arrow(129,100,252,159),arrow(130,234,252,181,'gold'),
  word(307,120,'Firma'), 'circle(307,170,37,panel,gold,2)',text(307,170,label('sig'),'gold',29,57),
  arrow(355,170,428,170),signed(495,170,'A'))
 card('Verificación de la firma',
  signed(100,166,'A'),key(299,70,'A'),arrow(299,129,299,181,'gold'),
  arrow(172,208,274,208,'gold'),check(299,208,true),arrow(325,208,442,208,'mint'),
  msg(496,208),word(299,263,'Verificada'))
 card('El mensaje cambió',
  signed(90,168,'A'),text(90,63,n.M),arrow(164,166,238,166),signed(305,168,'A'),
  'path(none,red,5,1,M(272,168),L(336,168))',text(305,63,'{'+n.M+"}'",'red'),
  key(503,100,'A'),arrow(503,156,503,191,'gold'),arrow(377,212,474,212,'gold'),check(503,212,false))
 card('¿Qué clave verifica?',
  signed(87,165,'A'),arrow(158,205,256,89,'gold'),arrow(158,213,256,252,'gold'),
  key(305,85,'A'),key(305,249,'B'),arrow(355,85,463,85),arrow(355,249,463,249),
  check(495,85,true),check(495,249,false))
 card('Clave del destinatario',
  msg(72,184),arrow(126,184,227,184),mail(300,184,'sky'),arrow(372,184,472,184),msg(527,184),
  key(178,62,'B'),arrow(178,119,178,171,'sky'),key(425,62,'B','priv'),arrow(425,119,425,171,'sky'),
  word(178,236,'Cifrar'),word(425,236,'Descifrar'))
 card('Secreto compartido',
  'computer(point(81,189),1.78,gold,panel)','server(point(516,189),1.78,sky,panel,mint)',
  name(81,260,'A'),name(516,260,'B'),arrow(136,189,226,189),mail(300,189,'mint'),arrow(374,189,466,189),
  ['A','B'].map((_,i)=>['key('+P(81+i*435,66)+',.95,mint)',text(81+i*435,104,label('shared'),'mint'),arrow(81+i*435,126,81+i*435,140,'mint')]))
 card('Firmar y después cifrar',
  msg(68,184),arrow(119,184,240,184),signed(306,184,'A'),arrow(386,184,449,184),mail(520,184,'sky'),
  key(178,61,'A','priv'),arrow(178,120,178,170,'gold'),key(416,61,'B'),arrow(416,120,416,170,'sky'),
  word(178,228,'Firma'),word(416,228,'Cifrado'))
 card('Una clave, dos destinatarios',
  mail(93,169,'mint'),'key(point(240,169),.85,mint)',text(240,208,n.session,'mint'),
  arrow(201,169,165,169,'mint'),'path(none,mint,2,1,M(274,83),L(274,251),M(264,169),L(274,169))',
  ['B','C'].map((id,i)=>{const y=83+168*i;return [arrow(274,y,308,y,'mint'),lock(337,y,shade[id]),text(337,y+51,label('pub',id),shade[id]),arrow(372,y,453,y),name(503,y,id)]}))
 card('Certificado autofirmado',
  cert(303,166,'A','A'),key(82,162,'A','priv'),arrow(131,162,229,162,'gold'),key(508,162,'A'),arrow(459,162,377,162,'gold'),
  word(179,135,'Firma'),word(416,135,'Verifica'))
 card('Dos certificados, un emisor',
  key(88,144,'A','priv'),arrow(145,137,311,74,'gold'),arrow(145,159,311,250,'gold'),
  [0,1].map(i=>{const y=80+i*174,id=i?'C':'B';return [sheet(380,y,2),badge(408,y+37,'A'),name(508,y-22,id),text(508,y+24,label('pub',id),shade[id])] }))
 card('Cadena de confianza',
  cert(93,165,'A','A'),cert(297,165,'B','A'),cert(500,165,'C','B'),
  arrow(163,165,224,165,'gold'),arrow(367,165,428,165,'sky'),word(93,37,'Ra\\acute{i}z'),word(297,37,'Intermedia'),word(500,37,'Servidor'))
 card('Certificado vencido',
  cert(117,146,'B','A'),key(274,78,'A'),arrow(334,80,453,80,'gold'),check(489,80,true),word(395,52,'Firma'),
  'path(none,sub,1.6,1,M(225,219),L(530,219))','path(none,mint,5,1,M(243,219),L(407,219))',
  text(243,252,'t_0','mint'),text(407,252,'t_{fin}','mint'),text(489,252,'t','red'),
  'circle(489,219,6,red)',check(489,169,false),word(368,169,'Vigencia'))
 return result
}
if(typeof module!=='undefined')module.exports={conventions,series}
