# Math notes

Use `math(x, y, text)` to place a centered typeset note at normalized coordinates. Text supports groups (`{a+b}`), fractions (`{a+b}/{c+d}`), scripts (`x_{12}^{n+1}`), and rectangular matrices (`[[a,b],[c,d]]`) with one to five rows and columns. Matrix rows must have equal length. A slash or script takes one character or one braced group.

Additional forms use a backslash and braced arguments:

- `\sum{lower}{upper}{body}` and `\int{lower}{upper}{body}` place limits above and below the operator.
- `\lim{approach}{body}` places the approach below “lim”.
- `\vec{expression}` draws an arrow over the expression.
- `\cases{[[value,condition],[value,condition]]}` draws a left brace around a grid.
- `\det{[[a,b],[c,d]]}` draws determinant bars around a square grid.

These forms nest, subject to the existing 512-character and nesting limits. When writing a JavaScript string passed to `math`, escape each backslash: `math(.5,.5,"\\sum{i=1}{n}{i}")`. This is a small notation, not LaTeX; ordinary text and XML-sensitive characters are escaped by the renderer.
