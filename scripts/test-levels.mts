/**
 * The level of each test is in its file or in its Playwright tag (the `testing` skill), so CI
 * can run each level in its own stage. Runs with Node's own TypeScript support:
 *
 *   node scripts/test-levels.mts            every e2e test has exactly one of @smoke, @story, @journey,
 *                                           every @story says its module, feature and issue,
 *                                           and there is no specs/ folder
 *   node scripts/test-levels.mts --changed  the uncommitted code has a test next to it (Stop hook)
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

import { listedSuites, SEPARATOR, type ListedSuite } from "./features.mts";

export const LEVELS = ["smoke", "story", "journey"] as const;

/** The e2e tests that do not have exactly one level. */
export function untagged(suites: ListedSuite[]): string[] {
  const problems: string[] = [];
  const walk = (suite: ListedSuite) => {
    for (const spec of suite.specs ?? []) {
      const levels = spec.tags.filter((tag) =>
        (LEVELS as readonly string[]).includes(tag),
      );
      if (levels.length !== 1) {
        const found =
          levels.length === 0
            ? "ninguno"
            : levels.map((l) => `@${l}`).join(", ");
        problems.push(`tests/${spec.file}: «${spec.title}» tiene ${found}`);
      }
    }
    (suite.suites ?? []).forEach(walk);
  };
  suites.forEach(walk);
  return [...new Set(problems)];
}

/**
 * The modules a story can belong to: the sections of the portal and of GLOSSARY.md. The list is
 * the same in srtomy-api (ArchitectureTests); a new module is added in both.
 */
export const MODULES = [
  "Iglesia",
  "Personas",
  "Accesos",
  "Eventos",
  "Mi espacio",
  "WhatsApp",
  "Notificaciones",
  "Asistente",
  "Portal",
] as const;

const TITLE = new RegExp(String.raw`^([^›]+\S)${SEPARATOR}(\S[^›]*)$`);
const ISSUE = /^#[1-9]\d*$/;

/** What one @story, inside the given describes, does not say about itself. */
function storyProblems(
  spec: NonNullable<ListedSuite["specs"]>[number],
  describes: string[],
): string[] {
  const problems: string[] = [];
  const where = `tests/${spec.file}: «${spec.title}»`;
  const named = describes.findLast((title) => title.includes(SEPARATOR));
  const match = named?.match(TITLE);
  if (!match) {
    problems.push(`${where} no está en un describe «Módulo › Funcionalidad»`);
  } else if (!(MODULES as readonly string[]).includes(match[1] ?? "")) {
    problems.push(
      `${where} es del módulo «${match[1]}», que no está en la lista (${MODULES.join(", ")})`,
    );
  }
  const issues = (spec.tests ?? []).flatMap((test) =>
    (test.annotations ?? [])
      .filter(({ type }) => type === "issue")
      .map(({ description }) => description ?? ""),
  );
  if (issues.length === 0)
    problems.push(`${where} no tiene la anotación issue`);
  for (const issue of new Set(issues))
    if (!ISSUE.test(issue))
      problems.push(`${where} cita el issue «${issue}», que no es #N`);
  return problems;
}

/**
 * The @story tests that do not say what they are (the `testing` skill): a describe titled
 * «Módulo › Funcionalidad» with a module of MODULES, and the annotation `issue` as `#N`.
 */
export function unnamedStories(suites: ListedSuite[]): string[] {
  const problems: string[] = [];
  const walk = (suite: ListedSuite, describes: string[]) => {
    for (const spec of suite.specs ?? []) {
      if (spec.tags.includes("story"))
        problems.push(...storyProblems(spec, describes));
    }
    for (const child of suite.suites ?? [])
      walk(child, child.title ? [...describes, child.title] : describes);
  };
  // The top-level suites are the files; their titles are not describes.
  for (const file of suites) walk(file, []);
  return [...new Set(problems)];
}

const TEST = /\.test\.tsx?$/;

/**
 * Code whose changes need a unit or component test. Screens of the router (page, layout…) are
 * covered by the e2e of tests/, and the generated client is not tested.
 */
function needsTest(path: string): boolean {
  if (!/^app\/.+\.tsx?$/.test(path) || TEST.test(path)) return false;
  if (path.startsWith("app/(api)/generated/") || path.endsWith(".d.ts"))
    return false;
  const name = path.split("/").at(-1) ?? "";
  return !/^(page|layout|loading|error|not-found|template|default)\.tsx?$/.test(
    name,
  );
}

const stem = (path: string) =>
  (path.split("/").at(-1) ?? path).replace(/(\.test)?\.tsx?$/, "");

/**
 * The changed modules that no changed test touches. A test touches a module when it has its name
 * (`Foo.test.tsx` for `Foo.tsx`) or imports it (`./Foo`, `@/app/…/Foo`).
 */
export function missingCompanions(
  changed: string[],
  read: (path: string) => string,
): string[] {
  const tests = changed.filter(
    (path) => TEST.test(path) || path.endsWith(".spec.ts"),
  );
  const contents = tests.map((path) => read(path));
  return changed.filter(needsTest).filter((path) => {
    const name = stem(path);
    const named = tests.some((test) => stem(test) === name);
    const imported = contents.some((content) =>
      new RegExp(`/${name}["']`).test(content),
    );
    return !named && !imported;
  });
}

/**
 * What the app does is told by the tests and its plan lives in the issues (AGENTS.md), so a
 * specs/ folder must not come back.
 */
export function specsFolder(exists: (path: string) => boolean): string[] {
  return exists("specs")
    ? [
        "Existe la carpeta specs/: lo que la app hace lo dicen las pruebas @story y @journey,",
        "y el plan va en un issue de GitHub (AGENTS.md). Pasa lo que tenga a un issue y bórrala.",
      ]
    : [];
}

/** Uncommitted files that still exist (added, changed or new), relative to the repo. */
function uncommitted(): string[] {
  const status = execFileSync(
    "git",
    ["status", "--porcelain", "--untracked-files=all"],
    {
      encoding: "utf8",
    },
  );
  return status
    .split("\n")
    .filter(
      (line) =>
        line.length > 3 && !line.startsWith(" D") && !line.startsWith("D "),
    )
    .map((line) => line.slice(3).split(" -> ").at(-1) ?? "");
}

function main(args: string[]): number {
  if (args.includes("--changed")) {
    const missing = missingCompanions(uncommitted(), (path) =>
      readFileSync(path, "utf8"),
    );
    if (missing.length === 0) return 0;
    process.stderr.write(
      [
        "Este código cambió y ninguna prueba cambiada lo toca:",
        ...missing.map((path) => `  ${path}`),
        "Agrega o cambia su prueba en el nivel que pide el skill testing",
        "(.claude/skills/testing/SKILL.md). Si de verdad no hace falta (solo un comentario,",
        "un renombre), dile a la persona por qué.",
        "",
      ].join("\n"),
    );
    return 1;
  }
  const suites = listedSuites();
  const untaggedTests = untagged(suites);
  const stories = unnamedStories(suites);
  const specs = specsFolder(existsSync);
  if (untaggedTests.length === 0 && stories.length === 0 && specs.length === 0)
    return 0;
  const report: string[] = [...specs];
  if (untaggedTests.length > 0)
    report.push(
      "Estas pruebas e2e no dicen su nivel (@smoke, @story o @journey):",
      ...untaggedTests,
    );
  if (stories.length > 0)
    report.push(
      "Estas @story no dicen qué funcionalidad prueban (skill testing):",
      ...stories,
    );
  process.stderr.write([...report, ""].join("\n"));
  return 1;
}

if (process.argv[1]?.endsWith("test-levels.mts"))
  process.exitCode = main(process.argv.slice(2));
