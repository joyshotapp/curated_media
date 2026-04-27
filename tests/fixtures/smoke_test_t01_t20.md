# T01-T20 Smoke Test (Local)

## Foundation
- [ ] Migration 001 and 002 applied successfully.
- [ ] Seed file loaded with sources/users/articles.

## Pipeline T03-T09
- [ ] RSS ingest writes at least 5 source runs into `ingest_runs`.
- [ ] Cleaning blocks text shorter than 200 chars.
- [ ] Enrichment writes topics/entities/importance/summary.
- [ ] Proposal gate creates `content_proposals` with approval status.
- [ ] Generation creates newsletter draft (800-1200 chars).
- [ ] Cross review creates fail/pass result.
- [ ] Manual checklist required before sending.
- [ ] Resend (or mock sender) writes `delivery_logs`.

## Product T10-T14
- [ ] Web article list and article detail page render.
- [ ] Profile form persists profession/interests.
- [ ] Recommendation order differs for login vs guest.
- [ ] Behavior tracking writes view/click/save/skip.
- [ ] Style router returns one of 14 editor profiles.

## Ops T15-T16A/T20
- [ ] Failure alert event generated under simulated failure.
- [ ] Compliance gate blocks unsupported claim.
- [ ] Plagiarism gate blocks high similarity paragraphs.
- [ ] Manual fallback runbook executed once.

## Business loop T17-T19
- [ ] User feedback form created and exported.
- [ ] KPI query returns open/click/save rates.
- [ ] Stripe mock checkout and webhook flow completed.
