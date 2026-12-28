'use strict'
const fs=require('node:fs'),path=require('node:path')
const catalog={
 astronomy:['Stars and orbits','Estrellas y órbitas','Physics','black-hole sun earth solar-system spiral-galaxy barycenter'],
 relativity:['Relativity and gravity','Relatividad y gravedad','Physics','spatial-curvature photon-capture minkowski light-clock light-cone'],
 quantum:['Quantum mechanics','Mecánica cuántica','Physics','scattering double-slit orbital uncertainty tunneling'],
 fluids:['Flow and transport','Fluidos y transporte','Physics','vortex viscous-channel archimedes mixing eddy-scales'],
 fields:['Fields and modes','Campos y modos','Physics','membrane-modes resonance potential'],
 electromagnetism:['Electricity and magnetism','Electricidad y magnetismo','Physics','flux-loop rotating-field plane-wave'],
 topology:['Sets and topology','Conjuntos y topología','Mathematics','disk-boundary compactness convex-chord addition'],
 analysis:['Convergence and bounds','Convergencia y cotas','Mathematics','uniform-envelope moving-peak lipschitz-cone'],
 statistics:['Statistical geometry','Geometría estadística','Mathematics','variance-squares covariance-tilt residual-projection'],
 computing:['Algorithms and networks','Algoritmos y redes','Computer science','selection-pass heap-order weighted-routes'],
 engineering:['Engineering systems','Sistemas de ingeniería','Engineering','gear-pair scissor-lift bending-beam rc-charge']
}
const titles={
 'sun':'Granulación y prominencias solares','earth':'La Tierra · luz y atmósfera','barycenter':'Órbita de dos cuerpos','black-hole':'Disco de acreción · imagen esquemática','solar-system':'Sistema solar · órbitas esquemáticas','spiral-galaxy':'Galaxia espiral · patrón de densidad',
 'spatial-curvature':'Corte espacial de Schwarzschild','photon-capture':'Captura y desviación de la luz','minkowski':'Ejes de Minkowski','light-clock':'Reloj de luz','light-cone':'Cono de luz',
 'scattering':'Paquete de ondas ante una barrera','double-slit':'Doble rendija','orbital':'Orbital p gaussiano','uncertainty':'Posición y momento','tunneling':'Efecto túnel en un pozo doble',
 'vortex':'Rotación de un líquido','viscous-channel':'Flujo de Poiseuille','archimedes':'Principio de Arquímedes','mixing':'Mezcla en un doble vórtice','eddy-scales':'Turbulencia sintética',
 'membrane-modes':'Membrana cuadrada','resonance':'Resonancia','potential':'Potencial de dos masas','flux-loop':'Inducción','rotating-field':'Campo giratorio','plane-wave':'Onda plana',
 'disk-boundary':'Frontera de un disco','compactness':'Compacidad','convex-chord':'Convexidad','addition':'Cierre por suma','uniform-envelope':'Convergencia uniforme','moving-peak':'Pico móvil','lipschitz-cone':'Condición de Lipschitz',
 'variance-squares':'Varianza','covariance-tilt':'Covarianza','residual-projection':'RSS y TSS','selection-pass':'Selección del mínimo','heap-order':'Orden en un montículo','weighted-routes':'Rutas ponderadas','gear-pair':'Engranajes','scissor-lift':'Elevador de tijera','bending-beam':'Flexión de una viga','rc-charge':'Carga de un condensador'
}
exports.catalog=catalog
exports.entries=()=>Object.entries(catalog).flatMap(([dir,[group,,discipline,files]])=>files.split(' ').map(key=>{
 const source=fs.readFileSync(path.join(__dirname,'../sdk/examples/worlds',dir,key+'.dd'),'utf8').trim()
 return {id:'world-'+key,file:'worlds/'+dir+'/'+key+'.dd',source,group,discipline,language:true,es:[titles[key]],title:key.replaceAll('-',' ')}
}))
