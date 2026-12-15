# Matrix algebra

`sdk/matrix.cjs` is a dependency-free CommonJS module for small real matrices, represented as nonempty rectangular arrays of rows. Each dimension is limited to 32 and every entry must be finite. Operations return new arrays and do not mutate inputs.

- `multiply(A, B)` multiplies compatible matrices.
- `transpose(A)` swaps rows and columns.
- `determinant(A)` and `inverse(A)` require a square matrix. Inversion throws for a singular matrix.
- `svd(A)` supports 2×2 and 3×3 matrices and returns `{U, S, V}`, with each factor a matrix and `A ≈ multiply(multiply(U, S), transpose(V))`. The diagonal of `S` contains nonnegative singular values in descending order; `U` and `V` are orthogonal. Singular vectors are not unique, especially for repeated or zero singular values.

Arithmetic uses JavaScript floating-point numbers. Very small singular values relative to the largest may be treated as zero; results are approximate, and ill-conditioned inverses may be inaccurate. Invalid shapes, nonfinite inputs, incompatible dimensions, singular inverses, and nonfinite arithmetic results throw errors.
