# 13 · Make small AI edits safe and predictable

Status: ready-for-agent

**Blocked by** [07](07-profile.md)

## What to build

Recover source and relevant settings from one file, make a local change and substitute a named relationship without resending the full SVG.

## Acceptance criteria

- [ ] Verify source, ancestry, deterministic regeneration and clean reopen. Cover missing metadata, unknown versions, malformed input and a manually edited SVG. Preserve the original.
- [ ] Compare source-only and embedded workflows with the same edit. Report unsupported manual changes and offer a separate output. Never execute an imported document to read it.
- [ ] Attach the reproducible evidence, limitations and any decision to the [milestone report](../plan.md).

## Comments
