'use strict'
// Keep the authored source as the revision. The lowering is itself an editable
// program and is parsed exactly once, never fed back into a transform.
function transform(source){
 if(typeof source!=='string'||!source.startsWith('graph()'))return
 if(source.length>8192)throw RangeError('Graph source exceeds 8192 characters')
 const op=/^(\w+)\(/.exec(require('./graph.cjs').graphCommands(source).at(-1))?.[1]
 if(op==='parseTokens'||op==='bottomUp')return require('./grammar-tree.cjs').transform(source)
 if(op==='eliminate'||op==='equations')return require('./state-elimination.cjs').transform(source)
 if(['firstFollow','directors','useful','cnf','leftFactor','removeLeftRecursion','predict','cyk'].includes(op))return require('./grammar-view.cjs').transform(source)
 if(op==='regular')return require('./regular-grammar.cjs').transform(source)
 if(['kmp','lexer','token'].includes(op))return require('./word-machines.cjs').transform(source)
 if(op==='unify')return require('./unification.cjs').transform(source)
 if(op==='slr')return require('./slr.cjs').transform(source)
 if(op==='compareTrees')return require('./grammar-tree.cjs').compare(source)
 if(op==='toGrammar')return require('./grammar-view.cjs').fromMachine(source)
 if(op==='synchronize')return require('./synchronized.cjs').transform(source)
 if(op==='bars')return require('./inference.cjs').transform(source)
 return require('./finite-transform.cjs').transform(source)
}
// Generated scene dialects share a small set of legacy drafting inks.
// Bind only paint tokens, never a grammar symbol or authored TeX string.
const paints={
 '#101010':'P.paper','#e5ebee':'P.ink','#90caff':'P.primary',
 '#79d8be':'P.secondary','#ffc078':'P.tertiary','#8fa7b8':'P.muted',
 '#a1b7c7':'P.muted','#a3afbf':'P.muted','#546370':'P.muted','#394a56':'P.grid',
 '#195148':'tint(P.paper,P.secondary,.26)','#735923':'tint(P.paper,P.tertiary,.32)',
 '#46381f':'tint(P.paper,P.tertiary,.18)'
}
function themed(source){
 return source.replace(/"(?:[^"\\\n]|\\.)*"|#[a-f0-9]{6}\b/g,part=>paints[part]??part)
  .replace(/^(scene\([^)]+\))/, '$1\nP=palette()')
}
function lowerGraph(source,keepPrevious=false){
 const result=transform(source)
 if(!result)return
 const scene=result.source.startsWith('scene(')
 const program=scene?themed(result.source):result.source
 return {...result,source:program,standalone:program.length<=8192,...(scene&&keepPrevious?{previousSource:result.source}:{})}
}
module.exports={lowerGraph}
