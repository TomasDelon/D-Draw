# Scientific illustration plan

The full atlas is an inventory. Review.html is a shortlist of drafts. Neither inclusion nor a passing test records design approval. Keep the mathematical source, a counterexample or boundary case, and the reviewed version together before promoting a drawing. A change to its meaning or composition requires a fresh visual review.

## Scope of this pass

The French [first-year programme index](https://www.education.gouv.fr/pid285/bulletin_officiel.html?pid_bo=40147) and [second-year amendments](https://www.education.gouv.fr/pid285/bulletin_officiel.html?pid_bo=40451) distinguish several scientific tracks. Start with shared mathematics and mechanics, then the [MPSI and MP computing option](https://www.education.gouv.fr/bo/21/Special1/ESRS2035775A.htm) and MP2I/MPI. The list below is a proposed selection, not an assessment of every requirement in every track.

Ensimag places [convex analysis and optimization and formal languages in semester five](https://ensimag.grenoble-inp.fr/fr/formation/tronc-commun-semestre-5). [Semester six](https://ensimag.grenoble-inp.fr/fr/formation/tronc-commun-semestre-6) offers two analysis courses. The advanced one used here is 3MMACIA. The computing proposals also draw on the [CS2023 algorithmic foundations area](https://csed.acm.org/algorithms-and-complexity/).

## First review

| Draft | What to look for |
|---|---|
| Parity automaton | Short transitions with a visible gap. The incoming arrow, accepting ring and loop labels remain distinct. |
| Double pendulum | Both rods keep their length. Both masses remain visible. Disk areas reflect the mass ratio. The trail is the outer mass's history. |
| Vertical spring | The last turn stays attached to the top of the block. The trace and the vertical position have matching phase. |
| Harmonic oscillator | The phase point moves on a circle. Its components match the two traces, with velocity scaled by angular frequency. |
| Coupled springs | The blocks contact the rail. All three springs stay attached through compression. The sum and difference oscillate at their respective normal frequencies. |
| Unit circle | Moving the point preserves unit radius and updates the two orthogonal projections. |
| Projection on a segment | Drag past either end. The nearest point stops at the endpoint and the connector need no longer be perpendicular. |
| Stable merge | The next bar always comes from a run's head. Both threes survive and the left one arrives first. This is the merge step only. |
| Fisher–Yates | Each exchange fixes one more position on the right. A seeded example demonstrates the process and does not establish uniform randomness. |

## Next illustrations, in priority order

Each row describes a reusable operation and a falsifiable check. These are proposals, including cases where one component already exists.

| Area | Construction | Decisive check |
|---|---|---|
| Prépa mechanics | Spring, force arrows and energy partition on one clock | Velocity vanishes at turning points. Energy stays constant without damping. |
| Prépa mechanics | Pendulum with exact trajectory and linear approximation | Periods converge for small amplitudes and separate as amplitude increases. |
| Prépa physics | Driven oscillator with frequency response and phase | The displacement peak shifts with damping. An overdamped response must not invent a peak. |
| Prépa circuits | Series RLC response from the same second-order dynamics | Kirchhoff's voltage sum agrees through switching and free decay. |
| Prépa optics and waves | Thin lens and conjugate points, then two coherent sources | A focal object produces parallel rays. A half-wave path difference yields cancellation at equal amplitudes. |
| Prépa thermodynamics | Quasistatic cycle on a pressure–volume diagram | Reversing the cycle reverses signed work. |
| Prépa chemistry and engineering | Titration with a material balance, then a constrained linkage | Verify equivalents at the endpoint and constant bar lengths respectively. |
| Prépa mathematics | Riemann sums, orthogonal projections and diagonalization | Refinement encloses the integral. Repeated eigenvalues do not imply a unique eigenbasis. |
| [BACO](https://ensimag.grenoble-inp.fr/fr/formation/bases-danalyse-convexe-et-optimisation-3mmbaco) | Norm balls, convex hull and supporting hyperplane | Dragging the normal changes the contact set from a point to an edge. |
| BACO | Constrained quadratic, projected descent and KKT conditions | Show active constraints only. Check feasibility, stationarity and complementary slackness on each step. |
| [Formal languages](https://ensimag.grenoble-inp.fr/fr/formation/theorie-des-langages-3mmtl) | Epsilon closure, subset construction and minimization | Synchronize input cursors and compare acceptance, including empty input and a dead state. |
| Formal languages | Regular expression to automaton and ambiguous grammars | Two distinct parse trees must yield the same terminal word in the ambiguity example. |
| [Advanced engineering analysis](https://ensimag.grenoble-inp.fr/fr/formation/analyse-et-calcul-pour-lingenieur-approfondie-3mmacia) | Simple functions, Lebesgue integration, Fubini and dominated convergence | Show a moving spike with fixed integral and pointwise decay. Never infer a dominating function from samples. |
| Advanced engineering analysis | Convolution, translated supports and Fourier approximation | The integrand vanishes outside overlap. The Fourier approximation retains overshoot near a jump. |
| Advanced engineering analysis | Banach contraction, implicit curve and Hilbert projection | Verify contraction bounds, flag singular derivatives and check perpendicular residuals in a subspace. |
| Advanced engineering analysis | Linear iterations and Newton's method | Track residual and error separately. Include divergent starts. |
| Computer science | Recursive split and stable merge, partition and heaps | Preserve identities through ties. Verify the partition or heap invariant at each completed step. |
| Computer science | BFS, DFS, Dijkstra and minimum spanning trees | Show a frontier and predecessor changes. Distinguish a shortest path tree from a minimum spanning tree. |
| Computer science | Hash collisions, balanced trees, dynamic programming and disjoint sets | Preserve keys during rotation, show recurrence dependencies and verify component membership after compression. |

Build these as data, transformations and time-indexed states. Keep example names and syllabus terms outside the compiler. A useful next test is to drive the same mechanical state through a physical drawing, a phase plane and an energy plot without three separate simulations.
