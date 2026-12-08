# Contributing

This repo has two halves: a Spring Boot API at the root (`/api/**`, port 8080) and this React SPA.
The written contract is `../../specs/`; orientation is `../../AGENTS.md` for the repo and
`AGENTS.md` for this folder.

## Setup

```bash
npm install
npm run test:browser:install   # first run only - Chromium for Vitest browser mode
npm run dev                    # http://localhost:5173, proxies /api to the backend
```

The backend needs a local MariaDB database: `mvn -B spring-boot:run` from the repo root. There is no
devtools, so restart it after a backend change.

## Before you open a pull request

```bash
npm run lint
npm run format:check
npm run test
npm run build     # vite build + tsc -b
npm run knip      # unused files / exports / dependencies
```

All five must pass - they are the gates in `../../specs/40-testing-and-quality.md` and the ones CI
(`.github/workflows/ci.yml`) runs. Add `mvn -B test` at the repo root if the API changed.

## House rules

- A behaviour change updates the matching file in `../../specs/` in the same commit, and gets a line
  in `../../CHANGELOG.md` under `[Unreleased]`.
- Table and search state lives in the URL, not in `useState`. Build pages from
  `src/components/crud/` and `src/components/data-table/`; the step-by-step recipe is
  `../../specs/playbooks/add-frontend-module.md`.
- Never hand-edit `src/routeTree.gen.ts` or `src/components/ui/**`.
- Never leave an export, file or dependency that nothing imports - `npm run knip` fails on it.
- Navigation is registered once, in `src/components/layout/data/sidebar-data.ts`; do not restate a
  module list or a group URL in a component.

## Pull requests

Fill in `.github/PULL_REQUEST_TEMPLATE.md` and keep one PR to one concern.
