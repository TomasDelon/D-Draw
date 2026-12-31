'use strict'
const fs = require('node:fs')
const path = require('node:path')

// These are ordinary editable lessons. The site uses the same IDs and artifacts.
const studies = [
 ['weave', 'Trefoil study', 'Trébol', 'How does the direction of each ellipse follow the tangent of the curve?', '¿Cómo sigue la orientación de cada elipse a la tangente de la curva?'],
 ['orbit', 'Polar envelope', 'Envolvente polar', 'What stays fixed as the minor axes change?', '¿Qué permanece fijo al variar los semiejes menores?'],
 ['wave', 'Bézier ribbon', 'Cinta de Bézier', 'Which control points keep the two halves tangent at the join?', '¿Qué puntos de control mantienen la tangencia en la unión de las curvas?'],
 ['geometry', 'Altitude on a fixed base', 'Altura sobre una base fija', 'Which lengths stay constant when the vertex moves horizontally?', '¿Qué longitudes permanecen constantes al mover el vértice horizontalmente?'],
 ['lens', 'Parallel rays through a thin lens', 'Rayos paralelos en una lente delgada', 'How far does the focus move when the lens shifts?', '¿Cuánto se desplaza el foco al mover la lente?'],
 ['envelope', 'Cardioid and chord envelopes', 'Cardioide y envolventes de cuerdas', 'What changes when the second angle is triple rather than double the first?', '¿Qué cambia al triplicar el primer ángulo en vez de duplicarlo?']
]
module.exports = () => studies.map(([key,title,name,question,prompt]) => {
 const file = 'visual/'+key+'.dd'
 const source = fs.readFileSync(path.join(__dirname,'../sdk/examples',file),'utf8').trim()
 return {id:'visual-'+key, title, group:'Visual studies', question, es:[name,prompt], file, source}
})
