# specs/ — how these documents work

These files are the written contract for the backend and the frontend. They exist so an agent
(or a new contributor) can make a correct change without guessing from the code.

`../README.md` at the repository root is the human-facing entry point (what the system does, how to
run it, the API in one page). These files stay the contract for anyone **changing** it.

Last verified: 2026-12-07

## The one rule: one fact, one home

| Tier | Files | Owns | Never contains |
| --- | --- | --- | --- |
| Project | `00-domain-and-scope.md`, `10-api-contract.md`, `11-resource-fields.md` | Anything **both sides must agree on**: domain vocabulary, envelope, endpoints, paging/sort/filter rules, error format, enums, per-resource field catalog, module status | Spring or React implementation detail |
| Backend | `20-backend-architecture.md`, `21-database-and-migrations.md` | Layers, base classes, mapper obligation, transactions, schema naming, Flyway policy | Anything the browser calls |
| Frontend | `30-frontend-architecture.md` | Folders, routing, URL state, query keys, forms, error normalisation, lint/format traps | Enum lists, field names, error codes (link to project tier instead) |
| Bridge | `31-frontend-backend-sync.md` | The checklist: "changed X on one side, touch these files on the other" | Copied tables |
| Quality | `40-testing-and-quality.md` | Gates, what a change must test | Product decisions |
| History | `../CHANGELOG.md` | Dated, user-visible changes: "what landed when" | Current-state facts, field lists, rules (the specs own those) |
| Plan | `../ROADMAP.md` | Sequence, phase status, open decisions | Current-state facts (the specs own those), dated history (the changelog owns that) |
| Recipes | `playbooks/*.md` | Ordered, file-by-file walkthroughs | Reference material (link out) |

If a fact would otherwise appear twice, keep it in the **project** tier and link to it.

## Conventions used here

- Numbers in filenames are read order, not importance.
- Every file starts with `Last verified: <date>`; bump it when you actually re-check the file.
- Cite code instead of copying it: `src/main/java/.../BaseCrudController.java` beats a pasted method
  that silently rots.
- Tables for anything enumerable (endpoints, fields, enums). Prose only for rules.
- No tutorials, no restating of Spring/React/library docs, and no second changelog: dated history
  lives in the root [`../CHANGELOG.md`](../CHANGELOG.md). Specs record what is true now, not when
  it changed.

## Definition of "spec is up to date"

The spec is part of the change. A change is not done until:

1. the code works,
2. the gates in `40-testing-and-quality.md` pass,
3. the affected table/rule here matches the new behaviour,
4. `Last verified` is bumped on the files you touched.

## Index

| File | Purpose |
| --- | --- |
| `00-domain-and-scope.md` | Actors, glossary, how the entities fit together, business rules, status matrix |
| `10-api-contract.md` | Envelope, endpoints, paging/sort/filter, errors, enums |
| `11-resource-fields.md` | Exact `fields` keys and request payloads per resource |
| `20-backend-architecture.md` | Layers, base types, how a request flows, how to extend |
| `21-database-and-migrations.md` | Schema conventions, soft delete, Flyway policy and recovery |
| `30-frontend-architecture.md` | Stack, folders, routing, data fetching, forms, styling, lint |
| `31-frontend-backend-sync.md` | The cross-boundary checklist |
| `40-testing-and-quality.md` | Test suites, gates, coverage expectations |
| `playbooks/add-backend-resource.md` | New REST resource end to end |
| `playbooks/add-frontend-module.md` | Replace a `ComingSoonPage` with a real module |
| `playbooks/change-schema.md` | Add a column/table safely |
