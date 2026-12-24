# Agent guide

The README says how to set up and run the app and its commands, [docs/architecture.md](./docs/architecture.md) where code goes and how data is read and written, and [docs/code-style.md](./docs/code-style.md) how to write it. Read the last two before adding code. This file only adds the working rules that are in none of them.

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
- A diagram comes with a short paragraph next to it that says what it shows, what each box or arrow means and who or what causes each step; for a state diagram, whether the states are stored or computed. The rule is in [srtomy-studio](https://github.com/ouracademy/srtomy-studio/blob/main/docs/agents/evidence.md).
- `scripts/check-docs.py` catches what needs no judgement (a path that does not exist, a package that is not a dependency, a sentence copied word for word); the rest is this rule.

## Pull requests

Open a PR with `gh pr create`. Each PR delivers one usable function, end to end, never one technical layer; about 300 lines is a reference a PR may pass if it says why: the `small-prs` skill (`.claude/skills/small-prs/SKILL.md`).

Every PR carries one origin label, added right after it is opened with `gh api -X POST repos/ouracademy/<repo>/issues/<n>/labels -f 'labels[]=origen:claude-code'`: `origen:claude-code` for a PR you open from a Claude Code session, or `origen:fabrica` when the role of the studio you were given says so. What each label means is in [srtomy-studio](https://github.com/ouracademy/srtomy-studio/blob/main/docs/agents/issue-tracker.md#origin-of-a-pr).

## Dependencies

The product owner wants the latest versions at all times. When a dependency problem shows up (`pnpm audit` or Dependabot reports a vulnerability, a deprecation, a check failing because of an old package), do not patch around it with an `overrides` entry or by pinning only the vulnerable package: update it and its parents to the latest version, majors included, and fix what breaks; `pnpm outdated` shows the rest to update while you are at it. An override is the last resort: write it in the technical debt table with when to remove it.

## Pending work and cleanup

<!-- check-docs ignore: NNNN-short-title.md (the pattern of an ADR file name) -->

Anything left to do or to clean up goes into `docs/tech-debt-and-future-work.md`. Ask the product owner before doing any item of that list, especially cleanups; never remove things on your own initiative.

What the product owner decides **not** to do does not stay in that file: record it as an ADR in `docs/adr/` (`NNNN-short-title.md`, see its README) with the context and the reason the owner gave, then remove the item. Never invent a reason; if none was given, say so. Done items are removed too.

## How we work

The skills come from Matt Pocock's plugin (`mattpocock-skills`, enabled in `.claude/settings.json`); from addy's `agent-skills` only the ones Matt has no counterpart for are installed, in `.claude/skills/`. Pick the flow by the size of the change:

| Change                                 | Flow                                                                                                                                 |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Small change                           | Claude's plan mode, then implement.                                                                                                  |
| Bug                                    | `/diagnosing-bugs` (or plan mode if the cause is obvious), with a test that fails without the fix.                                   |
| New feature or a change of behaviour   | `/grill-me` → `/to-spec` (the spec goes to a GitHub issue, not to the repo) → plan mode → implement, or `/implement` with the issue. |
| A very large feature                   | As above, and `/to-tickets` to split the spec into issues. Do not use `/implement-spec`.                                             |
| Security, performance or accessibility | The matching addy skill: `security-and-hardening`, `performance-optimization`, `accessibility-engineering`.                          |
| UI                                     | `frontend-design` to decide the look, `frontend-ui-engineering` to build, `web-design-guidelines` to audit.                          |

What the app does is told by its tests (`@story` and `@journey`, see the `testing` skill), why it is that way by the ADRs (`docs/adr/`), and how it got there by the issues.

**Recommend the flow first.** Every time someone asks for a change, before starting, tell them which flow you recommend and with which commands, and why: for example «this is small, use plan mode» or «this changes behaviour: let's start with `/grill-me` and then `/to-spec`». The command skills (`/grill-me`, `/to-spec`, `/to-tickets`, `/implement`) never run on their own: the person types them. The one exception is the agents of the studio ([srtomy-studio](https://github.com/ouracademy/srtomy-studio), issue 1): they run this whole flow alone, with the studio's own copies of the skills, and they leave what they decide in the issue or the PR.

**Name the loop.** Every time you recommend a flow, and in `/grill-me` and `/to-spec`, also say which loop (an issue labelled `loop` in [srtomy-studio](https://github.com/ouracademy/srtomy-studio); see the Loop entry of its `GLOSSARY.md`) the change serves and recommend one, or say that it is a bug or internal work, which need none. If no loop fits, say so and recommend opening one; do not let a ticket reach `ready-for-agent` without its `Loop:` line.

## Agent skills

### Issue tracker

Issues and specs live in this repo's GitHub Issues, handled with `gh`. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default labels (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` at the root and `docs/adr/`. See `docs/agents/domain.md`.

## Rules that are not negotiable

Most rules live where they apply (`docs/architecture.md`, `docs/code-style.md`, the `testing` skill, the sections above). These are the ones with no other home.

- **Privacy.** The app stores personal data of members, including minors, and is subject to privacy law. Secrets and env files are never committed (only `.env.example`), and `app/env.ts` validates the variables at startup. Personal data never goes in a URL or a log. Third-party scripts that track users (Google Tag Manager) do not load before the user consents.
- **Changes reach `main` through a pull request**, from a branch; nobody pushes to `main`. `--no-verify` is never used to land a change that fails the pre-push hook.
- **A new dependency** is justified in its PR and does not duplicate one the project already has.
- **CI**: `pnpm-lock.yaml` is committed and CI installs with `--frozen-lockfile`; GitHub Actions are pinned by commit SHA; `next build` passes before merging.
- **Review checks these rules.** A PR that departs from one says so and why.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
