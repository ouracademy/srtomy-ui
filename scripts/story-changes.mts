/**
 * The `@story` and `@journey` tests say what the app does for its users, so changing or deleting
 * one changes a feature. This script finds them among the changed files so that someone is told:
 *
 *   node scripts/story-changes.mts --uncommitted  the Claude Code Stop hook, once per change
 *   node scripts/story-changes.mts --base <sha>   CI: the Markdown of the comment on the PR
 *
 * Runs with Node's own TypeScript support.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

export interface StoryChange {
  path: string;
  levels: string[];
  issues: string[];
  deleted: boolean;
}

interface ChangedFile {
  path: string;
  content: string;
  deleted: boolean;
}

const E2E = /^tests\/.+\.spec\.ts$/;

/** The changed e2e files that hold a `@story` or a `@journey`, with the issues they cite. */
export function storyChanges(files: ChangedFile[]): StoryChange[] {
  return files
    .filter((file) => E2E.test(file.path))
    .map((file) => ({
      path: file.path,
      levels: [
        ...new Set(
          [...file.content.matchAll(/@(story|journey)\b/g)].map(
            (match) => `@${match[1] ?? ""}`,
          ),
        ),
      ].sort(),
      issues: [
        ...new Set(
          [
            ...file.content.matchAll(
              /type:\s*["']issue["'],\s*description:\s*["'](#\d+)["']/g,
            ),
          ].map((match) => match[1] ?? ""),
        ),
      ],
      deleted: file.deleted,
    }))
    .filter((change) => change.levels.length > 0);
}

function line(change: StoryChange): string {
  const issues =
    change.issues.length > 0 ? `, issue ${change.issues.join(", ")}` : "";
  const deleted = change.deleted ? ", borrada" : "";
  return `- \`${change.path}\` (${change.levels.join(", ")}${issues}${deleted})`;
}

/** The comment on the PR. */
export function prComment(changes: StoryChange[]): string {
  return [
    "### ⚠️ Este PR cambia pruebas `@story` o `@journey`",
    "",
    "Estas pruebas dicen lo que la app hace para sus usuarios: cambiarlas o borrarlas es cambiar una funcionalidad. Comprueba que el cambio es a propósito y, si la prueba cita un issue, que el issue lo explica.",
    "",
    ...changes.map(line),
    "",
  ].join("\n");
}

/** What the agent reads before it may finish its turn. */
export function agentWarning(changes: StoryChange[]): string {
  return [
    "Cambiaste pruebas @story o @journey:",
    ...changes.map(line),
    "Esas pruebas dicen lo que la app hace para sus usuarios: cambiarlas o borrarlas cambia una",
    "funcionalidad. Antes de terminar, díselo a la persona y confirma con ella que el cambio es a",
    "propósito; si la prueba cita un issue, léelo (`gh issue view <número>`) para ver qué pedía.",
    "",
  ].join("\n");
}

const git = (...args: string[]) =>
  execFileSync("git", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });

/** A deleted file is read as it was, so its levels and issues still show. */
function read(path: string, before: string): ChangedFile {
  if (existsSync(path))
    return { path, content: readFileSync(path, "utf8"), deleted: false };
  return { path, content: git("show", `${before}:${path}`), deleted: true };
}

function uncommitted(): ChangedFile[] {
  return git("status", "--porcelain", "--untracked-files=all")
    .split("\n")
    .filter((entry) => entry.length > 3)
    .map((entry) => entry.slice(3).split(" -> ").at(-1) ?? "")
    .filter((path) => E2E.test(path))
    .map((path) => read(path, "HEAD"));
}

/** The e2e files changed since `base`; a deleted one is read as it was. */
export function sinceBase(base: string): ChangedFile[] {
  return git("diff", "--name-only", `${base}...HEAD`)
    .split("\n")
    .filter((path) => E2E.test(path))
    .map((path) => read(path, base));
}

function main(args: string[]): number {
  const baseAt = args.indexOf("--base");
  if (baseAt !== -1) {
    const changes = storyChanges(sinceBase(args[baseAt + 1] ?? "origin/main"));
    if (changes.length > 0) process.stdout.write(prComment(changes));
    return 0;
  }
  if (!args.includes("--uncommitted")) {
    process.stderr.write(
      "Uso: story-changes.mts --uncommitted | --base <sha>\n",
    );
    return 2;
  }
  const files = uncommitted();
  const changes = storyChanges(files);
  if (changes.length === 0) return 0;
  // Told once per state of those files: the next stop passes unless they change again.
  const stamp = git("rev-parse", "--git-path", "claude-story-warned").trim();
  const key = createHash("sha256")
    .update(
      JSON.stringify(
        files.filter((file) => changes.some((c) => c.path === file.path)),
      ),
    )
    .digest("hex");
  if (existsSync(stamp) && readFileSync(stamp, "utf8") === key) return 0;
  writeFileSync(stamp, key);
  process.stderr.write(agentWarning(changes));
  return 1;
}

if (process.argv[1]?.endsWith("story-changes.mts"))
  process.exitCode = main(process.argv.slice(2));
