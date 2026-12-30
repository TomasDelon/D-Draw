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
function lowerGraph(source){
 const result=transform(source)
 if(result)return {...result,standalone:result.source.length<=8192}
}
module.exports={lowerGraph}
