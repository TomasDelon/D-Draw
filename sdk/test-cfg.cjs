'use strict'
const assert = require('node:assert/strict')
const {analyse, readGrammar} = require('./cfg.cjs')
const run = source => analyse('graph();' + source)
const list = 'rule(List,"Item Tail");rule(Tail,", Item Tail","ε");rule(Item,"key","id");'
const result = run(list+'firstFollow()')
assert.deepEqual(result.symbols.map(s=>[s.name,s.nullable,s.first,s.follow]),[
 ['List',false,['id','key'],['$']],
 ['Tail',true,[',','ε'],['$']],
 ['Item',false,['id','key'],['$',',']]
])
assert.equal(result.iterations.length,result.reasons.length)
assert.deepEqual(result.iterations[0][0].first,[])
assert.deepEqual(result.iterations.at(-1)[0].first,['id','key'])
assert.equal(result.ll1,true)
const collision = run('rule(S,"Aa");rule(A,"","a");directors()')
assert.equal(collision.ll1,false)
assert.deepEqual(collision.productions.map(p=>p.conflicts),[[],['a'],['a']])
const cleaned = run('rule(S,"XY","s");rule(X,"x");rule(Y,"Y");rule(Z,"");useful()')
assert.deepEqual(cleaned.symbols.map(s=>[s.productive,s.reachable,s.useful]),[
 [true,true,true],[true,false,false],[false,false,false],[true,false,false]
])
assert.deepEqual(cleaned.productions.filter(p=>p.useful).map(p=>p.id),[2])
const trace = run(list+'predict("key , id")')
assert.equal(trace.accepted,true)
assert.deepEqual(trace.steps.at(-1),{stack:[],input:[],action:'accept'})
assert.equal(run(list+'predict("id ,")').accepted,false)
assert.equal(run('rule(S,"aS","ε");predict("")').accepted,true)
assert.match(run('rule(S,"aS","a");predict("a")').steps.at(-1).action,/conflict/)
const chart = run('rule(S,"AB");rule(A,"a");rule(B,"b");cyk("ab")')
assert.deepEqual(chart.rows,[
 [{start:0,end:1,symbols:['A'],splits:[]},{start:1,end:2,symbols:['B'],splits:[]}],
 [{start:0,end:2,symbols:['S'],splits:[{at:1,left:'A',right:'B',lhs:'S'}]}]
])
assert.equal(run('rule(S,"SS","x");cyk("xxx")').rows[2][0].splits.length,2)
assert.equal(run('rule(S,"x","ε");cyk("")').accepted,true)
assert.equal(run('rule(S,"x");cyk("y")').accepted,false)
assert.deepEqual(readGrammar('graph();rule(S,"id");parseTokens("id",2)').word,['id'])
assert.deepEqual(readGrammar('graph();rule(S,"id");parse("id")').word,['i','d'])
assert.throws(()=>run('rule(S,"A");useful()'),/Missing rule/)
assert.throws(()=>run('rule(S,"A");rule(A,"a");cyk("a")'),/binary/)
assert.throws(()=>run('rule(S,"x","x");useful()'),/Duplicate/)
assert.throws(()=>run('rule(S,"aε");useful()'),/ε/)
assert.throws(()=>run('rule(S,"$");useful()'),/reserved/)
assert.throws(()=>run('rule(S,"123456789");useful()'),/8 symbols/)
assert.throws(()=>run('rule(S,"s");predict("'+ 's'.repeat(21)+'")'),/20 symbols/)
assert.throws(()=>run('rule(S,"s");predict("s");useful()'),/rule/)
const factored=run('rule(S,"aab","aac","a","b");leftFactor()')
assert.equal(factored.transformed.length,6)
for(const p of factored.transformed){
 assert.ok(p.origins.length)
 assert.equal(factored.transformed.filter(q=>q.lhs===p.lhs&&q.rhs[0]===p.rhs[0]).length,1)
}
const recursive=run('rule(S,"S+x","S-x","x");removeLeftRecursion()')
assert.equal(recursive.transformed.length,4)
assert.ok(recursive.transformed.every(p=>p.lhs!==p.rhs[0]))
assert.throws(()=>run('rule(S,"Sa");removeLeftRecursion()'),/base/)
const normalized=run('rule(S,"A","xAy","ε");rule(A,"AS","z");cnf()')
assert.ok(normalized.transformed.every(p=>p.origins.length))
function program(result){
 const names=[...new Set(result.transformed.map(p=>p.lhs))]
 assert.equal(names[0],result.newStart)
 return names.map(n=>'rule('+n+','+result.transformed.filter(p=>p.lhs===n).map(p=>JSON.stringify(p.rhs.join(' '))).join(',')+');').join('')
}
for(const [word,accepted] of [['',true],['z',true],['x z y',true],['z z',true],['x y',false],['y',false]]){
 assert.equal(run(program(normalized)+'cyk("'+word+'")').accepted,accepted)
}
assert.equal(run(program(factored)+'predict("a a c")').accepted,true)
assert.equal(run(program(recursive)+'predict("x - x + x")').accepted,true)
const {transform}=require('./grammar-tree.cjs')
const tree=body=>transform('graph();'+body).observations.grammarTree
const empty=tree('rule(S,"a S b","ε");parseTokens("")')
assert.equal(empty.count,1)
assert.deepEqual(empty.nodes.map(n=>n.span),[[0,0],[0,0]])
assert.deepEqual(empty.steps.at(-1).form,[])
const many=tree('rule(S,"S S","a S b","ε");parseTokens("a b")')
assert.equal(many.count,'infinite')
const bottom=tree('rule(S,"S S","x");bottomUp("x x x",2)')
assert.equal(bottom.count,2)
assert.deepEqual(bottom.steps.at(-1).stack,['S'])
assert.deepEqual(bottom.steps.at(-1).input,[])
assert.deepEqual(bottom.steps.at(-1).forest,[0])
assert.throws(()=>tree('rule(S,"x");parseTokens("z")'),/No parse/)
assert.throws(()=>tree('rule(S,"x");parseTokens("x",2)'),/Choose/)
const regular=body=>require('./regular-grammar.cjs').transform('graph();'+body)
const rg='rule(S,"AB");rule(A,"a");rule(B,"b");regular("ab")'
assert.throws(()=>regular(rg),/right-linear/)
const right='rule(S,"A","ε");rule(A,"abA","c");'
for(const word of ['','ab','abc','c','ac','ababc','d']){
 const {observations:{regularGrammar}}=regular(right+'regular("'+word+'")')
 assert.equal(regularGrammar.accepted,/^(?:(?:ab)*c)?$/.test(word))
 assert.deepEqual(regularGrammar.transitions.map(t=>t.rule),[1,3,3,4])
}
assert.throws(()=>regular('rule(Start,"word");regular("word")'),/one character/)
assert.equal(tree('rule(S,"A A");rule(A,"","a");parseTokens("a",2)').count,2)
assert.equal(tree('rule(S,"A A A");rule(A,"","a");parseTokens("a",3)').count,3)
assert.equal(tree('rule(S,"S S","a");parseTokens("a a a a a",14)').count,14)
assert.equal(tree('rule(S,"S","x");parseTokens("x")').count,'infinite')
assert.equal(tree('rule(S,"A","x");rule(A,"A");parseTokens("x")').count,1)
assert.equal(tree('rule(S,"A B");rule(A,"a","");rule(B,"b","");bottomUp("")').steps.at(-1).stack[0],'S')
assert.throws(()=>tree('rule(S,"S","x");parseTokens("x",2)'),/infinite/)
assert.throws(()=>tree('rule(S,"S");parseTokens("")'),/No parse/)
const {compileSampler}=require('./index.cjs')
const fs=require('node:fs')
for(const example of ['parse-tokens','bottom-up','regular']){
 const source=fs.readFileSync(__dirname+'/examples/tl/grammar/'+example+'.dd','utf8')
 const sample=compileSampler(source)
 const still=sample(1)
 assert.equal(still.observations.layoutWarnings,undefined)
 if(example==='regular')assert.ok(still.observations.regularGrammar.accepted)
 else{
  const {steps,nodes}=still.observations.grammarTree
  assert.equal(new Set(nodes.filter(n=>!n.children.length).map(n=>n.y)).size,1)
  assert.equal(still.observations.signals.row,steps.length-1)
  assert.equal(sample(0).observations.signals.row,0)
 }
}
const slr=body=>require('./slr.cjs').transform('graph();'+body).observations.slr
const expression=slr('rule(S,"S+N","N");rule(N,"n");slr("n+n")')
assert.equal(expression.slr1,true)
assert.equal(expression.states.length,6)
assert.equal(expression.accepted,true)
assert.deepEqual(expression.steps.map(s=>s.action.kind),['shift','reduce','reduce','shift','shift','reduce','reduce','accept'])
assert.deepEqual(expression.steps.at(-1).stack,['S'])
assert.deepEqual(expression.steps.at(-1).input,[])
assert.equal(slr('rule(S,"S+N","N");rule(N,"n");slr("n+")').accepted,false)
assert.equal(slr('rule(S,"aSb","ε");slr("aabb")').accepted,true)
assert.equal(slr('rule(S,"aSb","ε");slr("")').accepted,true)
assert.equal(slr('rule(Start,"open Start close","");slr("open close")').accepted,true)
const sr=slr('rule(E,"E+E","x");slr("x+x+x")')
assert.equal(sr.slr1,false)
assert.equal(sr.accepted,null)
assert.equal(sr.conflicts.length,1)
assert.equal(sr.conflicts[0].lookahead,'+')
assert.deepEqual(sr.conflicts[0].actions.map(a=>a.kind).sort(),['reduce','shift'])
const rr=slr('rule(S,"A","B");rule(A,"x");rule(B,"x");slr("x")')
assert.deepEqual(rr.conflicts[0].actions.map(a=>a.kind),['reduce','reduce'])
assert.equal(rr.conflicts[0].lookahead,'$')
assert.equal(rr.steps.at(-1).action.kind,'conflict')
const offPath=slr('rule(E,"E+E","x");slr("x")')
assert.equal(offPath.accepted,true)
assert.equal(offPath.slr1,false)
const lr=slr('rule(E,"E+T","T");rule(T,"T*F","F");rule(F,"n");slr("n+n*n")')
assert.equal(lr.slr1,true)
assert.equal(lr.accepted,true)
assert.ok(lr.states.some(s=>s.actions.some(c=>c.lookahead==='*'&&c.actions[0].kind==='shift')&&
 s.actions.some(c=>c.lookahead==='+'&&c.actions[0].kind==='reduce')))
for(const example of ['slr','slr-conflict']){
 const source=fs.readFileSync(__dirname+'/examples/tl/grammar/'+example+'.dd','utf8')
 const {observations,svg}=compileSampler(source)(0)
 assert.equal(observations.slr.slr1,example==='slr')
 assert.doesNotMatch(svg,/<text|NaN|Infinity/)
}
console.log('PASS grammar analysis, transformations, chart, trees, right-linear conversion and SLR')
