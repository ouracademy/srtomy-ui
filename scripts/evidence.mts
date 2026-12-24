/**
 * The captures of a PR, taken by the `capturas` job of CI: one or two pictures of what the PR
 * adds, from its own e2e tests, so the owner sees the change instead of reading about it.
 *
 * Which tests: among the `@story` and `@journey` files the PR adds or changes, the tests tagged
 * `@captura`; with none tagged, the first test of each file. Never more than two. Tag with
 * `@captura` the test that ends on the screen that shows the main thing. The picture is the page
 * when the test ends, with the fixtures' fictional data. To show the flow, not only its end, the
 * test attaches the screens on the way, in order, each named `captura: <what it shows>`:
 *
 *   await test.info().attach("captura: la lista con el botón Exportar", {
 *     body: await page.screenshot(), contentType: "image/png" });
 *
 * At most six pictures in all.
 *
 * A PR that changes a screen without touching a `@story` or `@journey` (a small change, whose test
 * is rightly a component test: the `testing` skill) still gets pictures, so it needs no step from
 * whoever opens it: CI follows the imports from the changed files of `app/` up to the pages they
 * end in (dependency-cruiser's JSON), and takes the existing `@story` and `@journey` tests that
 * open those pages with `page.goto`, the test around each `goto`. Those pictures show the screen
 * the PR touches as the test ends, not always the new detail; the comment says so.
 *
 * Runs with Node's own TypeScript support:
 *
 *   node scripts/evidence.mts files <path>...           the @story and @journey files among the given
 *                                                       ones (CI gives those the PR adds or changes)
 *   node scripts/evidence.mts screens <deps.json> <path>...
 *                                                       the first `goto` line, as tests/<file>:<line>,
 *                                                       of each @story and @journey file that opens a
 *                                                       page the given files of app/ end in
 *   node scripts/evidence.mts pick <list.json> [<tests/file:line>...]
 *                                                       the tests to capture, as tests/<file>:<line>,
 *                                                       from `playwright test --list --reporter=json`;
 *                                                       with `goto` lines, the tests around them
 *   node scripts/evidence.mts comment <results.json> <dir> <url> [--screens]
 *                                                       copies each screenshot of the JSON report
 *                                                       to <dir> and prints the PR comment, with
 *                                                       the pictures served from <url>; --screens
 *                                                       when they come from the screens it touches
 */
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { basename, join } from "node:path";

import { storyChanges } from "./story-changes.mts";

export const MAX_CAPTURES = 2;
export const MAX_PICTURES = 6;
export const TAG = "captura";
/** The name a test gives a screen it attaches on the way: `captura: <what it shows>`. */
const STEP = `${TAG}:`;
/** The first line of the comment, so CI edits its own comment instead of adding one per push. */
export const MARKER = "<!-- capturas -->";

/** A test as `playwright test --list --reporter=json` reports it (only what is read here). */
interface Attachment {
  name: string;
  path?: string;
  /** Base64, when the test attached the picture's bytes instead of a file. */
  body?: string;
}
interface Result {
  status: string;
  attachments?: Attachment[];
}
export interface Spec {
  file: string;
  line: number;
  title: string;
  tags: string[];
  tests?: { results?: Result[] }[];
}
export interface Suite {
  specs?: Spec[];
  suites?: Suite[];
}

const specsOf = (suites: Suite[]): Spec[] =>
  suites.flatMap((suite) => [
    ...(suite.specs ?? []),
    ...specsOf(suite.suites ?? []),
  ]);

/** The title of a test without the tags Playwright also reads from it. */
const scenario = (title: string) =>
  title
    .split(/\s+/)
    .filter((word) => word !== "" && !word.startsWith("@"))
    .join(" ");

/**
 * The tests to capture, as `tests/<file>:<line>`: the tagged ones, or the first of each file.
 * Given the `goto` lines of `screens`, in their order, the `@story` or `@journey` test around each
 * one instead (the first of its file when the `goto` is above every test, as in a `beforeEach`).
 */
export function pick(
  suites: Suite[],
  max = MAX_CAPTURES,
  gotos: string[] = [],
): string[] {
  const specs = specsOf(suites).sort(
    (a, b) => a.file.localeCompare(b.file) || a.line - b.line,
  );
  if (gotos.length > 0) return around(specs, gotos).slice(0, max);
  const tagged = specs.filter((spec) => spec.tags.includes(TAG));
  const firsts = specs.filter(
    (spec, i) => specs.findIndex((other) => other.file === spec.file) === i,
  );
  const chosen = tagged.length > 0 ? tagged : firsts;
  const tests = chosen.map((spec) => `tests/${spec.file}:${spec.line}`);
  return [...new Set(tests)].slice(0, max);
}

const LEVELS = new Set(["story", "journey"]);

function around(specs: Spec[], gotos: string[]): string[] {
  const tests = gotos.flatMap((at) => {
    const match = /^tests\/(.+):(\d+)$/.exec(at);
    if (!match) return [];
    const [, file, line] = match;
    const inFile = specs.filter(
      (spec) => spec.file === file && spec.tags.some((tag) => LEVELS.has(tag)),
    );
    const before = inFile.findLast((spec) => spec.line <= Number(line));
    const spec = before ?? inFile[0];
    return spec ? [`tests/${spec.file}:${spec.line}`] : [];
  });
  return [...new Set(tests)];
}

/** A changed file that can change a screen: code or styles of `app/`, not a test. */
const SCREEN_CODE = /^app\/.+\.(tsx?|jsx?|css)$/;
const TEST_CODE = /(\.test\.|\.test-utils\.)/;
/** The files of the App Router that make a route: a page, or what wraps every route below it. */
const ROUTE_FILE =
  /^(page|layout|template|loading|error|not-found|default)\.(tsx?|jsx?)$/;

/** A route as segments: a literal, `*` for one dynamic segment, `**` for a catch-all. */
export interface Route {
  segments: string[];
  /** A layout and its kin wrap every route below them, not only their own. */
  prefix: boolean;
}

/** The route a file of `app/` makes, if it is a route file. */
export function routeOf(path: string): Route | undefined {
  const parts = path.split("/");
  const file = parts.pop() ?? "";
  const name = ROUTE_FILE.exec(file)?.[1];
  if (parts[0] !== "app" || name === undefined) return undefined;
  const segments = parts
    .slice(1)
    .filter((part) => !/^\(.*\)$/.test(part) && !part.startsWith("@"))
    .map((part) => {
      if (part.startsWith("[[...") || part.startsWith("[...")) return "**";
      return part.startsWith("[") ? "*" : part;
    });
  return { segments, prefix: name !== "page" };
}

/** A module of dependency-cruiser's JSON output (only what is read here). */
export interface Module {
  source: string;
  dependencies: { resolved: string }[];
}

/** The routes whose files import, directly or not, one of the changed files (or are one). */
export function routesReached(modules: Module[], changed: string[]): Route[] {
  const importers = new Map<string, string[]>();
  for (const importer of modules)
    for (const dependency of importer.dependencies)
      importers.set(dependency.resolved, [
        ...(importers.get(dependency.resolved) ?? []),
        importer.source,
      ]);
  const seen = new Set<string>();
  const queue = changed.filter(
    (path) => SCREEN_CODE.test(path) && !TEST_CODE.test(path),
  );
  while (queue.length > 0) {
    const path = queue.shift() ?? "";
    if (seen.has(path) || TEST_CODE.test(path)) continue;
    seen.add(path);
    queue.push(...(importers.get(path) ?? []));
  }
  return [...seen].flatMap((path) => routeOf(path) ?? []);
}

/** The pages a test file opens with `page.goto`, as segments (`*` for each `${...}`), by line. */
export function visits(
  content: string,
): { line: number; segments: string[] }[] {
  return [...content.matchAll(/\.goto\(\s*(["'`])([^"'`]*)\1/g)].flatMap(
    (match) => {
      const url = (match[2] ?? "").split(/[?#]/)[0] ?? "";
      if (!url.startsWith("/")) return [];
      const line = content.slice(0, match.index).split("\n").length;
      const segments = url
        .split("/")
        .filter((part) => part !== "")
        .map((part) => (part.includes("${") ? "*" : part));
      return [{ line, segments }];
    },
  );
}

/** Whether a page a test opens is the route, or below it when the route wraps others. */
export function opens(route: Route, visited: string[]): boolean {
  for (const [i, segment] of route.segments.entries()) {
    if (segment === "**") return visited.length > i;
    const part = visited[i];
    if (part === undefined) return false;
    if (segment !== "*" && segment !== part) return false;
  }
  return route.prefix || visited.length === route.segments.length;
}

/**
 * The first `goto` line, as `tests/<file>:<line>`, of each `@story` and `@journey` file that opens
 * one of the routes, so the pictures come from different files; the files that open them most often
 * first.
 */
export function screens(
  routes: Route[],
  files: { path: string; content: string }[],
): string[] {
  const stories = new Set(
    storyChanges(files.map((file) => ({ ...file, deleted: false }))).map(
      (change) => change.path,
    ),
  );
  return files
    .filter((file) => stories.has(file.path))
    .map((file) => ({
      path: file.path,
      lines: visits(file.content)
        .filter((visit) => routes.some((route) => opens(route, visit.segments)))
        .map((visit) => visit.line),
    }))
    .filter((file) => file.lines.length > 0)
    .sort(
      (a, b) => b.lines.length - a.lines.length || a.path.localeCompare(b.path),
    )
    .map((file) => `${file.path}:${file.lines[0] ?? 0}`);
}

/** A picture to publish: a file of the report, or the base64 bytes a test attached. */
export type Shot = { title: string } & ({ path: string } | { body: string });

const picture = (title: string, attachment: Attachment): Shot[] => {
  if (attachment.path !== undefined) return [{ title, path: attachment.path }];
  if (attachment.body !== undefined) return [{ title, body: attachment.body }];
  return [];
};

/**
 * The pictures each test left in a JSON report, from its last attempt: the steps it attached,
 * in order, then the screenshot taken as it ended.
 */
export function shots(suites: Suite[]): Shot[] {
  return specsOf(suites).flatMap((spec) => {
    const attachments = spec.tests?.[0]?.results?.at(-1)?.attachments ?? [];
    const steps = attachments
      .filter((attachment) => attachment.name.startsWith(STEP))
      .flatMap((attachment) =>
        picture(attachment.name.slice(STEP.length).trim(), attachment),
      );
    const end = attachments.find(
      (attachment) => attachment.name === "screenshot",
    );
    return [...steps, ...(end ? picture(scenario(spec.title), end) : [])];
  });
}

/** The comment on the PR, with each picture served at `<url>/<name>`. */
export function comment(
  pictures: { title: string; name: string }[],
  url: string,
  fromScreens = false,
): string {
  const note = fromScreens
    ? "_Este PR no cambia pruebas `@story` ni `@journey`, así que son las pantallas que toca, al terminar pruebas que ya existían, con datos ficticios: puede que no muestren el detalle nuevo. Para mostrarlo, agrega o extiende una prueba `@story` y márcala con `@captura`._"
    : "_Los pasos que cada prueba adjunta y la pantalla al terminarla, con datos ficticios. Para elegir otra, marca su prueba con `@captura`._";
  return [
    MARKER,
    fromScreens
      ? "### 📸 Pantallas que toca este PR"
      : "### 📸 Capturas de este PR",
    "",
    ...pictures.flatMap(({ title, name }) => {
      const caption = title.replace(/[[\]()]/g, "");
      return [`**${caption}**`, "", `![${caption}](${url}/${name})`, ""];
    }),
    note,
    "",
  ].join("\n");
}

interface Report {
  suites?: Suite[];
}

function readSuites(path: string): Suite[] {
  const report = JSON.parse(readFileSync(path, "utf8")) as Report;
  return report.suites ?? [];
}

function main(args: string[]): number {
  const [command, ...rest] = args;
  if (command === "files") {
    const files = storyChanges(
      rest
        .filter((path) => existsSync(path))
        .map((path) => ({
          path,
          content: readFileSync(path, "utf8"),
          deleted: false,
        })),
    ).map((change) => change.path);
    process.stdout.write(files.join(" "));
    return 0;
  }
  const [first, ...paths] = rest;
  if (command === "screens" && first) {
    const { modules } = JSON.parse(readFileSync(first, "utf8")) as {
      modules: Module[];
    };
    const routes = routesReached(modules, paths);
    const tests = readdirSync("tests")
      .filter((name) => name.endsWith(".spec.ts"))
      .map((name) => {
        const path = `tests/${name}`;
        return { path, content: readFileSync(path, "utf8") };
      });
    process.stdout.write(screens(routes, tests).join(" "));
    return 0;
  }
  if (command === "pick" && first) {
    process.stdout.write(
      pick(readSuites(first), MAX_CAPTURES, paths).join(" "),
    );
    return 0;
  }
  const [report, dir, url, flag] = rest;
  if (command === "comment" && report && dir && url) {
    mkdirSync(dir, { recursive: true });
    const pictures = shots(readSuites(report))
      .slice(0, MAX_PICTURES)
      .map((shot, i) => {
        if ("path" in shot) {
          const name = `${i + 1}-${basename(shot.path)}`;
          copyFileSync(shot.path, join(dir, name));
          return { title: shot.title, name };
        }
        const name = `${i + 1}-paso.png`;
        writeFileSync(join(dir, name), Buffer.from(shot.body, "base64"));
        return { title: shot.title, name };
      });
    if (pictures.length > 0)
      process.stdout.write(comment(pictures, url, flag === "--screens"));
    return 0;
  }
  process.stderr.write(
    "Uso: evidence.mts files <path>... | screens <deps.json> <path>... | pick <list.json> [<test>...] | comment <results.json> <dir> <url> [--screens]\n",
  );
  return 2;
}

if (process.argv[1]?.endsWith("evidence.mts"))
  process.exitCode = main(process.argv.slice(2));
