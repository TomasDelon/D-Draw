# 47 · Run the frozen independent comparison

Status: ready-for-agent

**Blocked by** [14](14-spatial-migration.md), [15](15-planar-migration.md), [16](16-efficiency.md), [17](17-authoring.md), [46](46-transfer.md)

## What to build

Report core and transfer cohorts separately. Compare the candidate and reference on sealed tasks with identical author instructions and scoring.

## Acceptance criteria

- [ ] Freeze package hashes before opening the tasks. Use Sol and Terra only. Score first attempts, one correction and edits separately, including missing outputs.
- [ ] Report all four dimensions, token costs, paired changes, uncertainty, contamination and counterexamples. Keep failed cases and do not retune against the held-out set.
- [ ] Attach the reproducible evidence, limitations and any decision to the [milestone report](../plan.md).

## Comments
