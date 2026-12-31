// Each lesson points to the catalog entry itself, so a displayed program,
// a download and an editor session always begin from the same source.
function lessons(main,view,id,link,repo){
 const edit=tr('Open in Playground','Abrir en el editor')
 function sample(parent,row){
  const block=el('div',parent,null,'lesson-code')
  const header=el('div',block,null,'sample-heading')
  el('span',header,row.id+'.dd')
  const copy=el('button',header)
  const copyTitle=tr('Copy source','Copiar código')
  icon(copy,'copy',copyTitle)
  const pre=el('pre',block)
  pre.tabIndex=0
  pre.setAttribute('aria-label',tr('Example program','Programa de ejemplo'))
  const update=()=>showProgram(pre,originalSource(row))
  update()
  copy.onclick=async()=>{
   try{await navigator.clipboard.writeText(pre.textContent)}
   catch{
    const range=document.createRange(),selection=getSelection()
    range.selectNodeContents(pre);selection.removeAllRanges();selection.addRange(range)
    if(!document.execCommand('copy'))return
   }
   copy.textContent=tr('Copied','Copiado')
   setTimeout(()=>icon(copy,'copy',copyTitle),1500)
  }
  return update
 }
 function runLink(parent,row){
  const a=link(parent,'#playground/'+row.id,edit,'solid','next')
  a.onclick=()=>web.transfer(row,originalSource(row))
 }
 function draw(parent,row){
  const holder=el('div',parent,null,'lesson-drawing')
  tile(row,holder)
  return holder
 }
 if(view==='quick-start'){
  const row=byId.get('triangle-altitude')
  const intro=el('div',main,null,'page-heading')
  el('h1',intro,tr('Quick start','Guía rápida'))
  link(intro,'#reference',tr('Language reference','Referencia del lenguaje'),'sub-link','next')
  const group=el('section',main,null,'first-lesson')
  const text=el('div',group,null,'first-text')
  el('h2',text,tr('Your first moving triangle','Tu primer triángulo interactivo'))
  el('p',text,tr('Drag C past either end of the base. The foot H follows C, even when it leaves the triangle.','Arrastra C más allá de un extremo de la base. El pie H sigue a C, incluso cuando queda fuera del triángulo.'))
  const update=sample(text,row)
  const task=el('p',text,null,'try')
  task.append(tr('In the editor, replace ','En el editor, cambia '))
  el('code',task,'drag(-1,2')
  task.append(tr(' with ',' por '))
  el('code',task,'drag(4,2')
  task.append(tr(' and select Run. Where does H start now?',' y pulsa Ejecutar. ¿Dónde aparece H ahora?'))
  const buttons=el('div',text,null,'cta')
  runLink(buttons,row)
  draw(group,row)
  const steps=el('section',main,null,'lesson-steps')
  for(const [index,[title,note]] of [
   ['A, B, C',tr('Coordinates fix A and B. The first pair in drag sets the initial position of C. The next four numbers bound its motion.','Las coordenadas fijan A y B. El primer par de drag sitúa a C. Los cuatro números siguientes limitan su movimiento.')],
   ['altitude(C,A,B)',tr('The perpendicular from C meets the line through A and B at H. The .extend modifier draws the part of the base needed to reach it.','La perpendicular desde C corta la recta que pasa por A y B en H. El modificador .extend prolonga la base cuando hace falta.')],
   ['move(C,4.7,1.4)',tr('Switch to Animated for a guided motion toward this target. Choose Interactive to move C yourself, or Static to save one frame.','Elige Animado para que C se desplace hacia este destino. Con Interactivo lo mueves tú y con Estático guardas un fotograma.')]
  ].entries()){
   const item=el('div',steps)
   el('small',item,'0'+(index+1))
   el('code',item,title)
   el('p',item,note)
  }
  const exports=el('section',main,null,'lesson-ending')
  el('h2',exports,tr('Keep the drawing and its code','Conserva el dibujo y su código'))
  el('p',exports,tr('Save the .dd source or export the SVG. Open an interactive SVG in its own browser tab to drag points. To change the program later, use Open file in the editor.','Guarda el código .dd o exporta el SVG. Abre un SVG interactivo en su propia pestaña para mover los puntos. Para cambiar el programa más adelante, usa Abrir archivo en el editor.'))
  link(exports,'#reference/cli',tr('Compile a file from the terminal','Compilar un archivo en la terminal'),'sub-link','next')
  return {update}
 }
 const index=[
  ['geometry','triangle-altitude',tr('Points and lines','Puntos y rectas'),'drawings',
   tr('Define points before using their names. Apply modifiers from left to right. The altitude is a construction with a named foot, so H is available to later instructions.','Define los puntos antes de usar sus nombres. Aplica modificadores de izquierda a derecha. La altura tiene un pie con nombre, así que puedes usar H en las instrucciones siguientes.'),'drag · polygon · altitude · names · fit'],
  ['constraints','studio-chord',tr('Constraints','Restricciones'),'constraints',
   tr('Put B on a circle and derive the midpoint M. When B moves, the chord and both dependent segments follow it. Change the radius in both on and circle to preserve the construction.','Sitúa B en una circunferencia y calcula el punto medio M. Al mover B se actualizan la cuerda y los segmentos dependientes. Cambia el radio en on y en circle para conservar la construcción.'),'on · mid · segment · right · swing'],
  ['functions','tangent-to-a-parabola',tr('Functions','Funciones'),'analysis',
   tr('A coefficient list starts with the constant term. Here the only nonzero term is the quadratic one. Drag the contact point to follow the local slope.','La lista de coeficientes empieza por el término constante. Aquí solo el término cuadrático es distinto de cero. Desplaza el punto de contacto para seguir la pendiente local.'),'tangent · move · liveMath'],
  ['regions','studio-cycle-level-between',tr('Regions','Regiones'),'lab-level',
   tr('The first two expressions define the boundaries. The next two numbers set the integration interval. The remaining arguments describe the view.','Las dos primeras expresiones definen las fronteras. Los dos números siguientes fijan el intervalo de integración. El resto de los argumentos define la vista.'),'region · between · sin'],
  ['surfaces','studio-torus',tr('Surfaces in 3D','Superficies 3D'),'equations',
   tr('The first radius locates the center of the tube. The second sets its thickness. Drag the drawing to orbit and inspect the two parameter curves.','El primer radio sitúa el centro del tubo y el segundo fija su radio. Gira la figura para examinar las dos curvas paramétricas.'),'torus · u · v'],
  ['scenes','visual-lens',tr('Drawing a scene','Dibujar una escena'),'scenes',
   tr('A scene declares width, height and duration. Its coordinates start at the upper left. One horizontal control moves the lens and all rays together.','Una escena declara ancho, alto y duración. El origen está arriba a la izquierda. Un solo control horizontal mueve a la vez la lente y los rayos.'),'scene · drag · handle · path · label'],
  ['repeat','visual-orbit',tr('Repetition and color','Repetición y color'),'scenes',
   tr('The index starts at zero. Each iteration rotates a local coordinate system and varies the minor radius. Both uses of 96 determine how finely the half-turn is sampled.','El índice empieza en cero. Cada iteración gira un sistema de coordenadas local y cambia el radio menor. Las dos apariciones de 96 determinan cuántas muestras cubren media vuelta.'),'each · tint · group · ellipse · end'],
  ['palette','visual-wave',tr('Color palettes','Paletas de color'),'scenes',
   tr('Name the palette P to access its colors. Each Bézier curve blends P.primary and P.secondary in a different proportion. Try a new palette in the header, then drag the ribbon up or down.','Asigna el nombre P a la paleta para usar sus colores. Cada curva de Bézier mezcla P.primary y P.secondary en una proporción distinta. Cambia la paleta en la barra superior y arrastra la cinta hacia arriba o hacia abajo.'),'palette · primary · secondary · tint · path'],
  ['dynamics','scene-lorenz',tr('Dynamical systems','Sistemas dinámicos'),'scenes',
   tr('Two initial positions differ by one thousandth along the first axis. Both use the same differential equations. Sampling a numerical trajectory approximates the solution over a finite time.','Dos posiciones iniciales difieren en una milésima sobre el primer eje. Ambas usan las mismas ecuaciones diferenciales. La trayectoria numérica aproxima la solución durante un tiempo finito.'),'solve · camera · series · observe'],
  ['waves','studio-physicslab-odd-harmonics',tr('Waves','Ondas'),'lab-physics',
   tr('Build an approximation with the first four odd harmonics. Try odd(7) to see how three more rotating components affect the sum.','Construye una aproximación con los cuatro primeros armónicos impares. Prueba odd(7) para ver cómo afectan a la suma tres componentes más.'),'waves · odd · symbols'],
  ['automata','machine-01',tr('Finite automata','Autómatas finitos'),'graph',
   tr('E accepts even counts of ones. A zero leaves the current state unchanged. A one swaps E and O. Replace the input word in run to compare outcomes.','E acepta palabras con un número par de unos. Un cero conserva el estado. Un uno alterna entre E y O. Cambia la palabra en run para comparar resultados.'),'graph · layer · node · initial · final · run'],
  ['grammar','tl-grammar-ambiguity',tr('Grammars','Gramáticas'),'graph',
   tr('The same word has two parse trees. Read each tree from the leaves to its root to identify which operation would be evaluated last.','La misma palabra admite dos árboles sintácticos. Lee cada árbol desde las hojas hasta la raíz para descubrir qué operación se evaluaría al final.'),'graph · rule · compareTrees'],
  ['engineering','I01-B',tr('Loads and reactions','Cargas y reacciones'),'networks',
   tr('One parameter moves the loaded joint P. The model recomputes the forces at a pin and a roller. The last argument of reaction controls the drawing scale.','Un parámetro desplaza la articulación P que soporta la carga. El modelo recalcula las fuerzas en los apoyos. El último argumento de reaction controla la escala del dibujo.'),'model · truss · bar · load · reaction'],
  ['chemistry','discipline-53',tr('Molecules','Moléculas'),'molecules',
   tr('Name each atom, connect the bonds and declare the free pairs. The views share atom identities. The coordinates here are for illustration.','Nombra los átomos, conecta los enlaces y declara los pares libres. Las vistas comparten las identidades de los átomos. Estas coordenadas son ilustrativas.'),'molecule · bond · pairs · views'],
  ['data','studio-cycle-data-kiln',tr('Data and bins','Datos e intervalos'),'data',
   tr('Four bins require five increasing boundaries. Keep numerical data in the same units as the horizontal axis. A null records a missing observation.','Cuatro intervalos necesitan cinco límites crecientes. Usa las mismas unidades en los datos y en el eje horizontal. Un valor null indica una observación ausente.'),'data · histogram · bins · values'],
  ['cli',null,tr('Command line','Línea de comandos'),'start',tr('Save the example below as triangle-altitude.dd. With Node.js 24 and a current checkout of Ð-Draw, run the command from the root of the repository.','Guarda el ejemplo de abajo como triangle-altitude.dd. Con Node.js 24 y una copia actual de Ð-Draw, ejecuta el comando desde la raíz del repositorio.'),'draw · static · interactive · animated']
 ]
 const shell=el('div',main,null,'reference')
 const side=el('aside',shell)
 el('h1',side,tr('Reference','Referencia'))
 const query=el('input',side)
 query.type='search';query.placeholder=tr('Find a command','Buscar un comando')
 query.setAttribute('aria-label',query.placeholder)
 const links=el('div',side,null,'index')
 const pick=el('select',side,null,'ref-menu')
 pick.setAttribute('aria-label',tr('Topic','Tema'))
 const topic=index.find(topic=>topic[0]===id)||index[0]
 for(const [slug,example,title,,,commands] of index){
  const nav=link(links,'#reference/'+slug,title)
  const opt=el('option',pick,title)
  opt.value=slug
  nav.dataset.keys=norm(title+' '+commands+' '+slug)
  if(slug===topic[0])nav.setAttribute('aria-current','page')
 }
 pick.value=topic[0]
 pick.onchange=()=>{location.hash='reference/'+pick.value}
 const empty=el('small',side,tr('No results','Sin resultados'))
 empty.hidden=true
 query.oninput=()=>{
  const text=norm(query.value.trim())
  for(const a of links.children)a.hidden=!a.dataset.keys.includes(text)
  empty.hidden=!text||!!links.querySelector('a:not([hidden])')
  side.classList.toggle('searching',!!text)
 }
 query.onkeydown=e=>{
  if(e.key==='Enter')links.querySelector('a:not([hidden])')?.click()
  if(e.key==='Escape'){query.value='';query.oninput()}
 }
 const [slug,example,title,guide,description,commands]=topic
 const lesson=el('section',shell,null,'reference-topic')
 el('h2',lesson,title)
 el('p',lesson,description)
 el('code',lesson,commands)
 const row=byId.get(example||'triangle-altitude')
 if(slug==='cli'){
  const pre=el('pre',lesson,'node sdk/generate-cli.cjs draw triangle-altitude.dd triangle.svg interactive','command')
  pre.tabIndex=0
 }
 const body=el('div',lesson,null,'lesson-body')
 const sampleArea=el('div',body)
 const update=sample(sampleArea,row)
 const actions=el('div',sampleArea,null,'cta')
 runLink(actions,row)
 if(slug==='cli'){
  const file=link(actions,'',tr('Save .dd','Guardar .dd'),'secondary','download')
  file.download=row.id+'.dd'
  file.href='data:text/plain;charset=utf-8,'+encodeURIComponent(row.source+'\n')
 }
 draw(body,row)
 const nav=el('div',lesson,null,'next-links')
 link(nav,repo+'/blob/HEAD/sdk/skills/math-diagrams/references/'+guide+'.md',tr('Read the guide on GitHub','Ver la guía en GitHub'),'sub-link','external')
 const next=index[index.indexOf(topic)+1]
 if(next)link(nav,'#reference/'+next[0],next[2],'sub-link','next')
 return {update}
}
