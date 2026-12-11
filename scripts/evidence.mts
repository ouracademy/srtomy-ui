/**
 * The captures of a PR, taken by the `capturas` job of CI: one or two pictures of what the PR
 * adds, from its own e2e tests, so the owner sees the change instead of reading about it.
 *
 * Which tests: among the `@story` and `@journey` files the PR adds or changes, the tests tagged
 * `@captura`; with none tagged, the first test of each file. Never more than two. Tag with
 * `@captura` the test that ends on the screen that shows the main thing. The picture is the page
 * when the test ends, with the fixtures' fictional data. Runs with Node's own TypeScript support:
 *
 *   node scripts/evidence.mts files <path>...           the @story and @journey files among the given
 *                                                       ones (CI gives those the PR adds or changes)
 *   node scripts/evidence.mts pick <list.json>          the tests to capture, as tests/<file>:<line>,
 *                                                       from `playwright test --list --reporter=json`
 *   node scripts/evidence.mts comment <results.json> <dir> <url>
 *                                                       copies each screenshot of the JSON report
 *                                                       to <dir> and prints the PR comment, with
 *                                                       the pictures served from <url>
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";

import { storyChanges } from "./story-changes.mts";

export const MAX_CAPTURES = 2;
export const TAG = "captura";
/** The first line of the comment, so CI edits its own comment instead of adding one per push. */
export const MARKER = "<!-- capturas -->";

/** A test as `playwright test --list --reporter=json` reports it (only what is read here). */
interface Attachment {
  name: string;
  path?: string;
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

/** The tests to capture, as `tests/<file>:<line>`: the tagged ones, or the first of each file. */
export function pick(suites: Suite[], max = MAX_CAPTURES): string[] {
  const specs = specsOf(suites).sort(
    (a, b) => a.file.localeCompare(b.file) || a.line - b.line,
  );
  const tagged = specs.filter((spec) => spec.tags.includes(TAG));
  const firsts = specs.filter(
    (spec, i) => specs.findIndex((other) => other.file === spec.file) === i,
  );
  const chosen = tagged.length > 0 ? tagged : firsts;
  const tests = chosen.map((spec) => `tests/${spec.file}:${spec.line}`);
  return [...new Set(tests)].slice(0, max);
}

export interface Shot {
  title: string;
  path: string;
}

/** The screenshot each test left in a JSON report: the one of its last attempt. */
export function shots(suites: Suite[]): Shot[] {
  return specsOf(suites).flatMap((spec) => {
    const last = spec.tests?.[0]?.results?.at(-1);
    const shot = last?.attachments?.find(
      (attachment) =>
        attachment.name === "screenshot" && attachment.path !== undefined,
    );
    return shot?.path ? [{ title: scenario(spec.title), path: shot.path }] : [];
  });
}

/** The comment on the PR, with each picture served at `<url>/<name>`. */
export function comment(
  pictures: { title: string; name: string }[],
  url: string,
): string {
  return [
    MARKER,
    "### 📸 Capturas de este PR",
    "",
    ...pictures.flatMap(({ title, name }) => {
      const caption = title.replace(/[[\]()]/g, "");
      return [`**${caption}**`, "", `![${caption}](${url}/${name})`, ""];
    }),
    "_La pantalla al terminar cada prueba, con datos ficticios. Para elegir otra, marca su prueba con `@captura`._",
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
  if (command === "pick" && rest[0]) {
    process.stdout.write(pick(readSuites(rest[0])).join(" "));
    return 0;
  }
  const [report, dir, url] = rest;
  if (command === "comment" && report && dir && url) {
    mkdirSync(dir, { recursive: true });
    const pictures = shots(readSuites(report))
      .slice(0, MAX_CAPTURES)
      .map((shot, i) => {
        const name = `${i + 1}-${basename(shot.path)}`;
        copyFileSync(shot.path, join(dir, name));
        return { title: shot.title, name };
      });
    if (pictures.length > 0) process.stdout.write(comment(pictures, url));
    return 0;
  }
  process.stderr.write(
    "Uso: evidence.mts files <path>... | pick <list.json> | comment <results.json> <dir> <url>\n",
  );
  return 2;
}

if (process.argv[1]?.endsWith("evidence.mts"))
  process.exitCode = main(process.argv.slice(2));
