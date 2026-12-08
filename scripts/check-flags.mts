// Fails when a feature flag of app/portal/flags/registry.ts breaks the rules
// written there. Run by `pnpm check`; the rules live in `problems`.
import { flagRegistry } from "../app/portal/flags/registry.ts";

const TYPES = ["release", "experiment", "ops"];
const KEY = /^(release|experiment|ops)(_[a-z0-9]+)+$/;
const TICKET = /^[\w.-]+\/[\w.-]+#\d+$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

type Entry = Record<string, unknown>;

// A value that is not a string counts as missing: `String(value)` would print "[object Object]".
function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function keyProblem(key: string, type: string): string | undefined {
  if (!KEY.test(key))
    return "the key must be <type>_<feature>, lowercase with underscores";
  if (!key.startsWith(`${type}_`)) return "the key must start with its type";
  if (type === "ops" && !key.startsWith("ops_disable_"))
    return "an ops flag is named for its emergency state: ops_disable_<feature>";
  return undefined;
}

function releaseProblems(entry: Entry, today: string): string[] {
  const found: string[] = [];
  const expires = text(entry.expires);
  if (!DAY.test(expires))
    found.push("a release flag needs an expires date (YYYY-MM-DD)");
  else if (expires < today)
    found.push(`expired on ${expires}: remove it or fix its ticket`);
  if (!TICKET.test(text(entry.cleanupTicket)))
    found.push("a release flag needs a cleanupTicket (owner/repo#N)");
  return found;
}

function entryProblems(
  entry: Entry,
  today: string,
  seen: Set<string>,
): string[] {
  const key = text(entry.key);
  const type = text(entry.type);
  const found: (string | undefined)[] = [keyProblem(key, type)];
  if (seen.has(key)) found.push("the key is declared twice");
  seen.add(key);
  if (!TYPES.includes(type))
    found.push("type must be release, experiment or ops");
  if (entry.defaultValue !== false)
    found.push("the default value must be false");
  if (!TICKET.test(text(entry.ticket)))
    found.push("ticket is missing (owner/repo#N)");
  if (type === "release") found.push(...releaseProblems(entry, today));
  const where = `«${key || "no key"}»`;
  return found.filter((p) => p !== undefined).map((p) => `${where}: ${p}`);
}

export function problems(registry: readonly Entry[], today: string): string[] {
  const seen = new Set<string>();
  return registry.flatMap((entry) => entryProblems(entry, today, seen));
}

function main(): number {
  const today = new Date().toISOString().slice(0, 10);
  const found = problems(flagRegistry, today);
  if (found.length === 0) return 0;
  process.stderr.write(
    ["Feature flags (app/portal/flags/registry.ts):", ...found, ""].join("\n"),
  );
  return 1;
}

if (process.argv[1]?.endsWith("check-flags.mts")) process.exitCode = main();
