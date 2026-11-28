# Agent guide

The README says how to set up and run the app and its commands, the constitution (`.specify/memory/constitution.md`) its principles, [docs/architecture.md](./docs/architecture.md) where code goes and how data is read and written, and [docs/code-style.md](./docs/code-style.md) how to write it. Read the last two before adding code. This file only adds the working rules that are in none of them.

## Checks

- Run `pnpm check:fast` while you work and `pnpm check` before you call a task done.
- Never weaken a check to make a change pass: no new `@ts-ignore` or `eslint-disable`, no skipped tests, no lowered thresholds, nothing added to `.dependency-cruiser-known-violations.json` (fix the import, or tell the product owner why the rule does not fit).
- The Claude Code hooks in `.claude/` format and lint on every edit and run the checks when a turn ends; do not fight the formatter.

## Tests

Before writing, changing or reviewing a test, follow the `testing` skill (`.claude/skills/testing/SKILL.md`), the house testing standard. It complements Matt Pocock's `tdd` skill (the red→green cycle); if they disagree, `testing` wins.

## Docs

- Each fact lives in one place. Before you write something in a doc, look for whether another doc or a file already says it; if one does, link to it instead of copying it.
- Do not restate a config file (package.json, pom.xml, tsconfig.json, the CI workflows, the lint rules): name the file. A copy goes stale, and then two places disagree.
- When you change behaviour, update the one doc that describes it, and remove what no longer exists.
- In a review, a repeated or stale fact is a defect, like a bug.
- `scripts/check-docs.py` catches what needs no judgement (a path that does not exist, a package that is not a dependency, a sentence copied word for word); the rest is this rule.

## Pull requests

Open a PR with `gh pr create`. Keep each PR short enough to review in one sitting, and stack PRs when a change does not fit in one: the `small-prs` skill (`.claude/skills/small-prs/SKILL.md`).

## Dependencies

The product owner wants the latest versions at all times. When a dependency problem shows up (`pnpm audit` or Dependabot reports a vulnerability, a deprecation, a check failing because of an old package), do not patch around it with an `overrides` entry or by pinning only the vulnerable package: update it and its parents to the latest version, majors included, and fix what breaks; `pnpm outdated` shows the rest to update while you are at it. An override is the last resort: write it in the technical debt table with when to remove it.

## Pending work and cleanup

<!-- check-docs ignore: NNNN-short-title.md (the pattern of an ADR file name) -->

Anything left to do or to clean up goes into `docs/tech-debt-and-future-work.md`. Ask the product owner before doing any item of that list, especially cleanups; never remove things on your own initiative.

What the product owner decides **not** to do does not stay in that file: record it as an ADR in `docs/adr/` (`NNNN-short-title.md`, see its README) with the context and the reason the owner gave, then remove the item. Never invent a reason; if none was given, say so. Done items are removed too.

## Specs and plans

<!-- check-docs ignore: SPEC.md, tasks/plan.md (files this section says not to write) -->

Use spec-kit (the `speckit-*` skills). Do not use addy's `/spec` or `/planning` commands, the `spec-driven-development` and `planning-and-task-breakdown` skills, or write `SPEC.md` or `tasks/plan.md`: they write to a second place and split the plan. Other addy skills stay available for code review, TDD, security and performance.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
