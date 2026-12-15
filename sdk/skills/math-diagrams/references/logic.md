# Combinational logic and timing

A half adder truth table can be edited directly:

```text
model()
T=logictruth(input(a,0),input(b,0),gate(sum,xor,1,a,b),gate(carry,and,2,a,b))
show(T)
```

`logictruth` returns `inputs`, `outputs` (all gates, in declaration order), and `rows`, each a name-to-bit record. Input initial bits and gate delays do not affect the truth table. Rows enumerate input bits in declaration order, with the first input changing slowest. Tables up to 32 rows and 16 columns draw binary digits with a vertical separator. Larger tables are available as observations alongside other visible objects.

```text
model()
W=logictiming(10,input(a,0),input(b,0),gate(sum,xor,1,a,b),gate(carry,and,2,a,b),change(a,1,1),change(b,4,1))
show(W)
```

`logictiming(end,commands...)` draws one trace per node in declaration order, spaced two units apart. Its `names` and `traces` properties identify the signals and their `[time,bit]` transitions. The initial gate values are the settled combinational values at time zero. A `change(input,time,bit)` changes an input at a time in `(0,end]`; duplicate changes to the same input at one time are rejected. Simultaneous events are applied together before affected gates are evaluated. Each evaluation schedules its result after the gate delay, including zero delay. This is a transport-delay model: pulses are preserved, with no inertial filtering, unknown states, analog effects, or setup and hold checks. Simultaneous conflicting scheduled values for one gate are applied in scheduling order. Events beyond the end are omitted.

Declare `input(name,initialBit)` and `gate(name,type,delay,input...)` before any gate that uses them. Names are unique identifiers beginning with a letter. Types are `buf` and `not` (one input), or `and`, `nand`, `or`, `nor`, `xor`, and `xnor` (two to eight inputs). XOR is odd parity. Delays and times are finite nonnegative numbers at most 1,000,000,000. Feedback and sequential elements are unsupported. At most 64 nodes and 128 commands are allowed; truth tables allow at most 10 inputs, and timing processes at most 100,000 events with at most 4096 queued at a time. These limits prevent unbounded work, not inaccurate physical assumptions.
