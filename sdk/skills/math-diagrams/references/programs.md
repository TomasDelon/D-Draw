# Computation and drawing from one source

Use `program()` when you only need values. Use `scene(width,height,seconds)` when the same calculation should also draw. Both compile declarations in order. Define formulas and inputs once. Use `observe(name,value)` to expose a result without putting it on the drawing.

## An oscillator in six lines

Save the following as `orbit.dd`. The two entries of the point are position and velocity in normalized units.

```text
program(7)
load(integrate)
k=input(4,1,16)
rate(s,p)=point(p.y,-k*p.x)
U=flow4(rate,point(1,0),0,.005,1401)
observe(state,at(U.values,t/.005))
```

```sh
ddraw run orbit.dd --time 1.5 k=9
```

The pair should be close to `[cos(4.5),-3*sin(4.5)]`. The step of 0.005 seconds is independent of browser frame rate. `t` uses seconds from zero through the duration. `program()` defaults to one second. The `sample` drawing command instead accepts a fraction of the full duration.

Use the same file for a phase portrait. Replace the first line with `scene(500,500,7)`, use `k=drag(4,1,16)`, replace the final observation with `observe(position,at(U.values,t/.005).x)` and append:

```text
pixel(p)=point(250+175*p.x,250-50*p.y)
C=scan(i,351)
 p=pixel(item(U.values,4*i))
end()
P=pixel(at(U.values,t/.005))
path(none,#80c4ff,2,1,trace(C.p))
circle(P,8,#ffd08a)
tex("P",P+point(22,-14),26,#ffffff)
```

The current point follows the solution, with different horizontal and vertical units. The example runs for seven seconds, not a physical period. Set a physical period or choose `once()` to avoid an artificial jump in a published animation. Change k through the CLI, or bind an actual object with `handle` in a drawing.

## Numerical model

- Numbers are finite floating-point values. Comparisons `< <= == != >= >` return 0 or 1. Compare nearby results with `abs(x-y)<tol`. `select(test,yes,no)` uses zero for false. Both branches evaluate, so bound a denominator before division.
- Define a function as `f(x)=x^2`. Functions capture earlier bindings. A function can receive another function as an argument. Calls expand with limits. There is no recursion, dynamic evaluation, path access or ambient state.
- Declare `a=input(initial,low,high)` in a program or `a=drag(initial,low,high)` in a drawing. Bounds and initial values must be finite constants. The library treats out-of-range overrides as errors. Each call starts with the authored defaults plus the named overrides.
- `point(x,y)` is a pair. Use `P.x`, `P.y`, `P+Q`, `P-Q`, `s*P`, `P/s`, and `mix(P,Q,fraction)`. Mix clamps the fraction to [0,1]. For directions, projections and rotations see `ddraw assets vectors`.
- `list(1,3,7)` is a number column. Read with `item(column,index)` for a strict zero-based integer, `at(column,index)` for clamped, linear interpolation, `last(column)`, `size(column)` or `sum(column)`. Indexing and interpolation also work with point columns.
- Return a number, point pair or number column from a program. Drawing observations may also be scalar or point values. Compilation checks the full source. A numerical query executes the dependencies of its observations only. A successful query does not certify paint or layout. Render each requested format as well.

## Computed rows

```text
program()
data=list(2,3,1,2)
T=scan(i,size(data)+1)
 total=state(0,total+item(data,i))
 mean=total/max(i,1)
end()
observe(prefix,T.total)
observe(average,last(T.mean))
```

The prefix is `[0,2,5,6,8]`. Row zero contains the initial states. Other fields run in declaration order. Next-state expressions read the same row, then commit simultaneously. The final row has no next step, so this program never reads beyond the input. Omit state columns for a pure map. One scan over a changing table can replace hundreds of repeated expressions. Use a single `trace(T.points)` on a point column to draw a line. Sampling does not detect discontinuities automatically.

A scan has 1–4096 rows, at least one field, and up to 16 state columns. A point takes two numeric cells. Total limits include 40,000 computed cells, 600,000 weighted operations and 16,384 returned column elements. Simplify the formula or reduce the samples if a limit is reached.

## Reuse

- `load(integrate)` provides editable D Draw implementations of fourth-order Runge–Kutta. `A=flow4(rate,initial,t0,h,n)` integrates a first derivative. `B=motion4(accel,Q,V,t0,h,n)` uses acceleration as a function of time, position and velocity. Use `B.positions` and `B.velocities`. The last time is `t0+(n-1)*h`. Compare with half the step, twice the intervals and an independent invariant. Chaotic trajectories can separate even with small local errors.
- Save your own functions and `asset` declarations in a library file. `ddraw bundle main.dd standalone.dd library.dd` inserts definitions after the header. The new, editable source has no file dependency. In JavaScript use `sdk.composeScene(main,[library])`, passing source strings.
- Inspect `examples/programs/` for a lower-bound search, projectile motion and collision laws. `ddraw start lab-double-pendulum pair.dd` copies a nonlinear, two-coordinate example. Run `ddraw run pair.dd --time 5.4 a=2.12` without creating an SVG.

## SDK

```js
const query = sdk.compileProgram(source)
console.log(query.inputs, query.outputs, query.seconds)
const values = query(1.5, { k: 9 })
```

Reuse the query for many times. A table independent of the clock stays cached until an input changes. The same API is available as `dd.compileProgram` in the offline Studio console. For executable graph sources use [machine queries and comparison](graph.md#run-a-machine-without-rendering).

## From an automaton to a calculation

Use the [graph grammar](graph.md) inside a named `machine()` block. Omit the `graph()` header. The machine runs at compile time. Its step history can feed arbitrary calculations, geometry and labels, without parsing a rendered diagram.

```text
program()
M=machine()
 layer(E)
 layer(O)
 initial(E)
 final(E)
 E->E("0")
 E->O("1")
 O->E("1")
 O->O("0")
 run("1101")
end()
observe(even,M.active.E)
observe(result,M.accepted)
```

The expected states are E, O, E, E, O. The first column value is the initial configuration. `M.count` counts configurations and `M.accepted` is 1, 0 or −1 for accepted, rejected or unfinished. `M.active.E`, `M.used.edgeName`, `M.cursor` and `M.blocked` are columns. A silent move can change the stack while leaving the cursor unchanged. Depending on the machine, read `M.height`, `M.head`, `M.counter`, `M.time`, `M.clock` and guard bounds such as `M.guard.go.lower`. Give an edge a name with `go:E->O("1")`. See [three editable step diagrams](../../../examples/atelier/memory/).

## Sample, check and export

```sh
ddraw start lab-branching-run branches.dd --word bab
ddraw table branches.dd --sweep j --csv
ddraw run branches.dd j=2 --word bba
ddraw start lab-pendulum-forces gravity.dd
ddraw check gravity.dd '[{"range":["residual",-0.000001,0.000001]}]' 41 --sweep a
ddraw table gravity.dd --sweep a --samples 9 --csv > gravity.csv
```

The third column of the first table records whether the current prefix reaches the final state. The fourth records acceptance of the complete word. Use `--machine M --word ab` when a file contains several machines. Place the word and optional `--times` last.

`sdk.programTable(source,{samples:25,sweep:"a",inputs:{},time:0})` returns `{columns,rows}`. Without a sweep the first column is time in seconds and all inputs are fixed. With a sweep it is the requested input, with time fixed at zero unless supplied. Use 2–145 samples including endpoints. An integer step handle visits every step instead, up to 145. Point coordinates and array entries expand into separate numbered columns. Maximum width is 256 including the independent variable. A sweep that exits a coupled input's valid region raises an error. CSV is a CLI output option.

`sdk.checkDrawing` uses that same grid for scenes and programs. Include `{equal:["x","y"]}`, `{range:["energy",0,10]}` or `{at:["x",0.5,expected]}` alongside geometric checks. An explicit phase is a fraction of the interval. Failure records identify the time and inputs to reproduce it. Sampling cannot certify behavior between rows.

## Keep edits meaningful

Write `expect(m>0,"Mass must be positive")` after defining a constant. An expectation is checked at compile time. It takes a finite constant condition and a short quoted message. Zero fails at the statement. A clock, input or drag value cannot serve as a compile-time condition. For those, use bounded controls and sampled checks. Put assumptions in the authored file, where readers changing the example can see them.

`M.length` counts input symbols. `M.letters.a` is a numeric mask over the word with a one at each occurrence of a. Use ASCII letters with matching case and `M.letters.d0` through `M.letters.d9` for digits. An empty word has zero positions. For a non-tape execution with a cursor, `M.unread` counts remaining symbols at each configuration. Never infer acceptance from the last highlighted state alone. An epsilon step can reach a final state with unread input. See [the stack history](../../../examples/atelier/memory/stack-history.dd).

## Short signatures, explicit units

```text
program()
load(si)
spring(x,k=4*N/m)=-k*x
x=input(25,0,50)
force=spring(x*cm)
observe(newtons,inUnit(force,N))
```

Omit trailing parameters to use their defaults. A default is a simple expression in earlier bindings or parameters. Use a named binding for parenthesized calls. The compiler tracks mass, length, time and electric current powers. Convert with inUnit before drawing, storing numeric columns, or emitting observations. Temperature and affine conversions are outside this subset.

Use load(linear2) for M=matrix2(a,b,c,d) in row order, apply2(M,P), inverse2(M,Q) and M.det. Prefer load(vectors) for dot products and bearings.

For direct dragging, always wrap the actual hit geometry and close the block. Offset the label from the hit geometry.

```text
scene(480,240,1)
x=drag(120,30,290)
B=point(70+x,140)
handle(x,x)
 circle(B,6,#73cdff)
end()
tex("B",B+point(0,-24),26,#73cdff)
```

### Write the result first

Use a bounded `derive()` block for interdependent expressions. Keep inputs,
observations, drawing commands, user functions and loops outside the block.

```text
program()
load(si)
speed=input(3,0,10)
derive()
  kinetic=mass*v^2/2
  v=speed*m/s
  mass=2*kg
end()
observe(joules,inUnit(kinetic,J))
```

The example returns 9 joules at 3 m/s. Names inside the block may refer
forward, and are available after it. Use 1–128 distinct assignments with at
most 48 active definitions. The compiler rejects cycles and reports the chain.
For recurrence across steps use `scan` with `state` instead.

## Transform bounded columns

```text
program()
gain=input(2,1,5)
positive(x)=x>0
scale(x)=gain*x
add(s,x)=s+x
a=filter(list(1,-2,3),positive)
b=map(a,scale)
observe(values,b)
observe(total,reduce(b,10,add))
```

At the default gain the result is [2,6] and the total is 18. Filter requires a compile-time predicate result for each element to keep column lengths stable. Map and reduce may use live inputs. Functions accept named arguments after positional ones. Given `f(x,y=1,z=x+1)=x*y+z`, use `f(3,z=2)` to retain the default y.

Run `ddraw format file.dd` to print formatted scene or program source to stdout. The SDK equivalent is `formatScene(source)`. Save the output to a different file when comparing edits.
