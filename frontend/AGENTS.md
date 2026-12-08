# AGENTS.md — frontend

Local notes for `frontend/`. The full contract is one level up.

## Read first

| Need | File |
| --- | --- |
| Folders, routing, URL state, queries, forms, styling, lint traps | `../specs/30-frontend-architecture.md` |
| "Backend changed — what do I touch here?" | `../specs/31-frontend-backend-sync.md` |
| Gates and what to test | `../specs/40-testing-and-quality.md` |
| Exact `fields` keys / payloads / enums / sort allow-lists | `../specs/10-api-contract.md`, `../specs/11-resource-fields.md` |

## Local gotchas

1. `npm run test` runs **Vitest browser mode** (real Chromium via Playwright), not jsdom. First run:
   `npm run test:browser:install`.
2. Every implemented route lives under a group (`/academics/*`, `/people/*`, `/finance/*`,
   `/system/*`); only `/system/users-and-roles` still falls through a group `$module.tsx` to
   `ComingSoonPage`. Never edit a catch-all — register the module in
   `components/layout/data/sidebar-data.ts` and add the route folder.
3. `src/routeTree.gen.ts` and everything in `src/components/ui/**` are generated — never hand-edit.
4. Prettier is `semi: false` + single quotes + enforced import order (`@trivago` plugin) + Tailwind
   class sorting; run `npm run format` rather than fighting it.
5. `npm run knip` must stay clean — don't leave unused exports, and don't extend its ignore list to
   hide one. `src/components/ui/**` is the only ignore; a primitive that nothing imports is deleted
   together with any dependency only it used.

## Before you say "done"

`npm run lint` · `npm run format:check` · `npm run test` · `npm run build` · `npm run knip`
(and `mvn -B test` from the repo root if you touched the API contract).
