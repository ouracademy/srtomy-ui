// Fails when a feature flag of app/portal/flags/registry.ts breaks the rules
// written there. Run by `pnpm check`; the rules live in `problems`.
import { flagRegistry } from "../app/portal/flags/registry.ts";

const TYPES = ["release", "experiment", "ops"];
const KEY = /^(release|experiment|ops)(_[a-z0-9]+)+$/;
const TICKET = /^[\w.-]+\/[\w.-]+#\d+$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

type Entry = Record<string, unknown>;

export function problems(registry: readonly Entry[], today: string): string[] {
  const found: string[] = [];
  const seen = new Set<unknown>();
  for (const entry of registry) {
    const where = `«${String(entry.key)}»`;
    const add = (text: string) => found.push(`${where}: ${text}`);
    if (typeof entry.key !== "string" || !KEY.test(entry.key))
      add("the key must be <type>_<feature>, lowercase with underscores");
    else if (!entry.key.startsWith(`${String(entry.type)}_`))
      add("the key must start with its type");
    else if (entry.type === "ops" && !entry.key.startsWith("ops_disable_"))
      add(
        "an ops flag is named for its emergency state: ops_disable_<feature>",
      );
    if (seen.has(entry.key)) add("the key is declared twice");
    seen.add(entry.key);
    if (!TYPES.includes(String(entry.type)))
      add("type must be release, experiment or ops");
    if (entry.defaultValue !== false) add("the default value must be false");
    if (!TICKET.test(String(entry.ticket ?? "")))
      add("ticket is missing (owner/repo#N)");
    if (entry.type === "release") {
      if (!DAY.test(String(entry.expires ?? "")))
        add("a release flag needs an expires date (YYYY-MM-DD)");
      else if (String(entry.expires) < today)
        add(`expired on ${String(entry.expires)}: remove it or fix its ticket`);
      if (!TICKET.test(String(entry.cleanupTicket ?? "")))
        add("a release flag needs a cleanupTicket (owner/repo#N)");
    }
  }
  return found;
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
