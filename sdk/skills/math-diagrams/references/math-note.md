# Math notes

Use `math(x, y, text)` to place a centered typeset note at normalized coordinates. Text supports groups (`{a+b}`), fractions (`{a+b}/{c+d}`), scripts (`x_{12}^{n+1}`), and rectangular matrices (`[[a,b],[c,d]]`) with one to five rows and columns. Matrix rows must have equal length. A slash or script takes one character or one braced group.

Additional forms use a backslash and braced arguments:

- `\sum{lower}{upper}{body}` and `\int{lower}{upper}{body}` place limits above and below the operator.
- `\lim{approach}{body}` places the approach below “lim”.
- `\vec{expression}` draws an arrow over the expression.
- `\cases{[[value,condition],[value,condition]]}` draws a left brace around a grid.
- `\det{[[a,b],[c,d]]}` draws determinant bars around a square grid.

These forms nest, subject to the existing 512-character and nesting limits. When writing a JavaScript string passed to `math`, escape each backslash: `math(.5,.5,"\\sum{i=1}{n}{i}")`. This is a small notation, not LaTeX; ordinary text and XML-sensitive characters are escaped by the renderer.

## Variable and unit style

Single letters such as `x` and `α` use italic type. Numerals, operators and words such as `sin` stay upright. Use `\unit{N}`, `\chem{H_2O}`, `\chem{Ca^{2+}}` or `\roman{A}` to keep a group upright, including its scripts. The source string uses JSON escaping, so a command starts with two backslashes in a drawing.

```text
math(.5,.1,"F=3 \\unit{N}");A=(0,0);B=(3,0);vector(A,B)
```

These groups control typography only. They do not validate units or molecular structure. Write a product as `a b` to distinguish it from the word `ab`. Fraction bars sit on the mathematical axis above the baseline.
