R21: Impossible tangent at a pole; empty.
R22: Corrected invalid numeric-leading labels; label words approximate units. Follow-up marks magnitude at midpoint.
R23: Empty: documented arc control starts at its bound, so the exact initial incidence and full requested range cannot both be specified.
R24: Flight is a retraced trajectory; midpoint sample is (24,0) with velocity (4,-6), matching return. Peak (12,9).
R25: Corrected invalid numeric-leading labels. Collinear arrows overlap. Follow-up updates both force and resultant.
R26: Corrected initial incomplete source, adding spring and restoring vector. Equilibrium sample gives zero force. Exact formula label is unavailable in documented short-label grammar, so edit omitted.
R27: Normal incidence followed by nonzero transmitted angle is geometrically drawn as requested; physical refraction would need additional assumptions.
R28: Coordinates approximate trigonometric values.
R29: Directed topology accepted.
R30: All four transitions included.
R31: Empty: graph family is static.
R32: Causal topology accepted.
R33: Topology accepted; follow-up adds layer for E.
R34: Complete layered topology accepted.
R35: Corrected line separators, but empty unit still rejected; source needs a nonempty unit. Follow-up changes the observation.
R36: Empty: no documented bar chart.
R37: Empty: dot plots do not support interactive observations.
R38: Empty: no documented line chart with missing values.
R39: Empty: no documented animated polyline traversal for data.
R40: Corrected line separators, but empty unit still rejected; source needs a nonempty unit. Dot chart includes median track.

Commands run from d-draw:
source ../.ddraw-import/env.sh
node checks/author-trial.cjs output/cycle/frozen/package output/cycle/sealed/prompts.json output/cycle/new-terra/first.json output/cycle/new-terra/first
node checks/author-trial.cjs output/cycle/frozen/package output/cycle/sealed/prompts.json output/cycle/new-terra/fix.json output/cycle/new-terra/fix
From package: node generate-cli.cjs sample ../../new-terra/first/R24.dd .5; node generate-cli.cjs sample ../../new-terra/fix/R26.dd .5
