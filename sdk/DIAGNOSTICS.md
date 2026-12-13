# Diagnostics for callers

Diagnostics are deterministic, advisory classifications of known SDK error signatures.
They do not change compiler behavior, repair input, execute authored code, or prove
code safety or mathematical correctness. An unknown error stays unknown.

Use the API through the package subpath or a local CommonJS require:

```js
const {diagnoseError} = require('math-diagrams-single/diagnostics');
// Local checkout: require('./diagnostics.cjs')
try {
  require('math-diagrams-single/generation').generateDiagram('missing');
} catch (error) {
  console.log(diagnoseError(error));
}
```

Every result has exactly these fields (schema version 1):

```json
{
  "schemaVersion": 1,
  "code": "MD_UNKNOWN_RECIPE",
  "stage": "selection",
  "known": true,
  "explanation": "The requested recipe or configured alternative is not registered.",
  "nextStep": "Run capabilities and select a registered ID or submit a supported data-only specification.",
  "reference": "AUTHORING.md"
}
```

`code` is the stable machine identifier; prose may evolve. `stage` describes the
classified failure, not a measured compiler trace. `reference` is a document path
relative to the installed SDK directory. Treat `known: false` / `MD_UNKNOWN` /
`stage: "unknown"` as an explicit lack of classification. No automatic retry or
repair is implied by `nextStep`.

`diagnoseError(error, context={})` accepts an Error, an error message string, or
an unrecognized value. It returns a fresh JSON-only object without changing either
argument. Only an own string `message` data property is read from error objects;
getters, custom string conversion, stacks, causes and arbitrary context are not read.
Matching examines at most the first 4096 characters. Results contain fixed catalog
text and never echo messages, paths, source, identifiers or secrets. This bounds the
output, but also means callers must inspect original details locally when needed.

Two optional context fields disambiguate known outcomes:

```js
const result = generateDiagram({kind: 'inversion'});
if (result.status === 'needs-direct-authoring') {
  const diagnostic = diagnoseError(null, {status: result.status});
  // MD_NEEDS_DIRECT_AUTHORING; this takes precedence over message matching.
}
// Only use this stage when the error came from direct SVG script validation:
const diagnostic = diagnoseError(new SyntaxError('private script details'), {
  stage: 'direct-validation'
}); // MD_DIRECT_SYNTAX
```

Other context fields are ignored. Generic SyntaxErrors remain unknown unless they
match a known JSON parser signature or the caller supplies the direct validation
stage. Ordinary objects named `UnsupportedCapabilityError` do not establish a
known failure by themselves. This catalog is not an authenticity check: a supplied
message can imitate a known signature.

## CLI examples

```sh
node generate-cli.cjs diagnose 'Unknown preset missing for vector'
node generate-cli.cjs --json-errors generate missing output.svg
node generate-cli.cjs generate spec.json output.svg settings.json --json-errors
```

`diagnose` requires one quoted message argument and writes the diagnostic to stdout.
A successfully diagnosed unknown message also exits 0: the command classified the
message, it did not validate the request that produced it.

`--json-errors` is a global flag that can appear anywhere. On failure it writes one
compact diagnostic JSON object followed by a newline to stderr, replacing the normal
error line or invalid-command usage text. Successful stdout is unchanged. Existing
report stdout is retained, including `needs-direct-authoring` results and failed
audit/verification reports. Exit codes remain 1 for thrown errors or failed checks,
2 for an unknown/missing command, and 3 for generation requiring direct authoring.
Help and version retain exit code 0. Without the flag the existing error messages,
report output and exit behavior are retained. The help text lists the new options.

For AI tools, parse stderr only when opted in, branch on `schemaVersion`, `code`
and `known`, and retain stdout separately. A failed audit or snapshot report currently
receives `MD_UNKNOWN`; inspect the report for individual checks. Do not retry unknown
errors with guessed schema changes. The default CLI error line and retained stdout
may contain caller data; the no-echo guarantee applies to diagnostics objects only.
Avoid placing sensitive content in command-line arguments, logs or shared reports.

## Catalog

| Code | Stage | Reference |
| --- | --- | --- |
| `MD_NEEDS_DIRECT_AUTHORING` | authoring | [DUAL-MODE.md](DUAL-MODE.md) |
| `MD_UNSUPPORTED_CAPABILITY` | capability | [DUAL-MODE.md](DUAL-MODE.md) |
| `MD_UNKNOWN_RECIPE`, `MD_UNKNOWN_PRESET` | selection | [AUTHORING.md](AUTHORING.md) |
| `MD_SCHEMA`, `MD_POINT_DOMAIN` | schema | [AUTHORING.md](AUTHORING.md), [CONSTRUCTIONS.md](CONSTRUCTIONS.md) |
| `MD_PROFILE_CONFIGURATION`, `MD_PROFILE_MISMATCH` | configuration | [CONFIGURATION.md](CONFIGURATION.md), [DUAL-MODE.md](DUAL-MODE.md) |
| `MD_DIRECT_VALIDATION`, `MD_DIRECT_SYNTAX`, `MD_DIRECT_VALIDATOR`, `MD_DIRECT_TRUST` | direct-validation | [DUAL-MODE.md](DUAL-MODE.md) |
| `MD_REVISION_PATCH`, `MD_REVISION_MANIFEST`, `MD_REVISION_INTEGRITY`, `MD_REVISION_REBUILD` | revision | [REVISIONS.md](REVISIONS.md) |
| `MD_PYTHON_UNAVAILABLE` | runtime | [PORTABILITY.md](PORTABILITY.md) |
| `MD_BROWSER_UNAVAILABLE` | runtime | [VALIDATION.md](VALIDATION.md) |
| `MD_UNKNOWN` | unknown | This document |

Python-not-found is distinguished from timeout or other validator failures. Browser
classification covers known missing Playwright module/executable messages; it does
not launch a browser or infer that arbitrary launch failures mean a missing runtime.
The CLI flag covers commands dispatched by `generate-cli.cjs`, not independent Python
scripts or browser console errors. Pass messages from those tools to `diagnoseError`
or `diagnose` explicitly. Future or unmatched error wording falls back to unknown.

Run `npm run test:diagnostics` from the SDK directory to check catalog and CLI behavior.
