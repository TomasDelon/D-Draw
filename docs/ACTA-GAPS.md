# ACTA illustration audit

The previous completion report covered a narrower implementation goal than the
approved plan. In particular, its numbered sections skipped the unnumbered
advanced mathematics table. Compiler support, tests, and existing pictures
do not by themselves establish that a requested illustration was delivered.

## What was added

Run `node checks/acta-batches.cjs --build-first` with the original Git history.
It checks the two ID deltas and compares the 32 drawing programs with the
sources at 8b67f3f. The first HTML uses the current compiler. This verifies
program identity, not pixel identity with a historical renderer.

| Catalog snapshots | New drawing IDs | Standalone gallery |
|---|---:|---|
| a07bd36 to aee6849, 709 to 733 | 24 | D-Draw-acta-01.html |
| aee6849 to 8b67f3f, 733 to 741 | 8 | D-Draw-acta-02.html |

The 47 revised entries in the poster review do not increase either count.
Previous drawings such as the mobile pulley, confidence intervals, Lorenz
attractor and parallel transport predate both batches.

## Missing dedicated teaching diagrams

These are gaps identified against the original plan. They are minimum coverage
targets, not a reconstruction of an exact promised number of files. Check each
against the source, the displayed result and one changed input before closing it.

| Topic | What the closest evidence actually shows | Required visual check |
|---|---|---|
| Dominated convergence | world-moving-peak tracks a supremum and an area | Keep one integrable envelope fixed as n changes. Compare with concentration that keeps the integral nonzero. |
| Diagonalization | M06-B shows invariant directions of a diagonal map | Show a non-axis-aligned eigenbasis, change coordinates, apply the diagonal action and return to the original basis. |
| Interior and closure | world-disk-boundary tests a point constrained to the boundary | Move a point through interior, boundary and exterior. Distinguish membership from the existence of a neighborhood. |
| Connectedness | M12-B traces a loop in an annulus | Change a separating gap and identify the components, including the contact case. Distinguish connectedness from path connectedness. |
| Riemann surface | studio-cycle-maplab-log follows continuation in a plane | Follow a lifted path between sheets around a branch point and show its projection. |
| Conditional expectation | world-conditional computes P(B given A) | Show weighted values and the mean within each partition cell for a non-indicator variable. |
| Probabilistic convergence | world-markov evolves a probability vector | Track the probability outside an epsilon band as sample size grows. |
| Bifurcation of a dynamical system | M17-B shows logistic equilibrium. lab-silent-fork branches in an automaton. | Vary a parameter across a critical value and distinguish stable and unstable equilibria. |
| Function norms | discipline-37 reports one Fourier residual | Compare the sup and integral norms of the same shrinking peak on a common domain. |
| Slack cable becoming taut | F02-B and lab-travelling-pulley illustrate other cable situations. The unilateral solver has a unit test. | Show the slack interval, taut event and load direction. Never show compression as tension. |
| Synchronization with a mutex | world-race illustrates a lost update. world-deadlock is a resource diagram. | Compare the same two increments with and without a lock, showing ownership and the final memory value. |

## Partial scope to keep visible

* world-oblique uses frictionless disks. It does not show angular impulse on rotating extended bodies.
* world-coupling and world-bending-beam cover springs and static bending. They do not model general material deformation.
* world-binary-increment is a bounded carry example. It does not display a general machine transition table linked to head position.
* world-processor traces a register program. It does not identify fetch, decode, execute and writeback in a datapath.
* world-language generates a position automaton and traces a word. It does not illustrate the individual construction steps.
* world-packet depicts a round trip. It does not show competing routes and packet queues in one network.

This audit concerns the ACTA drawing promises. It does not certify every
historical roadmap item or every frame of the 741 programs.
