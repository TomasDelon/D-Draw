# Recover and edit the source

Type: prototype
Status: resolved
Assignee: Codex
Blocked by: 02

## Question

Can a fresh editor add the section radius from a companion source file or embedded SVG metadata and regenerate each output without conversation history?

## Answer

Local branch prototype/source-recovery at 72808d9. Run node sdk/recovery-prototype.cjs with js-tiktoken available on NODE_PATH. This is a deterministic file recovery simulation, not an independent AI trial. The renderer and output mode were known. Each run wrote only the delivery files in a fresh temporary directory. Both paths recover, append .radius, then regenerate into a new revision. Both produced the mark in all three modes. Removing the only source returned missing. A direct stroke edit returned conflict on byte comparison. Neither path automatically merges hand edits.

| Mode | SVG + raw companion bytes | Embedded bytes | Embedded SVG tokens |
| --- | ---: | ---: | ---: |
| Static | 1217 | 1249 | 462 |
| Interactive | 5121 | 5153 | 1767 |
| Animated | 5084 | 5116 | 2808 |

The minimal metadata wrapper adds 32 bytes. With local extraction, model input is 8 o200k_base tokens in either case. The patch is 1 token or 9 for a complete replacement. Counts exclude tools, instructions, versioning and integrity records. The whole embedded file is unnecessary model context.

Separately, the existing SDK revision suite passed. For short sphere, projection and parabola inputs in both static and interactive modes, create, revise, verify and rebuild reproduced all six edited artifacts byte for byte. Compact serialized manifests cost 234–253 tokens. Keep the existing manifest as project authority and expose its source selectively. Offer embedded source for deliberate portable exports only. Validate it as data. Never execute an imported SVG to recover source.
