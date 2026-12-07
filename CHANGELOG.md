# Changelog

All notable changes to the AMFCC School Management System.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Nothing has been
tagged yet, so there are no dated version sections: current work lives under `[Unreleased]`.
The first git tag creates the first dated section.

`specs/` records what is true *now*; this file records *when* something landed and why.
One line per user-visible change, in the same commit as the change, grouped under
Added / Changed / Deprecated / Removed / Fixed / Security, ending with the commit's short SHA.

## [Unreleased]

### Added

- Backend: 21 CRUD resources under `/api/**` on Spring Boot 4.1 / Java 25; every response in the
  `ResourceResponse` envelope, soft delete on `DELETE`, per-resource filter and sort allow-lists,
  Flyway-owned MariaDB schema (22 tables in `V1__initial_schema.sql`). (`3308b5d`)
- Backend: OpenAPI at `/swagger-ui.html`, and an H2-backed integration suite of 8 tests covering
  the full HTTP cycle. (`3308b5d`)
- Frontend: React 19 + TypeScript SPA from the shadcn-admin template (TanStack Router/Query,
  Tailwind v4, shadcn/ui) with a `/api` dev proxy. (`ed00141`)
- Frontend: `/students` module - URL-driven table with search, filters and sort, plus create/edit
  forms against the live API. (`ed00141`)
- Docs: `AGENTS.md` and the `specs/` contract (domain, API, fields, architecture, database,
  frontend, sync checklist, gates, playbooks). (`e0f5ca6`)
- Docs: root `README.md` as the human-facing entry point (`ffaebab`); this changelog.

### Changed

- Docs: `specs/` conventions now name this file as the single home for dated history.

### Removed

- Frontend: inherited `frontend/CHANGELOG.md` - the template's own release notes, not this
  project's history. Its MIT licence notice stays in `frontend/LICENSE`.
