/**
 * What the app does, read from its e2e tests without running them (the `testing` skill): each
 * `@story` describe is «Módulo › Funcionalidad» and each of its tests is a scenario.
 * Runs with Node's own TypeScript support:
 *
 *   node scripts/features.mts         the tree module → feature → scenarios, for the terminal
 *   node scripts/features.mts --md    the same tree in Markdown
 */
import { execFileSync } from "node:child_process";

/** One test as `playwright test --list --reporter=json` reports it (only what is read here). */
export interface ListedSpec {
  file: string;
  title: string;
  tags: string[];
  tests?: { annotations?: { type: string; description?: string }[] }[];
}
export interface ListedSuite {
  title?: string;
  specs?: ListedSpec[];
  suites?: ListedSuite[];
}

export interface Feature {
  module: string;
  feature: string;
  issues: string[];
  scenarios: string[];
}
export interface Journey {
  title: string;
  file: string;
}
export interface Catalog {
  features: Feature[];
  journeys: Journey[];
}

/** The module and feature of a describe titled «Módulo › Funcionalidad». */
export const SEPARATOR = " › ";
export const NO_MODULE = "Sin módulo";

/** The title of a test without the level tags Playwright also reads from it. */
const scenario = (title: string) => title.replace(/\s*@\w+/g, "").trim();

const sorted = <T,>(items: T[], key: (item: T) => string) =>
  [...items].sort((a, b) => key(a).localeCompare(key(b), "es"));

/** Every test runs once per browser: each story and journey is listed once. */
export function catalog(suites: ListedSuite[]): Catalog {
  const features = new Map<string, Feature>();
  const journeys = new Map<string, Journey>();
  const walk = (suite: ListedSuite, describes: string[]) => {
    for (const spec of suite.specs ?? []) {
      const title = scenario(spec.title);
      if (spec.tags.includes("journey")) {
        journeys.set(`${spec.file}:${title}`, {
          title,
          file: `tests/${spec.file}`,
        });
        continue;
      }
      if (!spec.tags.includes("story")) continue;
      const named = describes.findLast((t) => t.includes(SEPARATOR));
      const [module, feature] = named
        ? [
            named.slice(0, named.indexOf(SEPARATOR)),
            named.slice(named.indexOf(SEPARATOR) + SEPARATOR.length),
          ]
        : [NO_MODULE, describes.at(-1) ?? `tests/${spec.file}`];
      const key = `${module}${SEPARATOR}${feature}`;
      const entry = features.get(key) ?? {
        module,
        feature,
        issues: [],
        scenarios: [],
      };
      for (const test of spec.tests ?? [])
        for (const { type, description } of test.annotations ?? [])
          if (
            type === "issue" &&
            description &&
            !entry.issues.includes(description)
          )
            entry.issues.push(description);
      if (!entry.scenarios.includes(title)) entry.scenarios.push(title);
      features.set(key, entry);
    }
    for (const child of suite.suites ?? [])
      walk(child, child.title ? [...describes, child.title] : describes);
  };
  // The top-level suites are the files; their titles are not describes.
  for (const file of suites) walk(file, []);
  return {
    features: sorted(
      [...features.values()],
      (f) =>
        `${f.module === NO_MODULE ? "￿" : f.module}${SEPARATOR}${f.feature}`,
    ),
    journeys: sorted([...journeys.values()], (j) => j.title),
  };
}

const issuesOf = (feature: Feature) =>
  feature.issues.length > 0
    ? ` (${feature.issues.join(", ")})`
    : " (sin issue)";

/** The catalog as a tree for the terminal, or as Markdown. */
export function render(
  { features, journeys }: Catalog,
  markdown: boolean,
): string {
  const lines: string[] = [];
  let current: string | undefined;
  for (const feature of features) {
    if (feature.module !== current) {
      current = feature.module;
      if (lines.length > 0 && lines.at(-1) !== "") lines.push("");
      lines.push(markdown ? `## ${current}` : current);
      if (markdown) lines.push("");
    }
    lines.push(
      markdown
        ? `### ${feature.feature}${issuesOf(feature)}`
        : `  ${feature.feature}${issuesOf(feature)}`,
    );
    if (markdown) lines.push("");
    for (const s of feature.scenarios)
      lines.push(markdown ? `- ${s}` : `    - ${s}`);
    if (markdown) lines.push("");
  }
  if (journeys.length > 0) {
    if (lines.length > 0 && lines.at(-1) !== "") lines.push("");
    lines.push(
      markdown ? "## Recorridos (`@journey`)" : "Recorridos (@journey)",
    );
    if (markdown) lines.push("");
    for (const j of journeys)
      lines.push(
        markdown
          ? `- ${j.title} (\`${j.file}\`)`
          : `  - ${j.title} (${j.file})`,
      );
  }
  return `${lines.join("\n").trimEnd()}\n`;
}

/** The e2e tests as Playwright lists them, without running them. */
export function listedSuites(): ListedSuite[] {
  const listed = execFileSync(
    process.execPath,
    [
      "node_modules/@playwright/test/cli.js",
      "test",
      "--list",
      "--reporter=json",
    ],
    { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
  );
  return (JSON.parse(listed) as { suites: ListedSuite[] }).suites;
}

if (process.argv[1]?.endsWith("features.mts"))
  process.stdout.write(
    render(catalog(listedSuites()), process.argv.includes("--md")),
  );
