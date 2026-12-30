'use strict';

const identifier = /^[A-Za-z0-9_]{1,32}$/;
const roles = ['primary', 'secondary', 'tertiary', 'quaternary', 'warning', 'ink', 'muted', 'grid'];
const sides = {top:[0,-1], right:[1,0], bottom:[0,1], left:[-1,0]};

function readArgs(raw) {
  if (!raw?.trim()) return [];
  const tokens = /\s*("(?:[^"\\\r\n]|\\.)*"|[\w.+-]+)\s*(,|$)/y;
  const args = [];
  while (tokens.lastIndex < raw.length) {
    const token = tokens.exec(raw);
    if (!token || token[2] && tokens.lastIndex === raw.length) throw SyntaxError('Invalid graph arguments: ' + raw);
    args.push(token[1]);
  }
  return args;
}

function readLabel(token, limit) {
  if (!token?.startsWith('"')) throw SyntaxError('Expected a quoted graph label');
  const label = JSON.parse(token);
  if ([...label].length > limit || /[\u0000-\u001f\ud800-\udfff\ufffe\uffff]/u.test(label)) {
    throw RangeError('Graph label must use at most ' + limit + ' printable characters');
  }
  return label;
}

function graphCommands(source) {
  if (typeof source !== 'string' || source.length > 8192) throw RangeError('Graph source must be text of at most 8192 characters');
  const statements = source.match(/"(?:[^"\\\r\n]|\\.)*"|[^";\r\n]+|[;\r\n]|"/g) ?? [];
  const commands = [];
  let statement = '';
  for (const token of statements) {
    if (/^[;\r\n]$/.test(token)) {
      if (statement.trim()) commands.push(statement.trim());
      statement = '';
    } else {
      statement += token;
    }
  }
  if (statement.trim()) commands.push(statement.trim());
  if (!/^graph\(\s*\)$/.test(commands.shift() ?? '')) throw SyntaxError('Start graph source with graph()');

  return commands
}

function parseGraph(source) {
  const commands=graphCommands(source)
  const spec = {kind:'graph', id:'graph', title:'Graph', layout:'right', layers:[], nodes:[], edges:[]};
  const edgeTex=new Map(), groups=new Map(), types=commands.filter(c=>/^mathjax\(\s*\)$/.test(c))
  if(types.length>1)throw SyntaxError('Use mathjax() once')
  if(types.length)spec.mathjax=true
  function display(token,limit){
    if(!spec.mathjax)return readLabel(token,limit)
    if(!token?.startsWith('"'))throw SyntaxError('Expected quoted TeX')
    const src=token.slice(1,-1)
    if(src)require('./typeset.cjs')(src)
    return src
  }
  function proofLabel(token,limit){
    return spec.mathjax&&token?.includes('\\')?display(token.replace(/\\\\/g,'\\'),limit):readLabel(token,limit)
  }
  const known = new Set();
  const styled = new Map();
  const edgeIds = new Set();
  const pins = new Map();
  const singletons = new Set();
  const accepting = new Set();
  const selected = new Set();
  const annotations = [];
  const actions=[]
  let initial = null;
  const checkId = id => {
    if (!identifier.test(id ?? '') && !(spec.mathjax&&/^\w{1,15}\.\w{1,16}$/.test(id))) throw SyntaxError('Expected a graph identifier');
    return id;
  };
  const checkRole = role => {
    if (!roles.includes(role)) throw RangeError('Unknown graph color role: ' + role);
    return role;
  };

  for (let command of commands) {
    const wave=/^(?:\w+\s*:\s*)?[\w.]+\s*~>/.test(command)
    if(wave)command=command.replace('~>','->')
    const edge = /^(?:(\w+)\s*:\s*)?([\w.]+)\s*(->|--)\s*([\w.]+)(?:\s*\((.*)\))?$/.exec(command);
    if (edge) {
      const [,name,from,operator,to,options] = edge;
      checkId(from);
      checkId(to);
      const directed = operator === '->';
      const pair = directed ? [from,to] : [from,to].sort();
      const id = name ? checkId(name) : pair.join(directed ? '-' : '--');
      if (edgeIds.has(id)) throw RangeError('Duplicate graph edge: ' + id);
      edgeIds.add(id);
      const [text,role = 'muted',style = 'solid',route,...extra] = readArgs(options);
      if (extra.length || !['solid','dashed'].includes(style)) throw SyntaxError('Invalid graph edge style');
      const bend = route === undefined || from === to ? null : Number(route);
      const side = from === to ? route ?? null : null;
      if (bend !== null && (!Number.isFinite(bend) || Math.abs(bend) > 65)) throw RangeError('Edge bend must be between −65 and 65');
      if (side && !Object.hasOwn(sides, side)) throw RangeError('Loop side must be top, right, bottom or left');
      const visible=text===undefined?'':display(text,48)
      const label=spec.mathjax?visible.replace(/\\(?:var)?epsilon\b */g,'ε').replace(/\\(?:to|rightarrow)\b */g,'→'):visible
      spec.edges.push({id,from,to,directed,label,role:checkRole(role),style,bend,side,
        ...(visible!==label?{tex:visible}:{}),...(wave?{wordPath:true}:{})});
      if (spec.edges.length > 256) throw RangeError('Graph supports at most 256 edges');
      continue;
    }

    const call = /^(\w+)\s*\((.*)\)$/.exec(command);
    if (!call) throw SyntaxError('Invalid graph statement: ' + command);
    const [,name,options] = call;
    const args = readArgs(options);
    if (['id','title','layout','initial'].includes(name)) {
      if (args.length !== 1 || singletons.has(name)) throw SyntaxError('Expected one ' + name + ' declaration with one argument');
      singletons.add(name);
    }
    switch (name) {
      case 'mathjax':
        if(args.length)throw SyntaxError('Use mathjax()')
        break
      case 'tex':
        if(!spec.mathjax||args.length!==2||edgeTex.has(args[0]))throw SyntaxError('Use mathjax() and tex(edgeId,"expression") once per named edge')
        edgeTex.set(checkId(args[0]),display(args[1],256))
        break
      case 'set': {
        const [key,...ids]=args.map(checkId)
        if(!ids.length||groups.has(key)||new Set(ids).size!==ids.length)throw SyntaxError('Use set(name,state,...) with distinct members')
        groups.set(key,ids)
        break
      }
      case 'id':
        if (!/^[A-Za-z][A-Za-z0-9_-]{0,31}$/.test(args[0])) throw SyntaxError('Graph ID must start with a letter');
        spec.id = args[0];
        break;
      case 'title': spec.title = readLabel(args[0],100); break;
      case 'layout':
        if (!['right','up','down','compact','tree','circle'].includes(args[0])) throw RangeError('Graph layout must be right, up, down, compact, tree or circle');
        spec.layout = args[0];
        break;
      case 'layer':
        if (!args.length) throw SyntaxError('Graph layers must contain nodes');
        for (const id of args) {
          checkId(id);
          if (known.has(id)) throw RangeError('Duplicate graph node: ' + id);
          known.add(id);
        }
        if (known.size > 64) throw RangeError('Graph supports at most 64 nodes');
        spec.layers.push(args);
        break;
      case 'truth': case 'forall': case 'exists':
        if(spec.generator||args.length!==(name==='truth'?1:2))throw SyntaxError('Use truth("P & Q") or forall(U,"P -> Q")')
        spec.generator={name,args:[readLabel(args.at(-1),96),name==='truth'?null:checkId(args[0])]}
        break
      case 'members': case 'difference': case 'overlap': case 'union':
        if(!args.length||name!=='members'&&args.length!==3)throw SyntaxError('Use members(A,x,y) or a binary set operation')
        ;(spec.setDefs??=[]).push([name,...args.map(checkId)])
        break
      case 'incidence':
        if(spec.generator||args.length)throw SyntaxError('Use incidence() after named sets')
        spec.generator={name,args}
        break
      case 'map':
        if(!args.length)throw SyntaxError('Use map(edge,image1,image2)')
        ;(spec.maps??=[]).push(args.map(checkId))
        break
      case 'commutes':
        if(spec.parallel||args.length!==2)throw SyntaxError('Compare two directed paths')
        spec.parallel=args.map(a=>readLabel(a,128).trim().split(/\s+/).map(checkId))
        break
      case 'premise': case 'infer': {
        if(spec.generator&&spec.generator.name!=='proof')throw SyntaxError('Use one graph generator')
        const [id,formula,rule,...parents]=args
        if(name==='premise'?args.length!==2:!parents.length||new Set(parents).size!==parents.length)
          throw SyntaxError('Use premise(A,"P") or infer(C,"Q","rule",A,B)')
        spec.generator={name:'proof',args:[]}
        const row={id:checkId(id),label:proofLabel(formula,36),parents:parents.map(checkId)}
        if(rule)row.rule=proofLabel(rule,16)
        if(!row.label||rule&&!row.rule)throw SyntaxError('Use nonempty formulas and rule labels')
        ;(spec.proof??=[]).push(row)
        break
      }
      case 'expand':
        if(spec.generator||args.length!==1)throw SyntaxError('Use expand(depth)')
        spec.generator={name,args:[Number(args[0])]}
        break
      case 'rule': {
        const [lhs,...rhs]=args
        if(!/^[A-Z]$/.test(lhs)||!rhs.length)throw SyntaxError('Use rule(E,"E+E","x")')
        const alternatives=rhs.map(s=>readLabel(s,8))
        if(alternatives.some(s=>!/^[-a-zA-Z0-9+*()=<>/]+$/.test(s)))throw SyntaxError('Use nonempty rule alternatives without spaces')
        ;(spec.rules??=[]).push([lhs,alternatives])
        break
      }
      case 'parse':
        if(spec.generator||args.length<1||args.length>2)throw SyntaxError('Use parse("word",choice)')
        spec.generator={name,args:[readLabel(args[0],20),Number(args[1]??1)]}
        break
      case 'factor': case 'residues': case 'permutations': case 'partitions': case 'necklaces': case 'bracelets':
        if(spec.generator)throw SyntaxError('Use one finite collection')
        spec.generator={name,args}
        break
      case 'operation':
        if(spec.operation||args.length!==1||!['add','multiply'].includes(args[0]))throw SyntaxError('Use operation(add) or operation(multiply)')
        spec.operation=args[0]
        break
      case 'hasse':
        if(spec.hasse||args.length)throw SyntaxError('Use hasse() once')
        spec.hasse=true
        break
      case 'hyper': {
        const [id,...members]=args.map(checkId)
        if(members.length<2||new Set(members).size!==members.length)throw SyntaxError('Use at least two distinct members')
        const groups=spec.hyperedges??=[]
        if(groups.length>=64)throw RangeError('Too many hyperedges')
        groups.push({id,members})
        break
      }
      case 'arrange':
        if(spec.fixed)throw SyntaxError('Use one arrange statement')
        spec.fixed=args.map(checkId)
        break
      case 'selectEdge':
        if(spec.selectedEdges||!args.length)throw SyntaxError('List selected edge identifiers once')
        spec.selectedEdges=args.map(checkId)
        break
      case 'selected':
        if (!args.length) throw SyntaxError('Expected selected nodes');
        for (const id of args) { checkId(id); if (selected.has(id)) throw RangeError('Duplicate selected node: ' + id); selected.add(id); }
        break;
      case 'annotation': {
        const [where,label,role = 'ink',...extra] = args;
        if (extra.length || !['top','bottom'].includes(where)) throw SyntaxError('Expected annotation(top|bottom, label, role)');
        annotations.push({where,label:display(label,100),role:checkRole(role)});
        if (annotations.length > 8) throw RangeError('Graph supports at most 8 annotations');
        break;
      }
      case 'pin': {
        const [id,t,side,gap='4']=args;
        if(args.length<3||args.length>4||pins.has(id)||!(+t>=.05&&+t<=.95)||
          !['left','right'].includes(side)||!(+gap>=0&&+gap<=32))
          throw RangeError('Use pin(edge, fraction .05 to .95, left or right, gap 0 to 32) once per edge');
        pins.set(checkId(id),{t:+t,side,gap:+gap});
        break;
      }
      case 'regex':
        if(spec.pattern!==undefined||args.length!==1)throw SyntaxError('Use one regular expression')
        spec.pattern=readLabel(args[0],128)
        break
      case 'subsets': case 'minimize':
        if(spec.subsetView||args.length)throw SyntaxError('Choose subsets() or minimize()')
        spec.subsetView=name
        break
      case 'alphabet':
        if(spec.alphabet||args.length!==1)throw SyntaxError('Use alphabet("ab") once')
        spec.alphabet=[...readLabel(args[0],32)]
        if(!spec.alphabet.length||new Set(spec.alphabet).size!==spec.alphabet.length||spec.alphabet.includes('ε'))throw TypeError('Use unique alphabet symbols excluding ε')
        break
      case 'guard': case 'update':
        if(args.length!==2)throw SyntaxError('Use guard(edge,"x<=4") or update(edge,reset)')
        actions.push([name,checkId(args[0]),name==='guard'?readLabel(args[1],48):args[1]])
        break
      case 'timed': case 'counter':
        if(spec.query)throw SyntaxError('Use one graph execution')
        spec.query=require('./graph-guarded.cjs').query(name,args,readLabel)
        break
      case 'stack': case 'tape': {
        const size=name==='stack'?2:1
        if(spec.query||args.length<size||args.length>size+1)throw SyntaxError('Use stack("word","Z",limit) or tape("word",limit)')
        const word=readLabel(args[0],64),bottom=size===2?readLabel(args[1],1):''
        if(!/^[A-Za-z0-9_]*$/.test(word)||size===2&&!/^[A-Za-z0-9_]$/.test(bottom))throw SyntaxError('Use letters, digits or underscore')
        const limit=Number(args[size]??64)
        if(!Number.isInteger(limit)||limit<1||limit>96)throw RangeError('Use a step limit of 1 through 96')
        spec.query={algorithm:name,args:[word,bottom,limit]}
        break
      }
      case 'nfa': case 'bfs': case 'dfs': case 'matching': case 'flow': case 'spanning':
        if(name==='matching'&&args.length===1&&args[0]==='paths'){spec.augmenting=true;args.pop()}
        if(spec.query||args.length!==({nfa:1,bfs:1,dfs:1,matching:0,flow:2,spanning:0})[name])throw SyntaxError('Check arguments for '+name+' and use one execution')
        spec.query={algorithm:name,args:name==='nfa'?[readLabel(args[0],64)]:args.map(checkId)}
        break
      case 'shortest':
        if(spec.query||args.length!==2)throw SyntaxError('Use one shortest(start,end)')
        spec.query={route:args.map(checkId)}
        break
      case 'run':
        if(spec.query||args.length!==1)throw SyntaxError('Use one run("word")')
        spec.query={word:readLabel(args[0],64)}
        break
      case 'trace':
        if(args.length||spec.trace)throw SyntaxError('Use one trace()')
        spec.trace=true
        break
      case 'table':
        if (args.length || spec.table) throw SyntaxError('Use one table()');
        spec.table = true;
        break;
      case 'initial': initial = checkId(args[0]); break;
      case 'final':
        if (!args.length) throw SyntaxError('Expected accepting states');
        for (const id of args) {
          checkId(id);
          if (accepting.has(id)) throw RangeError('Duplicate accepting state: ' + id);
          accepting.add(id);
        }
        break;
      case 'node': {
        const [id,text,role = 'primary',...extra] = args;
        checkId(id);
        if (extra.length || styled.has(id)) throw SyntaxError('Expected one node style per node');
        styled.set(id,{label:display(text,36),role:checkRole(role),...(args.length===3?{explicitRole:true}:{})});
        break;
      }
      default: throw SyntaxError('Unknown graph statement: ' + name);
    }
  }

  if(spec.maps&&!spec.parallel)throw TypeError('Use map with commutes')
  if(spec.setDefs&&!spec.parallel&&!['incidence','forall','exists'].includes(spec.generator?.name))throw TypeError('Use sets with incidence, quantification or commutes')
  if(spec.setDefs||spec.parallel||spec.generator?.name==='incidence')spec.sets=require('./graph-finite.cjs').evaluate(spec.setDefs||[])
  if(spec.rules&&!['parse','expand'].includes(spec.generator?.name))throw SyntaxError('Use parse or expand with rules')
  if(spec.operation&&(spec.generator?.name!=='residues'||spec.query))
    throw TypeError('Use operation on residues without execution')
  if(spec.generator){
    if(known.size||spec.edges.length||spec.pattern!==undefined||spec.hyperedges||spec.hasse)
      throw TypeError('Generated graphs define their own vertices and edges')
    const {name,args}=spec.generator
    const g=['truth','forall','exists'].includes(name)?require('./graph-logic.cjs').build(name,args,spec.sets||{})
      :name==='incidence'?require('./graph-finite.cjs').incidence(spec.sets)
      :name==='proof'?require('./graph-grammar.cjs').proof(spec.proof)
      :['parse','expand'].includes(name)?require('./graph-grammar.cjs')[name](spec.rules||[],...args)
      :require('./discrete.cjs')(name,args,readLabel)
    if(g.walk){
      if(spec.query||styled.size)throw TypeError('Generated derivations define their own labels and trace')
      spec.walk=g.walk
    }else spec.collection=g.collection
    if(spec.operation)require('./discrete.cjs').modular(spec.collection,spec.operation)
    spec.layers=g.layers
    spec.edges=g.edges
    spec.layout=g.layout
    for(const {id,label,span,role:generatedRole,selected:active} of g.nodes){
      known.add(id)
      if(active)selected.add(id)
      if(!styled.has(id)){
        const role=spec.operation?(id==='r0'?'muted':g.collection.units.some(([a])=>'r'+a===id)?'secondary':'warning'):'primary'
        styled.set(id,{label,role:generatedRole||role,...span?{span}:{}})
      }
    }
  }
  if(spec.pattern!==undefined){
    if(known.size||spec.edges.length||initial!==null||accepting.size||spec.query?.algorithm!=='nfa')
      throw TypeError('Use regex with nfa and no explicit states or edges')
    const generated=require('./regular-language.cjs').positions(spec.pattern)
    spec.layers=generated.layers
    spec.edges=generated.edges
    initial='0'
    for(const id of spec.layers.flat())known.add(id)
    for(const id of generated.final)accepting.add(id)
  }
  if(spec.subsetView&&spec.query?.algorithm!=='nfa')throw TypeError('Use subsets or minimize with nfa')
  if(spec.hyperedges){
    if(spec.hasse||spec.edges.length||spec.pattern!==undefined)throw TypeError('Use hyper with only vertex layers')
    for(const {id,members} of spec.hyperedges){
      if(members.some(m=>!known.has(m)))throw RangeError('Unknown hypergraph vertex')
      for(const to of members){
        if(spec.edges.length>=256)throw RangeError('Graph supports at most 256 incidences')
        spec.edges.push({id:id+'--'+to,from:id,to,directed:false,label:'',role:'muted',style:'solid',bend:null,side:null})
      }
    }
    spec.layers.push(spec.hyperedges.map(({id})=>{
      if(known.has(id))throw RangeError('Duplicate hyperedge or vertex '+id)
      known.add(id)
      if(!styled.has(id))styled.set(id,{role:'secondary'})
      return id
    }))
  }
  if(spec.hasse){
    if(spec.query||spec.edges.some(e=>!known.has(e.from)||!known.has(e.to)))throw TypeError('Use hasse with declared vertices and no execution')
    spec.edges=require('./graph-order.cjs').covers(spec.layers,spec.edges)
    spec.layout='up'
  }
  for(const id of spec.selectedEdges||[]){
    const edge=spec.edges.find(e=>e.id===id)
    if(!edge)throw TypeError('Unknown named edge '+id)
    edge.selected=true
  }
  for(const [id,pin] of pins){
    const edge=spec.edges.find(e=>e.id===id);
    if(!edge?.label)throw TypeError('Pin requires a named edge with a label: '+id);
    edge.pin=pin;
  }
  if (!known.size) throw RangeError('Declare at least one layer');
  if (spec.layout === 'compact' && (spec.layers.length > 3 || spec.layers.some(layer => layer.length !== 1))) {
    throw RangeError('Compact layout accepts up to three single-state layers');
  }
  for(const [id,tex] of edgeTex){
    const edge=spec.edges.find(e=>e.id===id)
    if(!edge||!tex||!edge.label)throw TypeError('Expected a named, labelled edge: '+id)
    edge.tex=tex
  }
  const guarded=['timed','counter'].includes(spec.query?.algorithm)
  if(guarded)spec.trace=true
  if(actions.length&&!guarded)throw TypeError('Use guard and update with timed or counter')
  for(const [name,id,value] of actions){
    const edge=spec.edges.find(e=>e.id===id)
    if(!edge||Object.hasOwn(edge,name))throw TypeError('Use '+name+' once per named edge: '+id)
    edge[name]=value
  }
  const members=id=>groups.get(id)??[id]
  for(const [key,ids] of groups){
    if(known.has(key)||ids.some(id=>!known.has(id)))throw RangeError('Invalid state set: '+key)
  }
  const starts=new Set(initial===null?[]:members(initial))
  const finals=new Set([...accepting].flatMap(members))
  if(starts.size>1&&spec.query&&spec.query.algorithm!=='nfa')throw TypeError('Expected one initial state for deterministic execution')
  if(spec.edges.some(e=>e.wordPath)&&(spec.query||spec.parallel))throw TypeError('A word path is illustrative. Expand it into transitions before execution')
  if(groups.size){
    const edges=[],ids=new Set()
    for(const edge of spec.edges){
      const expanded=groups.has(edge.from)||groups.has(edge.to)
      if(expanded&&edge.pin)throw TypeError('Pin individual edges instead of a state set')
      for(const from of members(edge.from))for(const to of members(edge.to)){
        const id=expanded?edge.id+'-'+from+'-'+to:edge.id
        if(ids.has(id)||edges.length>=256)throw RangeError('Duplicate or excessive expanded edges')
        ids.add(id)
        edges.push({...edge,id,from,to})
      }
    }
    spec.edges=edges
    spec.stateSets=Object.fromEntries(groups)
  }
  const references = [...(spec.fixed||[]),...styled.keys(),...finals,...selected,...spec.edges.flatMap(edge => [edge.from,edge.to])];
  references.push(...starts);
  for (const id of references) if (!known.has(id)) throw RangeError('Unknown graph node: ' + id);
  spec.nodes = [...known].map(id => ({
    id, label:spec.mathjax?id.split('.').at(-1):id, role:'primary', ...styled.get(id), initial:starts.has(id), final:finals.has(id)
  }));
  if (selected.size) spec.nodes.forEach(node => { if (selected.has(node.id)) node.selected = true; });
  if (annotations.length) spec.annotations = annotations;
  if (spec.layout === 'tree') {
    const depth = new Map(spec.layers.flatMap((layer,i) => layer.map(id => [id,i])));
    const parents = new Set();
    for (const edge of spec.edges) {
      if (depth.get(edge.to) !== depth.get(edge.from)+1 || parents.has(edge.to)) throw RangeError('Tree edges must connect adjacent layers with one parent');
      parents.add(edge.to);
    }
    if (spec.layers[0].length !== 1 || parents.size !== known.size-1) throw RangeError('Tree requires one root and one parent per other node');
  }
  if(spec.parallel){
    if(spec.generator||spec.query||spec.hasse||spec.hyperedges)throw TypeError('Use commutes on an explicit directed graph')
    spec.comparison=require('./graph-finite.cjs').compare(spec)
  }
  if (spec.table && (!spec.query || spec.query.word === undefined)) throw SyntaxError('table() requires run("word")');
  if(spec.alphabet&&!guarded&&spec.query?.word===undefined&&spec.query?.algorithm!=='nfa')throw TypeError('Use alphabet with run, nfa, timed or counter')
  if(spec.trace){
    const machine=guarded||spec.query?.word!==undefined||['nfa','stack'].includes(spec.query?.algorithm)
    if(!spec.mathjax||!machine||spec.table||spec.subsetView)
      throw TypeError('Use trace() with mathjax() and run, nfa, stack, timed or counter, without a table')
    // A literal underscore is valid in a stack alphabet but starts a TeX subscript.
    for(const edge of spec.edges)if(edge.label.includes('\\_')){
      edge.tex??=edge.label
      edge.label=edge.label.replace(/\\_/g,'_')
    }
  }
  if(guarded)require('./graph-guarded.cjs').prepareEdges(spec)
  if(spec.query)spec.walk=spec.query.algorithm?require('./graph-execution.cjs')(spec):spec.query.route?require('./graph-walk.cjs').shortest(spec,...spec.query.route):require('./graph-walk.cjs').run(spec,spec.query.word)
  if(spec.trace)require('./graph-trace.cjs').prepare(spec.walk)
  if(spec.subsetView){
    if(spec.walk.subsets.length>32||spec.walk.alphabet.length>12)throw RangeError('Subset display supports 32 rows and 12 symbols')
    if(spec.subsetView==='minimize')spec.walk.distinguish=require('./regular-language.cjs').distinguish(spec.walk)
  }
  return spec;
}

// Root layerPositions interpolation with fixed compact slots for later state edits.
function layerPositions(layers, layout, width, height) {
  const lerp = (a,b,i,n) => n === 1 ? (a+b)/2 : a+(b-a)*i/(n-1);
  return new Map(layers.flatMap((layer,i) => layer.map((id,j) => {
    if (layout === 'compact') return [id,[[188,153],[332,153],[449,153]][i]];
    if (layout === 'right') return [id,[lerp(87,width-87,i,layers.length),lerp(61,height-61,j,layer.length)]];
    const y = layout === 'up' ? lerp(height-49,49,i,layers.length) : lerp(49,height-49,i,layers.length);
    return [id,[lerp(87,width-87,j,layer.length),y]];
  })));
}

const add = (a,b,k = 1) => [a[0]+b[0]*k,a[1]+b[1]*k];
const sub = (a,b) => add(a,b,-1);
const normal = ([x,y]) => [-y,x];
const unit = v => {
  const length = Math.hypot(...v);
  return length ? v.map(x => x/length) : [1,0];
};
const point = p => p.map(n => +n.toFixed(3)).join(' ');
const escape = s => String(s).replace(/[&<>"']/g,c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'})[c]);

// Root network quadratic route, clipped against each painted node silhouette.
function connect(a,b,bend) {
  const delta = sub(b.at,a.at);
  const n = normal(unit(delta));
  const at = t => add(add(a.at,delta,t),n,4*bend*t*(1-t));
  const t = firstExit(a,at);
  const s = 1-firstExit(b,u => at(1-u));
  const start = at(t);
  const end = at(s);
  const control = add(start,add(delta,n,4*bend*(1-2*t)),(s-t)/2);
  return {d:'M'+point(start)+' Q'+point(control)+' '+point(end),end,tangent:sub(end,control),
    labelAt:add(at(.5),n,bend < 0 ? -14 : 14), at:u => at(t+(s-t)*u)};
}

function firstExit(node, at) {
  let lo = 0;
  let hi = .5;
  for (let i = 0; i < 24; i++) {
    const t = (lo+hi)/2;
    const [x,y] = sub(at(t),node.at);
    const box = node.w > 0;
    const dx = Math.max(0,Math.abs(x)-(box ? node.w/2-7 : 0));
    const dy = Math.max(0,Math.abs(y)-(box ? node.h/2-7 : 0));
    if (Math.hypot(dx,dy) < (box ? 7 : node.r)+1) lo = t;
    else hi = t;
  }
  return hi;
}

// Root self-loop uses two cubic segments and a short apex for compact states.
function self(node, side, short, circular) {
  const d = sides[side];
  const n = normal(d);
  const radius = node.w ? (d[0] ? node.w : node.h)/2 : node.r;
  const size = short ? 24 : 31;
  const p = (forward,across) => add(add(node.at,d,forward),n,across);
  if(circular){
    const R=15,half=10
    const center=Math.sqrt((radius+1)**2-half**2)+Math.sqrt(R**2-half**2)
    const limit=Math.PI-Math.asin(half/R)
    const at=t=>p(center+R*Math.cos((2*t-1)*limit),R*Math.sin((2*t-1)*limit))
    return {d:'M'+point(at(0))+' A15 15 0 1 1 '+point(at(1)),end:at(1),
      tangent:sub(at(1),at(.999)),at,labelAt:p(center+R+12,0)}
  }
  const base = node.w ? radius+1 : (radius+1)*.8;
  const spread = node.w ? ((d[0] ? node.h : node.w)*.22) : (radius+1)*.6;
  const start = p(base,-spread);
  const end = p(base,spread);
  const apex = p(radius+size,0);
  const shoulder = sign => p(radius+size,sign*21);
  const neck = sign => p(radius+5,sign*(spread+8));
  const cubic = (a,b,c,d,t) => add(add(add(a.map(x => x*(1-t)**3),b,3*t*(1-t)**2),c,3*t*t*(1-t)),d,t**3);
  return {d:'M'+point(start)+' C'+point(neck(-1))+' '+point(shoulder(-1))+' '+point(apex)
    +' C'+point(shoulder(1))+' '+point(neck(1))+' '+point(end),
    end,tangent:sub(end,neck(1)),labelAt:p(radius+size+12,0),
    at:t => t <= .5 ? cubic(start,neck(-1),shoulder(-1),apex,2*t)
      : cubic(apex,shoulder(1),neck(1),end,2*t-1)};
}

function arrow(end,tangent,color) {
  const along = unit(tangent);
  const cross = normal(along);
  const base = add(end,along,-8);
  return '<polygon points="'+point(add(base,cross,3.8))+' '+point(end)+' '+point(add(base,cross,-3.8))+'" fill="'+color+'"/>';
}

function bounds(node) {
  const [x,y] = node.at;
  return [x,y,node.w ? node.w/2 : node.r,node.w ? node.h/2 : node.r];
}

function boxGap([x,y,w,h],[a,b,u,v]) {
  return Math.max(Math.abs(x-a)-w-u,Math.abs(y-b)-h-v);
}

function edgeRoute(a,b,bend,obstacles) {
  const candidates = [bend,-34,34,-53,53,-65,65];
  for (const candidate of candidates) {
    const route = connect(a,b,candidate);
    const clear = Array.from({length:25},(_,i) => route.at(i/24))
      .every(([x,y]) => obstacles.every(box => boxGap([x,y,4,4],box) >= 0));
    if (clear) return route;
  }
  return connect(a,b,bend);
}

function labelPosition(p,pad,occupied,edgeSamples,width,height) {
  let best;
  let bestScore = -Infinity;
  for (const [dx,dy] of [[0,0],[0,-14],[0,14],[-22,0],[22,0],[-22,-15],[22,-15],[-22,15],[22,15],[0,-28],[0,28],[0,-42],[0,42],[-24,-32],[24,-32],[-24,32],[24,32],[-44,0],[44,0],[-45,-30],[45,-30],[-45,30],[45,30]]) {
    const x = Math.max(pad,Math.min(width-pad,p[0]+dx));
    const y = Math.max(10,Math.min(height-10,p[1]+dy));
    const box = [x,y,pad,9];
    let gap = 9;
    for (const other of occupied) gap = Math.min(gap,boxGap(box,other));
    for (const sample of edgeSamples) gap = Math.min(gap,boxGap(box,sample));
    const score = gap* (gap<0?5:1)-Math.hypot(x-p[0],y-p[1])*.12;
    if (score > bestScore) {
      bestScore = score;
      best = box;
    }
  }
  occupied.push(best);
  return best.slice(0,2);
}

// Estimate natural serif advances for layout only. Never stretch the glyphs.
function measure(value,size,mono){
  return [...value].reduce((w,ch)=>w+size*(mono ? .63 :
    /[ilj.,' ]/.test(ch) ? .29 :/[MWmw]/.test(ch) ? .86 :/[A-Z]/.test(ch) ? .7 : .5),0);
}

// Measure clearance from the actual route, including the text's projected
// half-width along its normal. Try both banks before moving along the edge.
function nearEdge(route,halfWidth,halfHeight,occupied,samples,width,height,onConflict,outside=false){
  let best,score=Infinity;
  for(const t of [.5,.42,.58,.34,.66,.25,.75]){
    const anchor=route.at(t);
    const n=normal(unit(sub(route.at(t+.01),route.at(t-.01))));
    const extent=Math.abs(n[0])*halfWidth+Math.abs(n[1])*halfHeight;
    for(const step of [3,6,9,12,16,20,24])for(const sign of outside?[-1,1]:[1,-1]){
      const [x,y]=add(anchor,n,sign*(extent+step));
      const box=[x,y,halfWidth,halfHeight];
      let gap=Math.min(x-halfWidth,width-x-halfWidth,y-halfHeight,height-y-halfHeight);
      for(const other of occupied)gap=Math.min(gap,boxGap(box,other));
      for(const other of samples)gap=Math.min(gap,boxGap(box,other));
      const cost=Math.max(0,1-gap)*100+step+Math.abs(.5-t)*32;
      if(cost<score){best=box;score=cost}
      if(score===3)break;
    }
    if(score===3)break;
  }
  if(score>=100)onConflict();
  occupied.push(best);
  return best.slice(0,2);
}

function graphRenderer(spec, colors, design, classic=false, previous=false, oldMarkers=false, priorStateColors=false, wideStates=false, formerLayout=false) {
  const neutral = spec.mathjax || !priorStateColors && !classic && !previous && !oldMarkers &&
    spec.nodes.some(n => n.initial || n.final);
  const cursorInk = neutral ? colors.ink : colors.secondary;
  const separate=!oldMarkers&&!previous&&!classic;
  // A selected state already has a solid fill. Keep acceptance inside
  // its boundary and activity outside it, even with a monochrome palette.
  function activity(node,marker,color){
    if(neutral && !node.w){
      // A quiet disk marks execution without changing either state outline.
      const [x,y]=node.at;
      const r=node.selected?2.3:node.r-2;
      const cy=node.selected?y+11:y;
      return '<circle data-current-state="'+node.id+'" cx="'+x+'" cy="'+cy+'" r="'+r+'" fill="'+(node.selected?colors.paper:colors.ink)+'" fill-opacity="'+(node.selected?1:.18)+'"/>';
    }
    if(separate&&node.selected&&!node.w){
      const [x,y]=node.at;
      return '<circle cx="'+x+'" cy="'+y+'" r="'+(node.r+4)+'" stroke="'+color+'" stroke-width="2.5" fill="none"/>';
    }
    return marker+' stroke="'+color+'" stroke-width="3" fill="'+color+'" fill-opacity=".16"/>';
  }
  const scale=design?.typography.scale??1, strokeScale=design?.geometry.strokeScale??1;
  const font=design?.fonts.text??'system-ui, sans-serif';
  const mono=font.includes('monospace');
  const math=spec.mathjax&&require('./typeset.cjs')
  const advance=(s,size)=>math&&s?math(s).width*size:measure(s,size,mono)+(spec.proof||spec.comparison||spec.walk?.algorithm==='logic'?(s.match(/[∨∧→↔¬∀∃⊢⊥⊤∘≠]/g)||[]).length*size*.5:0)
  const boxWidth=label=>classic?Math.min(148,Math.max(58,label.length*8+16)):
    Math.max(50,Math.ceil(advance(label,16*scale))+18);
  // Increase the drawing area when fixed-size nodes would consume the route.
  const longest = Math.max(...spec.layers.map(layer => layer.length));
  const across = spec.layout === 'right';
  const columns = spec.generator?.name==='factor'?spec.collection.primes.length:spec.rules?spec.nodes.filter(n=>!spec.edges.some(e=>e.from===n.id)).length:across ? spec.layers.length : longest;
  const rows = across ? longest : spec.layers.length;
  const stateSize=spec.trace?19:18
  const radius=math?Math.max(22,...spec.nodes.map(n=>{
    const {width,height}=math(n.label)
    return Math.ceil(Math.hypot(width,height)*(stateSize/2)*scale+8)
  })):22
  const depthOf=new Map(spec.layers.flatMap((layer,i)=>layer.map(id=>[id,i])))
  const edgeSize=(spec.trace?18:math?16:classic?14:15)*scale
  const pitches=spec.layers.map(()=>2*radius+(spec.trace?52:math?78:82))
  if(math)for(const edge of spec.edges){
    const from=depthOf.get(edge.from),to=depthOf.get(edge.to)
    if(from===to||from===undefined||to===undefined)continue
    const required=2*radius+advance(edge.tex||edge.label,edgeSize)+(spec.trace?22:30)
    for(let i=Math.min(from,to);i<Math.max(from,to);i++)pitches[i]=Math.max(pitches[i],required/Math.abs(from-to))
  }
  const offsets=[0]
  for(const pitch of pitches.slice(0,-1))offsets.push(offsets.at(-1)+pitch)
  const runWidth=offsets.at(-1)
  const tableCell=math&&spec.table?Math.max(60,...spec.nodes.map(n=>advance(n.label,17*scale)+24)):0
  const tableWidth=math&&spec.table?Math.max(Math.min(5,spec.walk.vertices.length)*Math.max(90,tableCell+36)+20,
    ((spec.alphabet?.length??new Set(spec.edges.map(e=>e.label)).size)+1)*tableCell+32,
    60+[...spec.walk.word].length*26):0
  const span = math?radius*2:Math.max(44,...spec.nodes.map(n => n.label.length > 3 ? boxWidth(n.label) : 44));
  const count = spec.nodes.length;
  const circleSize = spec.layout === 'circle' && count > 1
    ? Math.ceil((span+24)/Math.sin(Math.PI/count)+110) : 0;
  // Reserve two state diameters for the transition, independent of canvas width.
  const smallMachine=neutral&&!wideStates&&!spec.fixed&&(math||count<=3&&span===44)&&
    (across||spec.layout==='compact')&&spec.layers.every(layer=>layer.length===1)
  const fitPair=smallMachine&&across&&count===2&&!spec.walk&&!spec.annotations&&!spec.operation&&
    spec.edges.every(e=>!e.pin&&(e.label||'').length<=3)
  const traceLayout=spec.trace&&across&&!spec.fixed&&require('./graph-trace.cjs').layout(spec,radius,pitches,rows,scale)
  const width = traceLayout?traceLayout.width:
    smallMachine&&math?Math.ceil(Math.max(tableWidth,2*(radius+75)+runWidth)):
    spec.operation?Math.max(300,circleSize):Math.max(math?Math.max(tableWidth,174+span+runWidth):0,fitPair?330:520,circleSize,Math.max(174,span+24)+(columns-1)*(span+24));
  const cell=32*scale,extra=spec.operation?(count+2)*cell:0
  const height = traceLayout?traceLayout.height:
    Math.max(math?2*radius+154+(rows-1)*(2*radius+88):0,math||spec.walk?.algorithm==='logic'?180:300,extra,circleSize,(across ? 122 : 98)+(rows-1)*68);
  const inset=Math.max(0,(span+24-174)/2);
  if(spec.fixed&&!['up','down','right'].includes(spec.layout))throw TypeError('arrange needs a layered layout')
  const arrangement=spec.fixed&&require('./graph-order.cjs')(spec)
  let positions;
  if(traceLayout)positions=traceLayout.positions
  else if (spec.layout === 'circle') {
    const ids = spec.layers.flat();
    const radius = Math.min(width,height)/2-55;
    positions = new Map(ids.map((id,i) => { const angle = -Math.PI/2+2*Math.PI*i/ids.length; return [id,[width/2+radius*Math.cos(angle),height/2+radius*Math.sin(angle)]]; }));
  } else if (spec.layout === 'tree') {
    const children = new Map(spec.nodes.map(n => [n.id,[]]));
    for (const edge of spec.edges) children.get(edge.from).push(edge.to);
    let leaf = 0; const xs = new Map();
    const visit = id => { const kids = children.get(id); const x = kids.length ? kids.map(visit).reduce((a,b)=>a+b,0)/kids.length : leaf++; xs.set(id,x); return x; };
    visit(spec.layers[0][0]);
    positions = new Map(spec.layers.flatMap((layer,depth) => layer.map(id => [id,[leaf === 1 ? width/2 : 87+xs.get(id)*(width-174)/(leaf-1),49+depth*(height-98)/Math.max(1,spec.layers.length-1)]])));
  } else positions = layerPositions(spec.fixed?arrangement.layers:spec.layers,spec.layout,width-2*inset,height);
  if(inset&&!traceLayout&&!['circle','tree'].includes(spec.layout))for(const p of positions.values())p[0]+=inset;
  if(math&&!formerLayout&&!traceLayout&&!across&&['tree','up','down'].includes(spec.layout)){
    const pad=Math.max(0,radius+12-49)
    for(const p of positions.values()){
      p[1]=height/2+(p[1]-height/2)*(height-98-2*pad)/(height-98)
      if(spec.layout==='tree')p[0]=width/2+(p[0]-width/2)*(width-174-2*inset)/(width-174)
    }
  }
  if(math&&across&&!spec.fixed&&!traceLayout){
    const margin=radius+64
    spec.layers.forEach((layer,i)=>layer.forEach((id,j)=>{
      positions.set(id,[columns===1?width/2:margin+(width-2*margin)*i/(columns-1),
        layer.length===1?height/2:margin+(height-2*margin)*j/(layer.length-1)])
    }))
  }
  if(smallMachine&&count>1&&!traceLayout){
    const origin=width/2-(!math&&spec.layout==='compact'?63:runWidth/2)
    spec.layers.forEach(([id],i)=>{positions.get(id)[0]=origin+offsets[i]})
  }
  const nodes = spec.nodes.map(node => {
    const at = positions.get(node.id);
    const length = [...node.label].length;
    const box = !math&&(!!spec.proof || spec.layout !== 'compact' && length > 3 && !node.final);
    return {...node,at,r:radius,w:box ? boxWidth(node.label) : 0,h:classic?30:Math.ceil(16*scale+6)};
  });
  const byId = new Map(nodes.map(node => [node.id,node]));
  const key = edge => [edge.from,edge.to].sort().join('/');
  const groups = new Map();
  for (const edge of spec.edges) {
    const pair = key(edge);
    if (!groups.has(pair)) groups.set(pair,[]);
    groups.get(pair).push(edge);
  }
  const layoutWarnings=[];
  const reserved=new Map();
  // Reserve explicit lanes before assigning automatic ones. Opposite
  // directions use opposite normals, so reservations use a common axis.
  const direction=e=>e.from<e.to?1:-1;
  for(const [pair,edges] of groups){
    const list=[];
    for(const edge of edges){
      const lane=edge.side??(edge.bend===null?null:direction(edge)*edge.bend);
      if(lane===null)continue;
      if(list.includes(lane))layoutWarnings.push({edge:edge.id,reason:'duplicate explicit route'});
      list.push(lane);
    }
    reserved.set(pair,list);
  }
  const geometry = spec.edges.map(edge => {
    const a = byId.get(edge.from);
    const b = byId.get(edge.to);
    if (a === b) {
      const [x,y,halfW,halfH] = bounds(a);
      const room = {top:y-halfH,right:width-x-halfW,bottom:height-y-halfH,left:x-halfW};
      let side = edge.side ?? Object.keys(room).find(side => room[side] >= 54);
      if(!previous&&!classic&&!edge.side&&(spec.pattern!==undefined||groups.get(key(edge)).length>1)){
        const used=reserved.get(key(edge));
        const free=Object.keys(room).filter(s=>!used.includes(s)&&room[s]>=40);
        const adjacent=spec.edges.flatMap(e=>e.from!==e.to&&(e.from===a.id||e.to===a.id)?
          [unit(sub(byId.get(e.from===a.id?e.to:e.from).at,a.at))]:[]);
        const penalty=s=>Math.max(0,...adjacent.map(([x,y])=>sides[s][0]*x+sides[s][1]*y))+(s==='left'&&a.initial?2:0)+(room[s]<58?1:0);
        free.sort((u,v)=>penalty(u)-penalty(v));
        if(!free.length)layoutWarnings.push({edge:edge.id,reason:'no free loop side'});
        else side=free[0];
        used.push(side);
      }
      const route=self(a,side,smallMachine,math)
      // Center the open arrow on the last arrow-length of the circular arc.
      if(spec.trace)route.tangent=sub(route.end,route.at(.9))
      return route;
    }
    if (edge.bend !== null) return connect(a,b,edge.bend);
    const parallel = groups.get(key(edge));
    if (parallel.length > 1) {
      const step = Math.min(42,130/(parallel.length-1));
      const orientation = a.id < b.id ? 1 : -1;
      let lane=(parallel.indexOf(edge)-(parallel.length-1)/2)*step;
      if(!previous&&!classic){
        const used=reserved.get(key(edge));
        const gap=x=>Math.min(Infinity,...used.map(y=>Math.abs(x-y)));
        if(gap(lane)<Math.min(14,step)){
          const options=[0,-21,21,-42,42,-65,65,...Array.from({length:27},(_,i)=>5*i-65)];
          lane=options.sort((u,v)=>gap(v)-gap(u))[0];
        }
        if(gap(lane)<6)layoutWarnings.push({edge:edge.id,reason:'insufficient parallel clearance'});
        used.push(lane);
      }
      return connect(a,b,orientation*lane);
    }
    return edgeRoute(a,b,0,nodes.filter(node => node !== a && node !== b).map(bounds));
  });

  // Offset a clipped route along its local normal. Keep the final tip tangent.
  spec.edges.forEach((edge,i)=>{
    if(!edge.wordPath)return
    const route=geometry[i],base=route.at
    const length=Array.from({length:24},(_,j)=>Math.hypot(...sub(base((j+1)/24),base(j/24)))).reduce((a,b)=>a+b,0)
    if(length<30)throw RangeError('Give a word path a longer route')
    const periods=Math.min(48,Math.max(1,Math.round((length-10)/20)))
    const at=t=>{
      const u=t*length/(length-10)
      if(u>=1)return base(t)
      const n=normal(unit(sub(base(Math.min(1,t+.001)),base(Math.max(0,t-.001)))))
      return add(base(t),n,3*Math.sin(2*Math.PI*periods*u))
    }
    route.d='M'+Array.from({length:periods*20+1},(_,j)=>point(at(j/(periods*20)*(1-10/length)))).join(' L')+' L'+point(route.end)
    route.at=at
  })
  const text = (value,at,size,color,extra = '') => math?(value?math(value).draw(at,size,color,extra):''):'<text x="'+point([at[0]])+'" y="'+point([at[1]+size*.32])+
    '" text-anchor="middle" fill="'+color+'" font-size="'+size+'" '+extra+'>'+escape(value)+'</text>';
  const notation=(value,at,size,color,extra='')=>(spec.proof||spec.comparison||spec.walk?.algorithm==='logic')&&/[∨∧→↔¬∀∃⊢⊥⊤∘≠]/.test(value)
    ?require('./graph-grammar.cjs').formula(value,at,size,color,extra,text,escape,s=>advance(s,size))
    :text(value,at,size,color,extra)
  const configured=!previous&&!classic&&design?.vectors&&require('./network-tip.cjs')(design);
  const tip=(end,tangent,color)=>{
    if(configured)return configured(end,tangent,color);
    if(classic)return arrow(end,tangent,color);
    const along=unit(tangent),cross=normal(along),base=add(end,along,spec.trace?-8:-7);
    const half=spec.trace?4:3.2
    return stroke({d:'M'+point(add(base,cross,half))+' L'+point(end)+' L'+point(add(base,cross,-half))},color,1.3);
  };
  const stroke = (route,color,strokeWidth,dashed) => '<path d="'+route.d+'" fill="none" stroke="'+color+
    '" stroke-width="'+strokeWidth*strokeScale+'"'+(dashed?' stroke-dasharray="6 4"':'')+' stroke-linecap="round"/>';
  const edgeBodies = spec.edges.map((edge,i) => {
    const route = geometry[i];
    const color = edge.selected?colors.secondary:math&&edge.role==='muted'?colors.ink:colors[edge.role];
    return '<g id="'+spec.id+'-edge-'+escape(edge.id)+'"'+(edge.selected?' data-selected="true"':'')+' aria-label="'+edge.from+
      (edge.directed ? ' to ' : ' and ')+edge.to+'">'+stroke(route,color,edge.selected?2.8:classic?(edge.role === 'muted' ? 1.65 : 2.2):(edge.role==='muted'?1.2:1.55),edge.style === 'dashed')+
      (edge.directed ? tip(route.end,route.tangent,color) : '')+'</g>';
  });
  const nodeBodies = nodes.map(node => {
    const [x,y] = node.at;
    const color = neutral && !node.explicitRole ? colors.ink : colors[node.role];
    const fill = ' fill="'+(node.selected ? color : colors.paper)+'" stroke="'+color+'" stroke-width="'+(classic?2:1.5)*strokeScale+'"';
    const shape = node.w&&!classic&&!node.selected?'':node.w
      ? '<rect x="'+(x-node.w/2)+'" y="'+(y-node.h/2)+'" width="'+node.w+'" height="'+node.h+'" rx="7"'+fill+'/>'
      : '<circle cx="'+x+'" cy="'+y+'" r="'+node.r+'"'+fill+'/>';
    const ring = node.final ? '<circle cx="'+x+'" cy="'+y+'" r="'+(node.r-5)+'" fill="none" stroke="'+(separate&&node.selected?colors.paper:color)+'" stroke-width="'+1.5*strokeScale+'"/>' : '';
    let start = '';
    if (node.initial) {
      const extent = node.w ? node.w/2 : node.r;
      let end = [x-extent-1,y], direction=[1,0], tail=[Math.max(4,end[0]-37),y]
      // An incoming transition can already occupy the west port of a start state.
      if(!formerLayout&&!node.w){
        const ports=[]
        spec.edges.forEach((edge,i)=>{
          if(edge.to===node.id)ports.push(geometry[i].at(1))
          if(edge.from===node.id)ports.push(geometry[i].at(0))
        })
        const gap=p=>Math.min(...ports.map(q=>Math.hypot(...sub(p,q))))
        if(gap(end)<13){
          let best=-Infinity
          for(const angle of [1,-1,2,-2,3,-3,4]){
            const d=[Math.cos(angle*Math.PI/4),Math.sin(angle*Math.PI/4)]
            const p=add(node.at,d,-extent-1),q=add(p,d,-37)
            if(q[0]<3||q[0]>width-3||q[1]<3||q[1]>height-3)continue
            const score=Math.min(gap(p),...nodes.filter(o=>o!==node).map(o=>Math.hypot(...sub(q,o.at))-(o.r||o.w/2)))
            if(score>best){best=score;end=p;tail=q;direction=d}
          }
        }
      }
      const route = {d:'M'+point(tail)+' L'+point(end)};
      start = stroke(route,colors.ink,1.7,false)+tip(end,direction,colors.ink);
    }
    const size = math?stateSize*scale:classic?(node.w ? 15 : 17)*scale:node.w?16*scale:
      Math.min(18*scale,(node.final?26:35)/measure(node.label,1,mono));
    const maxLength = (node.w || (node.final ? 34 : 44))-10;
    const fit = [...node.label].length*size*.61 > maxLength;
    const state = (node.initial ? ', initial' : '')+(node.final ? ', accepting' : '');
    return '<g id="'+spec.id+'-node-'+node.id+'" aria-label="'+escape(node.label)+state+'">'+start+shape+ring+
      notation(node.label,node.at,size,node.selected?colors.paper:!classic&&node.w?color:colors.ink,classic&&fit?'textLength="'+maxLength+'" lengthAdjust="spacingAndGlyphs"':!classic&&/^[A-Za-z]$/.test(node.label)?'font-style="italic"':'')+'</g>';
  });
  const occupied = nodes.map(bounds);
  const edgeSamples = geometry.flatMap(route => Array.from({length:25},(_,i) => [...route.at(i/24),1.5,1.5]));
  const fixed=new Map();
  for(const [i,edge] of spec.edges.entries())if(edge.pin){
    const {t,side,gap}=edge.pin,route=geometry[i];
    const n=normal(unit(sub(route.at(t+.001),route.at(t-.001))));
    const w=math?advance(edge.tex||edge.label,edgeSize)/2:measure(edge.label,15*scale,mono)/2,h=math?math(edge.tex||edge.label).height*edgeSize/2:7*scale;
    const at=add(route.at(t),n,(side==='left'?-1:1)*(gap+w*Math.abs(n[0])+h*Math.abs(n[1])));
    const box=[...at,w,h];
    if(at[0]<w||at[0]>width-w||at[1]<h||at[1]>height-h||occupied.some(b=>boxGap(box,b)<0)||edgeSamples.some(b=>boxGap(box,b)<0))
      layoutWarnings.push({edge:edge.id,reason:'pin conflicts with drawing'});
    fixed.set(i,at);
    occupied.push(box);
  }
  const edgeLabels = spec.edges.map((edge,i) => {
    if (!edge.label) return '';
    const p = geometry[i].labelAt;
    const size = edgeSize;
    if(!classic){
      const label=edge.tex||edge.label,half=advance(label,size)/2;
      const outside=math?edge.from===edge.to||groups.get(key(edge)).length>1||traceLayout&&traceLayout.outward(edge):
        smallMachine&&edge.from===edge.to
      const at=fixed.get(i)??nearEdge(geometry[i],half+(spec.walk?2:0),math?math(label).height*size/2+(edge.wordPath?5:spec.trace?4:1):size*.43,occupied,edgeSamples,width,height,
        ()=>layoutWarnings.push({edge:edge.id,reason:'no clear label position'}),outside);
      return notation(label,at,size,math&&edge.role==='muted'?colors.ink:colors[edge.role],'id="'+spec.id+'-label-'+escape(edge.id)+'"');
    }
    const pad = Math.min(175,[...edge.label].length*size*.32+4);
    const at = labelPosition(p,pad,occupied,edgeSamples,width,height);
    const fit = ' textLength="'+(pad*2-8)+'" lengthAdjust="spacingAndGlyphs"';
    const halo = text(edge.label,at,size,colors.paper,fit+' aria-hidden="true" stroke="'+colors.paper+
      '" stroke-width="4" stroke-linejoin="round"');
    return halo+text(edge.label,at,size,colors[edge.role],'id="'+spec.id+'-label-'+escape(edge.id)+'"'+fit);
  });
  if(spec.comparison){
    const status=spec.comparison.status
    const symbol={verified:'=',refuted:'≠',asserted:'?'}[status]
    const y=height-15
    const composite=side=>side.path.slice().reverse().join('∘')
    const equation=composite(spec.comparison.left)+' '+symbol+' '+composite(spec.comparison.right)
    const size=Math.min(19*scale,(width-24)/advance(equation,1))
    if(size<12)throw RangeError('Shorten the arrow IDs to fit the comparison')
    edgeLabels.push(notation(equation,[width/2,y],size,status==='verified'?colors.secondary:status==='refuted'?colors.warning:colors.muted,'data-commutes="'+status+'"'))
  }
  const annotationBodies = (spec.annotations ?? []).map((a,i) => text(a.label,[width/2,a.where === 'top' ? 16+i*20 : height-16-i*20],15*scale,colors[a.role], 'id="'+spec.id+'-annotation-'+i+'"'));
  const panelMarks=spec.operation?require('./discrete.cjs').panel(spec.collection,width+cell,height,cell,text,colors):''
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+(width+extra)+' '+height+'" role="img"><title>'+
    escape(spec.title)+'</title><g font-family="'+escape(font)+'">'+edgeBodies.join('')+nodeBodies.join('')+
    edgeLabels.join('')+annotationBodies.join('')+panelMarks+'</g></svg>';
  const observations = {nodes:nodes.map(({r,w,h,...node}) => node),edges:spec.edges,...spec.collection?{collection:spec.collection}:{},...spec.hyperedges?{hyperedges:spec.hyperedges}:{}};
  if(spec.stateSets)observations.stateSets=spec.stateSets
  if(spec.sets)observations.sets=spec.sets
  if(spec.comparison)observations.comparison=spec.comparison
  if(arrangement)observations.crossings={before:arrangement.before,after:arrangement.after};
  if(layoutWarnings.length)observations.layoutWarnings=layoutWarnings;
  if (spec.annotations) observations.annotations = spec.annotations;
  let framed=svg.replace('<svg ','<svg style="background:'+colors.paper+';touch-action:none" ').replace('</title>',()=>'</title><rect width="'+(width+extra)+'" height="'+height+'" fill="'+colors.paper+'"/>')
  if(spec.walk){
    const walk=spec.walk
    const symbols = spec.alphabet||[...new Set(spec.edges.map(e => e.label))];
    const word = [...(walk.word ?? '')];
    let tableData;
    if (spec.table) {
      const graphBottom=!math&&spec.layout==='compact'&&!spec.annotations?219:height
      const cell=Math.max(60,...nodes.map(n=>math?advance(n.label,17*scale)+24:n.id.length*12*scale+24)),row=32
      const panelWidth=Math.max(width,cell*(symbols.length+1)+32,60+word.length*26)
      const left=(panelWidth-cell*(symbols.length-1))/2,top=graphBottom+60
      const traceTop=top+row*(spec.nodes.length+1)+12
      const stride=Math.max(90,cell+36),columns=Math.min(walk.vertices.length,Math.max(1,Math.floor((panelWidth-20)/stride)))
      const tx=(panelWidth-stride*(columns-1))/2,ix=(panelWidth-26*(word.length-1))/2
      const panelHeight=traceTop+Math.ceil(walk.vertices.length/columns)*34
      const stateName=id=>math&&id?nodes.find(n=>n.id===id).label:id
      const panelText=(value,x,y,extra='')=>text(value,[x,y],17*scale,colors.ink,extra)
      let panel=panelText('δ',left-cell/2,top)
      panel+='<path stroke="'+colors.muted+'" opacity=".65" fill="none" d="M'+left+' '+(top-14)+'v'+(row*(spec.nodes.length+1))+'M'+(left-cell+4)+' '+(top+16)+'h'+(cell*(symbols.length+1)-8)+'"/>'
      word.forEach((symbol,i)=>{panel+=panelText(symbol,ix+i*26,graphBottom+14,'id="'+spec.id+'-input-'+i+'" data-part="'+i+'" style="cursor:pointer"')})
      if(!word.length)panel+=panelText('ε',panelWidth/2,graphBottom+14)
      symbols.forEach((symbol,i)=>{panel+=panelText(symbol,left+cell*i+cell/2,top)})
      tableData=spec.nodes.map((node,r)=>({state:node.id, transitions:symbols.map(symbol=>{
        const edge=spec.edges.find(e=>e.from===node.id&&e.label===symbol);
        return edge ? {symbol,to:edge.to,edge:edge.id} : {symbol,to:null,edge:null};
      })}));
      tableData.forEach((entry,r)=>{
        panel+=panelText(stateName(entry.state),left-cell/2,top+row*(r+1));
        entry.transitions.forEach((transition,c)=>{panel+=panelText(stateName(transition.to) ?? (math?'∅':'—'),left+cell*c+cell/2,top+row*(r+1),'id="'+spec.id+'-table-'+r+'-'+c+'"');});
      });

      walk.vertices.forEach((id,i)=>{const x=tx+(i%columns)*stride,y=traceTop+Math.floor(i/columns)*34;
        panel+=panelText((i ? word[i-1]+' → ' : '')+stateName(id),x,y,'id="'+spec.id+'-trace-'+i+'" data-part="'+i+'" style="cursor:pointer"');
      });
      framed=framed.replace('viewBox="0 0 '+width+' '+height+'"','viewBox="0 0 '+panelWidth+' '+panelHeight+'"')
        .replace('<rect width="'+width+'" height="'+height+'"', '<rect width="'+panelWidth+'" height="'+panelHeight+'"')
        .replace('</svg>',()=>'<g font-family="'+escape(font)+'">'+panel+'</g></svg>');
      observations.table={symbols,rows:tableData};
      observations.input=word;
      observations.trace=walk.vertices.map((state,i)=>({state,edge:i ? walk.edges[i-1] : null,symbol:i ? word[i-1] : null}));
      observations.panel={left,top,cell,row,traceTop,columns,tx,ix,stride,graphBottom};
    }
    if(walk.steps){
      let panel=spec.trace?require('./graph-trace.cjs').panel(spec,nodes,framed,width,height,colors,scale)
       :['parse','expand'].includes(walk.algorithm)?require('./graph-grammar.cjs').panel(walk,framed,width,height,colors,text,scale)
       :['stack','tape'].includes(walk.algorithm)?require('./graph-memory.cjs').panel(walk,framed,width,height,colors,text,scale):spec.subsetView&&require('./regular-language.cjs').panel(walk,spec.subsetView==='minimize',framed,width,height,colors,text,scale,math&&nodes)
      if(walk.algorithm==='logic'){
        panel=require('./graph-logic.cjs').panel(walk,width,height,colors,notation,scale)
        framed=framed.replace('viewBox="0 0 '+width+' '+height+'"','viewBox="0 0 '+width+' '+panel.height+'"')
          .replace('<rect width="'+width+'" height="'+height+'"','<rect width="'+width+'" height="'+panel.height+'"')
          .replace('</svg>',()=>panel.body+'</svg>')
      }else if(panel)framed=panel.framed
      const ids=new Map(spec.edges.map((e,i)=>[e.id,i]))
      const frames=walk.steps.map(({states,edges},i)=>{
        const color=i===walk.steps.length-1&&walk.accepted===false?colors.warning:colors.secondary
        const stage=walk.steps[i]
        const path=stage.augment?stage.path.map(key=>{
          const removing=stage.remove.includes(key)
          return '<g data-augment="'+(removing?'remove':'add')+'">'+stroke(geometry[ids.get(key)],removing?colors.warning:colors.secondary,3,removing)+'</g>'
        }).join(''):''
        return (panel?panel.marker(i):'')+edges.filter(k=>!stage.augment||!stage.remove.includes(k)).map(key=>{
          const route=geometry[ids.get(key)]
          return spec.trace?'<g data-current-edge="'+key+'">'+stroke(route,colors.ink,2.4,spec.edges[ids.get(key)].style==='dashed')+'</g>':
            stroke(route,colors.tertiary,2.7,false)
        }).join('')+path+
          states.map(id=>{
            const n=nodes.find(n=>n.id===id),[x,y]=n.at
            const mark=n.w?'<rect x="'+(x-n.w/2-3)+'" y="'+(y-n.h/2-3)+'" width="'+(n.w+6)+'" height="'+(n.h+6)+'" rx="8"':'<circle cx="'+x+'" cy="'+y+'" r="'+n.r+'"'
            return activity(n,mark,color)
          }).join('')
      })
      function render(format,phase=format==='static-svg'?1:0){
        const step=Math.min(frames.length-1,Math.floor(phase*frames.length))
        const configuration=walk.steps[step]
        const {states:activeStates,edges:activeEdges}=configuration
        const svg=require('./steps.cjs')(framed,frames,format,step)
        const details=spec.trace?{cursor:configuration.cursor,configuration}:
          panel?.active?{subset:panel.active[step],classIndex:walk.classes[panel.active[step]]}:{}
        return {svg:spec.trace?require('./graph-trace.cjs').shareGlyphs(svg,spec.id):svg,
          observations:structuredClone({...observations,step,walk,activeStates,activeEdges,...details}),id:spec.id,title:spec.title}
      }
      return {moving:frames.length>1,seconds:.8*frames.length,render,sample:t=>render('static-svg',t)}
    }
    const frames=walk.vertices.map((id,i)=>{
      const node=nodes.find(n=>n.id===id),[x,y]=node.at
      const color=i===walk.edges.length&&walk.accepted===false?colors.warning:colors.secondary
      const marker=node.w?'<rect x="'+(x-node.w/2-3)+'" y="'+(y-node.h/2-3)+'" width="'+(node.w+6)+'" height="'+(node.h+6)+'" rx="8"':
        '<circle cx="'+x+'" cy="'+y+'" r="'+node.r+'"'
      const edges=walk.word===undefined?walk.edges.slice(0,i):walk.edges.slice(Math.max(0,i-1),i)
      let linked='';
      if (spec.table) {
        const {left,top,cell,row,traceTop,columns,tx,ix,stride,graphBottom}=observations.panel;
        const mark=(x,y,w,h)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="3" fill="'+cursorInk+'" fill-opacity=".2" stroke="'+cursorInk+'"/>';
        if (i < word.length) linked+=mark(ix+i*26-11,graphBottom,22,28);
        const cx=tx+(i%columns)*stride,ty=traceTop+Math.floor(i/columns)*34;
        linked+=mark(cx-stride/2+5,ty-14,stride-10,28);
        if (i>0) {
          const r=spec.nodes.findIndex(n=>n.id===walk.vertices[i-1]),c=symbols.indexOf(word[i-1]);
          linked+=mark(left+cell*c+3,top+row*(r+1)-14,cell-6,28);
        }
      }
      return linked+edges.map(key=>stroke(geometry[spec.edges.findIndex(e=>e.id===key)],colors.tertiary,2.7,false)).join('')+
        activity(node,marker,color)
    })
    function render(format,phase=format==='static-svg'?1:0){
      if(!Number.isFinite(phase)||phase<0||phase>1)throw RangeError('Use phase 0 to 1')
      const step=Math.min(frames.length-1,Math.floor(phase*frames.length))
      return {svg:require('./steps.cjs')(framed,frames,format,step),
        observations:structuredClone({...observations,walk,step,active:walk.vertices[step],...(spec.table?{cursor:step,transition:step ? {from:walk.vertices[step-1],to:walk.vertices[step],symbol:word[step-1],edge:walk.edges[step-1]} : null}: {})}),id:spec.id,title:spec.title}
    }
    return {moving:frames.length>1,seconds:.8*frames.length,render,sample:t=>render('static-svg',t)}
  }
  function render(format,phase = 0) {
    if(format==='interactive-svg')return {svg:framed.replace('role="img"','role="group" tabindex="0"'),observations:structuredClone(observations),id:spec.id,title:spec.title}
    if (format !== 'static-svg') throw RangeError('Graph drawings require static-svg');
    if (!Number.isFinite(phase) || phase < 0 || phase > 1) throw RangeError('Use phase 0 to 1');
    return {svg,observations:JSON.parse(JSON.stringify(observations)),id:spec.id,title:spec.title};
  }
  return {seconds:0,moving:false,render,sample:phase => render('static-svg',phase)};
}

module.exports = {parseGraph,graphRenderer,graphCommands,readArgs};
