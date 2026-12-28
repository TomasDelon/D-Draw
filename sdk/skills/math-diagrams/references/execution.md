# Finite histories of computation

Compute the history once, then use a step index to query rows. Use a
`steps` handle on the data or instruction strip when a reader needs to
choose a row. A program running without a drawing uses the same columns.

```text
program()
T=execute(20)
 memory(3,5,0)
 A=thread()
  label(loop)
  read(v,i)
  set(s,s+v)
  set(i,i+1)
  branch(i<2,loop)
  write(2,s)
 end()
end()
observe(sum,last(T.memory.m2))
observe(done,T.halted)
```

This returns 8. Registers are local safe integers, initialized to zero.
Addresses and instruction indices start at zero. Labels consume no steps.
`read(register,address)` loads shared memory. `write(address,value)` stores
a value. Use `set(register,expression)` for arithmetic and
`branch(condition,label)` to jump when the condition is nonzero.
Use basic arithmetic, comparisons, min, max, abs and floor. An invalid
address or a noninteger result stops compilation.

Each thread executes one instruction per turn in declaration order. A held
mutex blocks `lock(M)` until the owner uses `unlock(M)`. Ownership is not
implicitly released on termination. A blocked thread is skipped. Equal
scheduling does not model every possible interleaving.

* Row zero is the initial state. `T.A.pc` points to the next instruction,
  `T.A.s` stores register s and `T.memory.m2` stores cell 2 after each step.
  `T.actor`, `T.address` and `T.locks.M` use −1 for absent entries.
* Check `T.halted`, `T.deadlock` and `T.limited` separately. A step budget
  is not proof of an infinite loop. `T.count` includes the initial row.
* Limits are 1–8 threads, 64 shared cells, 128 instructions and 32 named
  registers per thread, 2048 steps and 40000 reserved history cells.

See [register execution](../../../examples/worlds/execution/processor.dd) and
[lost update](../../../examples/worlds/execution/race.dd). Add lock and unlock
around each three-instruction section to make the increments atomic. Recompute
row indices and layout when changing instruction counts.

## Ordered trees

`T=searchTree(list(3,1,2),1)` inserts three distinct finite keys, preserving
their original indices as node IDs. The last argument selects AVL balancing
(1) or ordinary binary insertion (0). Each row describes the tree after the
corresponding insertion. Root indices, heights in nodes and per-insertion
rotation counts are `T.root`, `T.height` and `T.rotations`. For n keys use
`item(T.parent,row*n+i)` and `item(T.depth,row*n+i)`. Missing nodes have
depth −1 and parent −2. The root has parent −1. Use `T.rank` for stable
horizontal positions independent of rotations. The limit is 64 keys.
[Compare the histories](../../../examples/worlds/execution/balanced.dd).

## Regular languages

Use [regex with nfa and trace](../../../examples/worlds/execution/language.dd)
to derive a position automaton. Each literal occurrence owns a state.
Consult the [graph guide](graph.md) for subsets and minimization.
