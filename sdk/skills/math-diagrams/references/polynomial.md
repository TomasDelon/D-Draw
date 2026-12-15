# Exact polynomials

For a named plot, `S=simplify(F)` plots its expanded polynomial on the same domain. `R=exactRoots(F)` marks its real roots within that domain; its `exact` observation contains corresponding rational or radical expressions. Use the usual explicit label commands when labels are wanted. Existing `roots(F)` remains numerical.

Expressions support `x`, decimal and rational constants, parentheses, addition, subtraction, multiplication, division by a nonzero constant, and nonnegative integer powers. Coefficients are exact rationals. Degree is limited to 64; exact roots support degree at most two. The zero polynomial has infinitely many roots and is rejected. Complex roots are omitted. The standalone `sdk/polynomial.cjs` also exports `simplify`, `derivative`, and `roots`.
