# D Draw

Start with `README.md` and `docs/DDRAW-PILOT.md`. The current checkout contains both the root library and the portable SDK. Check both before declaring a capability missing. Keep experiments isolated and retain editable inputs. Local work only unless Tomás explicitly authorizes publication.

## Agent skills

### Issue tracker

Local Markdown under `.scratch/`. See [issue tracker](docs/agents/issue-tracker.md).

### Triage labels

Use the five default Matt Pocock roles. See [triage labels](docs/agents/triage-labels.md).

### Domain docs

Single context with a root glossary and `docs/adr/`. See [domain docs](docs/agents/domain.md).

## Autonomous delivery

Write in English, including reports, examples, new UI text and tracker updates. Follow the [milestone plan](.scratch/beta/plan.md). Resume from its current milestone and check the local tracker before asking for direction. Keep upstream skills unchanged.

Tomás approves major product and architecture milestones. Within a milestone, choose routine details, investigate, experiment, implement, test, review and iterate independently. Carry on across tickets and sessions. Record assumptions, evidence and remaining risks. Ask for a single bundled decision at the milestone boundary. Do not infer approval from silence. Escalate earlier only for material scope changes, permissions, irreversible actions or genuine blockers. Never publish or make global changes without explicit authorization.

## Gallery deliveries

For each iteration that introduces drawings, generate a separate, uniquely
named HTML containing only the new drawing IDs. Keep edited studies in the
full atlas. Use the commit immediately before the iteration as the baseline
for `node gallery/iteration.cjs BASE_COMMIT NAME`. Regenerate the author
index and full atlas, then run `node checks/latest.cjs`. Show the new
drawings first and distinguish compiler features from new artwork.
