# CLI topic help

From `sdk/`, run `node generate-cli.cjs help` to choose a topic, then `node generate-cli.cjs help <topic>`. The same topic is available with `--help <topic>` or `-h <topic>`. The topic responses give shell commands and a path to the installed syntax guide. Use unused output paths when running the examples.

The public seams are CLI discovery and example execution. The tests execute every displayed command in a fresh temporary directory, check successful SVG creation and verify that each guide path exists. They cover invalid requests and structured errors. The section example also runs an on-plane invariant check on the generated SVG. The edit example exercises source recovery and a named-plane patch.

## Measured context cost

Node 22.23.5 and 24.24.0 and js-tiktoken with `o200k_base`. Counts include UTF-8 bytes and tokens for the complete text with its trailing newline. CLI counts exclude the invocation, linked guide and example execution output.

| Text | Bytes | Tokens |
| --- | ---: | ---: |
| Topic index | 665 | 143 |
| Geometry | 346 | 95 |
| Constraints | 421 | 118 |
| Space | 350 | 102 |
| Surfaces | 418 | 109 |
| Sections | 417 | 106 |
| Functions | 299 | 81 |
| Regions | 395 | 106 |
| Maps | 297 | 75 |
| Physics | 297 | 79 |
| Proofs | 285 | 64 |
| Motion | 344 | 90 |
| Edits | 651 | 151 |
| General CLI help | 1,700 | 452 |
| Brief capabilities | 1,044 | 274 |
| Full capabilities | 6,956 | 1,634 |
| Skill at 1faa603 | 1,308 | 311 |
| Skill with topic routing | 870 | 184 |

The examples cover representative entry points. Browser interaction, GIF encoding and the effectiveness of automatic agent topic selection were outside these checks. The index is for syntax discovery. Use the existing studies and capabilities commands for example and recipe inventories.
