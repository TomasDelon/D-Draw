# Third-party notices

## MathJax 3.2.2 (Apache-2.0)

Copyright (c) The MathJax Consortium. The SVG TeX font source carries copyright (c) 2017-2022 The MathJax Consortium.

- Upstream distribution: https://github.com/mathjax/MathJax/tree/3.2.2
- Upstream SVG font implementation: https://github.com/mathjax/MathJax-src/tree/3.2.2/ts/output/svg/fonts
- License: [MathJax-LICENSE.txt](MathJax-LICENSE.txt), copied without modification from the vendored upstream license. SHA-256: `cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30`.

The earlier renderer combines the upstream core, liteDOM adaptor, TeX input, SVG output, SVG TeX font and loader distribution modules in a private scope, with ESM exports. The SDK retains selected precomputed MathJax label outlines, digit templates and extracted renderer factories in `source/native/`, together with the original posters and historical reference artwork. These are generated, selected, repackaged or modified forms of the earlier renderer and its data; they are not unmodified upstream MathJax modules. Keep this notice and the full license with distributions containing this material. The legacy vendor bundle also retains the mhchem parser attribution to Martin Hensel (2015-2021), Apache-2.0.

The SDK also includes a CommonJS adaptation of that offline distribution in `mathjax-engine.cjs`. Its build script replaces ESM exports and exposes the TeX input, SVG output, font and liteDOM interfaces.

The SDK uses generic browser font families and does not bundle installable font binaries. No MathJax network service is required by the standalone gallery.

## Development dependencies

TypeScript 5.8.3, Playwright 1.61.1 (Node), Python Playwright, lxml and their dependencies are used for development or verification. Their installed packages and browser binaries are not included in the SDK tarball, source ZIP, skill ZIP or example ZIP. The Node package declares no runtime npm dependencies. Users installing optional development tools receive their upstream license terms.

## Distribution boundary

This document identifies third-party terms, not a license grant for the project's own original code or content. The package stays private and the repository's public source visibility is not an open-source license. The project owner must choose the original project's licensing terms before public distribution. Retain the accompanying notices when distributing the gallery, extracted native runtime or individual figures containing MathJax-derived data. Third-party additions made by downstream authors must be reviewed separately.

This is an engineering redistribution inventory, not a legal opinion or a comprehensive determination of third-party intellectual-property rights.
