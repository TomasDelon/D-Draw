'use strict'
const fs=require('node:fs'),path=require('node:path')
const catalog={
 foundations:['Analysis and structure','Análisis y estructuras','Mathematics','domination norm-peak interior-closure connected-disks square-lift pitchfork conditional-mean probability-limit eigenbasis'],
 dynamics:['Loads and deformation','Cargas y deformación','Physics','cable-catch rough-impact strain-grid'],
 architecture:['Machines and concurrency','Máquinas y concurrencia','Computer science','tape-table regex-steps datapath mutex-pair queue-route'],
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
 mechanics:['Energy and motion','Energía y movimiento','Physics','impulse orbit-transfer heat-mode standing-wave three-body field-lines'],
 methods:['Mathematical methods','Métodos matemáticos','Mathematics','singular-values markov pca descent cauchy residue conditional orthogonal-series lagrange'],
 systems:['Computing systems','Sistemas informáticos','Computer science','merge pointer binary-increment full-adder rotation-tree deadlock packet regex recursion'],
 execution:["Execution traces","Trazas de ejecución","Computer science","balanced language processor race"],
 constraints:['Mechanical constraints','Vínculos mecánicos','Physics','oblique coupling articulation pressure'],
 engineering:['Engineering systems','Sistemas de ingeniería','Engineering','gear-pair scissor-lift bending-beam rc-charge']
}
const titles={
 'domination':'Convergencia dominada y concentración','norm-peak':'Normas de un pico triangular','interior-closure':'Interior y clausura','connected-disks':'Componentes conexas por caminos','square-lift':'Dos vueltas en la superficie de la raíz cuadrada','pitchfork':'Bifurcación supercrítica','conditional-mean':'Esperanza condicional por partición','probability-limit':'Convergencia en probabilidad','eigenbasis':'Diagonalización en una base propia',
 'cable-catch':'Cable flojo y cable tenso','rough-impact':'Impulso tangencial y giro','strain-grid':'Deformación elástica plana',
 'tape-table':'Máquina de Turing · paridad','regex-steps':'Construcción de un autómata','datapath':'Etapas de una suma','mutex-pair':'Incrementos con y sin exclusión mutua','queue-route':'Reparto de tráfico entre dos colas',
 'balanced':'Inserción AVL','processor':'Acumulador y memoria','race':'Actualización perdida','language':'De expresión regular a autómata',
 'oblique':'Choque oblicuo','coupling':'Osciladores acoplados','articulation':'Dos barras articuladas','pressure':'Centro de presión',
 'three-body':'Coreografía de tres cuerpos','field-lines':'Campo entre placas','recursion':'Pila de llamadas','lagrange':'Máximo en un disco',
 'impulse':'Colisión elástica','orbit-transfer':'Órbita de Kepler','heat-mode':'Difusión térmica','standing-wave':'Nodos de una cuerda',
 'singular-values':'Valores singulares','markov':'Cadena de Markov','pca':'Proyección y varianza','descent':'Descenso del gradiente',
 'cauchy':'Sucesión de Cauchy','residue':'Índice y residuo','conditional':'Probabilidad condicional','orthogonal-series':'Armónicos impares',
 'pointer':'Dirección e indirección','merge':'Mezcla estable','binary-increment':'Incremento binario','full-adder':'Sumador completo',
 'rotation-tree':'Rotación AVL','deadlock':'Espera circular','packet':'Tiempo de ida y vuelta','regex':'Expresión regular y autómata',
 'sun':'Granulación y prominencias solares','earth':'La Tierra · luz y atmósfera','barycenter':'Órbita de dos cuerpos','black-hole':'Disco de acreción · imagen esquemática','solar-system':'Sistema solar · órbitas esquemáticas','spiral-galaxy':'Galaxia espiral · patrón de densidad',
 'spatial-curvature':'Corte espacial de Schwarzschild','photon-capture':'Captura y desviación de la luz','minkowski':'Ejes de Minkowski','light-clock':'Reloj de luz','light-cone':'Cono de luz',
 'scattering':'Paquete de ondas ante una barrera','double-slit':'Doble rendija','orbital':'Orbital p gaussiano','uncertainty':'Posición y momento','tunneling':'Efecto túnel en un pozo doble',
 'vortex':'Rotación de un líquido','viscous-channel':'Flujo de Poiseuille','archimedes':'Principio de Arquímedes','mixing':'Mezcla en un doble vórtice','eddy-scales':'Turbulencia sintética',
 'membrane-modes':'Membrana cuadrada','resonance':'Resonancia','potential':'Potencial de dos masas','flux-loop':'Inducción','rotating-field':'Campo giratorio','plane-wave':'Onda plana',
 'disk-boundary':'Frontera de un disco','compactness':'Compacidad','convex-chord':'Convexidad','addition':'Cierre por suma','uniform-envelope':'Convergencia uniforme','moving-peak':'Pico móvil','lipschitz-cone':'Condición de Lipschitz',
 'variance-squares':'Varianza','covariance-tilt':'Covarianza','residual-projection':'RSS y TSS','selection-pass':'Selección del mínimo','heap-order':'Orden en un montículo','weighted-routes':'Rutas ponderadas','gear-pair':'Relación de transmisión','scissor-lift':'Elevador de tijera','bending-beam':'Flexión de una viga','rc-charge':'Carga de un condensador'
}
exports.catalog=catalog
exports.entries=()=>Object.entries(catalog).flatMap(([dir,[group,,discipline,files]])=>files.split(' ').map(key=>{
 const source=fs.readFileSync(path.join(__dirname,'../sdk/examples/worlds',dir,key+'.dd'),'utf8').trim()
 return {id:'world-'+key,file:'worlds/'+dir+'/'+key+'.dd',source,group,discipline,language:true,es:[titles[key]],title:key.replaceAll('-',' ')}
}))
