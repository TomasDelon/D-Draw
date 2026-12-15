// Register direct graph reconstructions with the scientific parity harness.
module.exports = function registerGraphs150({entry, assert}) {
  const graph = (layers, nodes, edges, extra = '', notes = []) => [
    ...notes.map(([x,y,label]) => `math(${x},${y},"${label}")`), 'graph()', ...layers.map(layer => `layer(${layer.join(',')})`),
    ...nodes.map(([id,label,role]) => `node(${id},"${label}"${role ? ','+role : ''})`),
    extra, ...edges.map(([a,b,label,role,directed]) =>
      `${a}${directed ? '->' : '--'}${b}${label === '' ? '' : `("${label}"${role ? ','+role : ''})`}`)
  ].filter(Boolean).join(';');
  const check = (observe, input, expected) => {
    const {nodes,edges} = observe(0);
    assert.deepEqual(nodes.map(n => [n.id,n.label]), expected.nodes.map(n => n.slice(0,2)));
    assert.deepEqual(edges.map(e => [e.from,e.to,e.label || '',e.directed]),
      expected.edges.map(([a,b,label,,directed]) => [a,b,label,!!directed]));
    const positions = new Map(nodes.map(n => [n.id,n.at]));
    assert.equal(new Set(nodes.map(n => n.at.join(','))).size,nodes.length);
    for (const [a,b] of expected.edges) {
      assert.ok(positions.has(a) && positions.has(b));
      if (a !== b) assert.notDeepEqual(positions.get(a),positions.get(b));
    }
    for (let i=1;!expected.layout && i<expected.layers.length;i++) {
      const previous = positions.get(expected.layers[i-1][0]);
      const current = positions.get(expected.layers[i][0]);
      assert.ok(current[0] > previous[0], 'layers progress from left to right');
    }
    if (expected.verify) expected.verify(nodes,edges);
  };
  const add = (id, reason, variants, status='verified') => entry(id,status,reason,variants.map(v => [graph(v.layers,v.nodes,v.edges,v.extra,v.notes),v]),check,false);
  const automaton = (labels, selected = false, notes = []) => ({
    notes,
    layers:[['E'],['O']], nodes:[['E',labels[0]],['O',labels[1]]],
    edges:[['E','E','0',null,true],['O','O','0',null,true],['E','O','1','secondary',true],['O','E','1','secondary',true]],
    extra:`initial(E)\nfinal(E)${selected ? '\nselected(E)' : ''}`, 
    verify(nodes,edges) {
      assert.equal(nodes.find(n=>n.id==='E').initial,true);
      assert.equal(nodes.find(n=>n.id==='E').final,true);
      assert.equal(!!nodes.find(n=>n.id==='E').selected,selected);
      assert.equal(nodes.find(n=>n.id==='O').final,false);
      for (const word of ['', '0','1','11','101','1110']) {
        let state='E'; for (const bit of word) state=edges.find(e=>e.from===state && e.label===bit).to;
        assert.equal(state==='E',[...word].filter(c=>c==='1').length%2===0);
      }
    }
  });
  add('automaton','The accepting state, parity transitions and language formula are present; state subscripts use Unicode and the graph layout differs from the original.',[automaton(['q₀','q₁'],false,[[.5,.045,'L={w∈{0,1}*:|w|_1≡0 (mod 2)}']]),automaton(['even','odd'],false,[[.5,.045,'L={w∈{0,1}*:|w|_1≡0 (mod 2)}']])]);
  add('parity','The start and accepting states, selected styling and four parity transitions agree.',[automaton(['E','O'],true),automaton(['even','odd'],true)],'verified');
  const weighted = w => ({notes:[[.5,.05,`d(A,D) = min_{p:A→D} Σ_{e∈p}w(e) = ${w+3}`]],layers:[['A'],['B','C'],['D']],nodes:[['A','A'],['B','B'],['C','C'],['D','D']],
    edges:[['A','B',String(w),'secondary'],['A','C','4'],['B','D','3','secondary'],['C','D','2'],['B','C','3']],
    verify(nodes,edges) {
      assert.equal(edges[0].role,'secondary'); assert.equal(edges[2].role,'secondary');
      const costs = [w+3,4+2,w+3+2,4+3+3];
      assert.equal(Math.min(...costs),w+3);
    }});
  add('shortest-path','All five weighted edges, highlighted shortest path and plain-text distance formula agree. The graph layout and formula typography differ from the original.',[weighted(2),weighted(1)]);
  const bipartite = labels => ({layout:'circle',extra:'layout(circle)\nselected(A,B,C)',layers:[['A','D','B','E','C','F']],nodes:['A','D','B','E','C','F'].map(id=>[id,labels[['A','B','C','D','E','F'].indexOf(id)]]),
    edges:['A','B','C'].flatMap(a=>['D','E','F'].map(b=>[a,b,''])),
    verify(nodes,edges) { for(const n of nodes) { assert.equal(edges.filter(e=>e.from===n.id||e.to===n.id).length,3); assert.equal(!!n.selected,['A','B','C'].includes(n.id)); } const distances=nodes.map(n=>Math.hypot(n.at[0]-260,n.at[1]-150)); assert.ok(Math.max(...distances)-Math.min(...distances)<1e-8); }});
  add('euler','The circular K3,3 drawing and selected partition agree.',[bipartite(['a','b','c','1','2','3']),bipartite(['u1','u2','u3','v1','v2','v3'])],'verified');
  const parse = z => ({layout:'tree',extra:'layout(tree)',layers:[['R'],['S','Z'],['X','Y']],nodes:[['R','×'],['S','+'],['Z',z],['X','x'],['Y','y']],
    edges:[['R','S',''],['R','Z',''],['S','X',''],['S','Y','']],
    verify(nodes,edges) { assert.deepEqual(edges.filter(e=>e.from==='R').map(e=>e.to),['S','Z']); assert.deepEqual(edges.filter(e=>e.from==='S').map(e=>e.to),['X','Y']); const p=Object.fromEntries(nodes.map(n=>[n.id,n.at])); assert.ok(p.X[0]<p.Y[0] && p.Y[0]<p.Z[0]); assert.equal(p.S[0],(p.X[0]+p.Y[0])/2); assert.ok(p.R[1]<p.S[1] && p.S[1]<p.X[1]); }});
  add('parse-tree','The vertical expression tree preserves parent-child relationships and leaf order.',[parse('z'),parse('w')],'verified');
  const recursion = leaf => ({layout:'tree',extra:'layout(tree)',notes:[[.5,.045,'s(T)=1+s(T_1)+s(T_2)'],[.34,.165,'T'],[.085,.50,'T_1'],[.75,.50,'T_2'],[.5,.955,'1+1+3=5']],layers:[['R'],['L','S'],['X','Y']],nodes:[['R','5'],['L','1'],['S','3'],['X',leaf],['Y','1']],
    edges:[['R','L',''],['R','S',''],['S','X',''],['S','Y','']],
    verify(nodes,edges) { const size = id => 1+edges.filter(e=>e.from===id).reduce((sum,e)=>sum+size(e.to),0); for (const id of ['R','L','S','Y']) assert.equal(Number(nodes.find(n=>n.id===id).label),size(id)); }});
  // The second case changes a leaf label to a name while retaining the same tree sizes.
  add('recursion','The vertical tree, subtree sizes, subtree names and formulas are present; layout and typography differ from the original.',[recursion('1'),recursion('leaf')]);
  const probability = p => ({notes:[[.5,.05,'P(A∩B)=P(A)P(B|A)']],layers:[['R'],['A','C'],['B','D','E','F']],nodes:[['R','start'],['A','A'],['C','Aᶜ'],['B',`B  ${(p*.7).toFixed(2)}`,'secondary'],['D',`Bᶜ  ${(p*.3).toFixed(2)}`],['E',`B  ${((1-p)*.2).toFixed(2)}`],['F',`Bᶜ  ${((1-p)*.8).toFixed(2)}`]],
    edges:[['R','A',String(p),'secondary'],['R','C',String(1-p)],['A','B','0.7','secondary'],['A','D','0.3'],['C','E','0.2'],['C','F','0.8']],
    verify(nodes,edges) { const value=(a,b)=>Number(edges.find(e=>e.from===a&&e.to===b).label); const products=[value('R','A')*value('A','B'),value('R','A')*value('A','D'),value('R','C')*value('C','E'),value('R','C')*value('C','F')]; assert.ok(Math.abs(products.reduce((a,b)=>a+b,0)-1)<1e-10); for (const [i,id] of ['B','D','E','F'].entries()) assert.ok(nodes.find(n=>n.id===id).label.endsWith(products[i].toFixed(2))); assert.equal(edges[0].role,'secondary'); assert.equal(edges[2].role,'secondary'); }});
  add('probability-tree','The six branch probabilities and four event paths agree. Computed path products, highlighted path and probability formula are present; event labels are combined with products and the layout differs.',[probability(.6),probability(.5)]);
};
