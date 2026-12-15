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
 * At most six pictures in all. Runs with Node's own TypeScript support:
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
import {
  copyFileSync,
  existsSync,
  mkdirSync,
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
): string {
  return [
    MARKER,
    "### 📸 Capturas de este PR",
    "",
    ...pictures.flatMap(({ title, name }) => {
      const caption = title.replace(/[[\]()]/g, "");
      return [`**${caption}**`, "", `![${caption}](${url}/${name})`, ""];
    }),
    "_Los pasos que cada prueba adjunta y la pantalla al terminarla, con datos ficticios. Para elegir otra, marca su prueba con `@captura`._",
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
