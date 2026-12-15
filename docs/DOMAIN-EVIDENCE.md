# Domain evidence: DD-081–120, DD-141–190

This baseline predates the connected studies. See [the updated evidence](DELIVERY-250.md) for subsequent coverage.

Run `node checks/domain-coverage.cjs` from the repository root (or pass an SDK directory as its first argument). This uses the public SDK entry point and runs `checks/science-cycle.cjs`, which creates, edits, verifies and recovers revisions and samples both original and changed sources. The binomial and Euler checks independently calculate expected values for multiple inputs. Passing is evidence for the examples below, not completion of a roadmap ticket. Numerical samples do not establish interactive behavior or visual correctness in a browser.

| Roadmap ID | Evidence and remaining gap |
| --- | --- |
| DD-081 | `checks/studio-invariants.cjs`: perpendicular, square and other fixed studies; obtuse generalized construction remains untested. |
| DD-082 | Studio ellipse equation; focus-directrix ratio remains untested. |
| DD-083 | Studio inversion checks radial product; circle through pole and exclusion remain untested. |
| DD-084 | Studio phasor and sine examples; shared linked views remain untested. |
| DD-085 | No cusp or tangent-limit branch evidence identified. |
| DD-086 | Studio basis and oblique projection examples; reconstruction in two oblique bases remains untested. |
| DD-087 | Studio flatten example; inverse-motion behavior remains untested. |
| DD-088–090 | No evidence identified for eigenvalue cases, SVD recomposition or tesseract slice adjacency. |
| DD-091–092 | No evidence identified for piecewise endpoint semantics or valid epsilon-delta intervals. |
| DD-093 | `domain-coverage` / `science-cycle`: edited cubic and Taylor center, value and slope; general Taylor generation remains open. |
| DD-094 | `science-cycle`: edited linear signed integral; undefined intervals and general root splitting remain open. |
| DD-095 | `checks/domains.cjs`: a sampled power family; error measures remain open. |
| DD-096–100 | No evidence identified for linked multivariable derivatives, oriented integrals, branch cuts, continuation or contour orientation. |
| DD-101–103 | `checks/domains.cjs`: one numerical trajectory; seed isolation and classifications/bifurcation behavior remain open. |
| DD-104 | `domain-coverage`: Euler approximation of exponential at three step sizes; analytic oscillator comparison remains open. |
| DD-105–110 | No evidence identified for boundary-value convergence, PDE stability, root-finding failures, interpolation residuals, constraints or conditioning. |
| DD-111 | `domain-coverage`: two binomial walk distributions, each mass and mean checked independently; general sample spaces remain open. |
| DD-112–120 | No evidence identified for conditional branches, CDF/quantiles, mixed laws, seeded sampling, uncertainty, regression, covariance, Markov validation or stochastic path ensembles. |
| DD-141–142 | `checks/domains.cjs`: modular path endpoint example; factor trees and residue-wheel alignment remain open. |
| DD-143 | `checks/domains.cjs`: a four-step matrix orbit; identity, inverse and stabilizer counts remain open. |
| DD-144–150 | No evidence identified for checked field tables, curve singularities, category composition, set membership, logic evaluation, proof binding or bounded recursion. |
| DD-151–155 | `checks/domains.cjs`: swept torus knot surface; quotient gluing, complex topology and chart transitions remain open. |
| DD-156 | `checks/domains.cjs`: principal curvatures of one graph; geodesic approximation and error remain open. |
| DD-157–159 | No evidence identified for holonomy, boundary orthogonality or norm error. |
| DD-160 | `checks/domains.cjs`: finite Mandelbrot example; explicit refinement semantics remain open. |
| DD-161–162 | `science-cycle`: edited force resultant and rendered arrows; general body isolation and force component decomposition remain open. |
| DD-163 | No zero-resultant nonzero-torque evidence identified. |
| DD-164 | `science-cycle`: edited circular and elliptical motion; independently checked velocity and circular acceleration. General trajectories remain open. |
| DD-165–166 | No rolling contact or coupled-mode limiting-case evidence identified. |
| DD-167 | `checks/domains.cjs`: one collision time and velocity; general momentum and energy comparison remains open. |
| DD-168 | `checks/studio-invariants.cjs`: ellipse focal-distance identity; equal swept areas remain open. |
| DD-169–170 | `checks/domains.cjs`: a circular streamline endpoint; flux balance and unsteady line distinctions remain open. |
| DD-171–175 | `checks/domains.cjs`: sampled electrostatic surface; symmetry, orthogonality, circulation, induction and multi-interface refraction remain open. |
| DD-176 | `science-cycle`: edited mirror reflection independently checked; lens virtual rays and infinity remain open. |
| DD-177 | No fringe-spacing evidence identified. |
| DD-178 | `science-cycle`: edited phasor sum and projection; polarization limiting cases remain open. |
| DD-179–185 | No evidence identified for cycle work, heat balance, relativity, normalized wavefunctions, Bloch states or spectral transitions. |
| DD-186 | `checks/domains.cjs`: sampled probability density; orbital sign and nodal surfaces remain open. |
| DD-187–190 | No evidence identified for reciprocal lattices, normalized ensembles, celestial coordinate transformations or transit overlap. |

The listed pre-existing checks are complementary and are not all invoked by `domain-coverage.cjs`. This audit covers the root export surface and SDK examples at the level needed to identify these specific examples; absence of evidence here is not proof that no lower-level rendering primitive exists. In particular, rendering a surface or a static example does not validate the domain semantics of the corresponding ticket.
