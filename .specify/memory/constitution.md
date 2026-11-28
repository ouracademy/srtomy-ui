# Sr. Tommy UI Constitution

## Core Principles

### I. Quality Gates Are Never Weakened

Every change MUST pass `pnpm check` (typecheck, lint, format, unit tests) before it is considered done, and
CI MUST enforce the same gate. Changes MUST NOT add `@ts-ignore`, `eslint-disable`, skipped tests
or lowered thresholds to make a check pass. New code MUST NOT introduce `any`, `console.log` calls or
commented-out code.
Rationale: gates only protect the codebase if they cannot be bypassed one exception at a time.

### II. Test at the Right Level

Every test MUST sit at the lowest level of the test pyramid that can catch the failure, and its name
or tag MUST say its level, so that CI runs the fast levels first and checks enforce the names. An
e2e test is either the acceptance criterion of a spec (`@story`) or a journey across features
(`@journey`); a validation, an error message or a loading state is never e2e. A bug fix MUST include
a test that fails without the fix. The levels, names, test doubles and tools are the testing
standard in the `test-pyramid` skill (`.claude/skills/test-pyramid/SKILL.md`); this principle does
not repeat them.
Rationale: the product handles church members' data and attendance, so regressions are costly; a
test at a higher level than needed is slow and brittle, and failing on the fast tests first saves
minutes and points at where the error is.

### III. Security and Privacy by Default

Secrets and environment files MUST NOT be committed; only `.env.example` is versioned. Environment
variables MUST be validated at startup (`app/env.ts`). Authorization decisions MUST be enforced by
the backend; the UI guard only improves experience. Third-party scripts that track users (e.g.
Google Tag Manager) MUST NOT load before the user has consented. Personal data MUST NOT be logged
or placed in URLs.
Rationale: the app stores personal data of members, including minors, and is subject to privacy law.

### IV. Accessible, Spanish-First UI

All user-facing text MUST be in Spanish; code identifiers and comments MUST be in English. Interactive
elements MUST have accessible names, images MUST have `alt` text and forms MUST show validation
errors. Every user-visible loading, empty and error state MUST be handled explicitly (no blank
screens or placeholder text such as "Not found" while loading).
Rationale: users are non-technical church staff and volunteers on varied devices.

### V. Simplicity and Deliberate Dependencies

Features MUST use the existing stack (Next.js, MUI, SWR, react-hook-form + zod, Auth0) before
adding a library. A new dependency MUST be justified in its PR and MUST NOT duplicate an existing
one. Dependencies MUST be kept current through grouped, regularly reviewed updates.
Rationale: every dependency is maintenance and attack surface; stale ones compound upgrade cost.

### VI. Small, Traceable Changes

Work MUST happen on a branch and reach `main` through a pull request; nobody pushes to `main`.
Commits and PR titles MUST follow Conventional Commits. Non-trivial features MUST go through
spec-kit (spec, plan, tasks) rather than ad-hoc notes. PRs SHOULD be scoped to one concern.
Rationale: small reviewed changes are easier to verify, revert and explain.

## Technical Constraints

- `pnpm-lock.yaml` MUST be committed and CI MUST install with `--frozen-lockfile`.
- API access MUST go through what `app/(api)/generated/` generates from the OpenAPI spec and the
  single client in `app/(api)/client.ts`; components MUST NOT build URLs, create HTTP clients or
  read tokens directly. Where code goes is `docs/architecture.md`.
- GitHub Actions MUST be pinned by commit SHA.
- `next build` MUST succeed in CI before merge.

## Development Workflow

- Setup and the commands: `README.md`. Working rules: `AGENTS.md`.
- `--no-verify` MUST NOT be used to land a change that fails the pre-push hook.
- Reviewers MUST verify compliance with this constitution; deviations MUST be justified in the PR.

## Governance

This constitution supersedes other project practices where they conflict; `AGENTS.md` and
`README.md` provide runtime guidance and MUST stay consistent with it. Amendments are made by pull
request that updates this file, states the reason and, for breaking changes, a migration plan.
Versioning follows semantic versioning: MAJOR for removed or redefined principles, MINOR for added
principles or materially expanded guidance, PATCH for clarifications. Compliance is reviewed on every
PR and revisited whenever a retrospective or incident shows a principle is missing or wrong.

**Version**: 2.0.1 | **Ratified**: 2026-10-17 | **Last Amended**: 2026-11-28
