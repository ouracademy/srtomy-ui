import { createPostHogAdapter } from "@flags-sdk/posthog";
import { evaluate, flag } from "flags/next";
import { connection } from "next/server";
import { env } from "../../env";
import { flagRegistry, type FlagDefinition } from "./registry";

export type FlagValues = Readonly<Record<string, boolean>>;
type Provider = (keys: string[]) => Promise<Record<string, unknown>>;

// The same id for every evaluation: PostHog never learns who asked.
const EVALUATION_ID = "ovejafiel";
// A slow PostHog must not slow the portal: past this, every flag is off.
const TIMEOUT_MS = 1000;

/** The value of every flag of the registry: its default unless the provider says otherwise. */
export async function resolveFlags(
  registry: readonly FlagDefinition[],
  provider: Provider | undefined,
): Promise<FlagValues> {
  const values = Object.fromEntries(
    registry.map(({ key, defaultValue }) => [key, defaultValue as boolean]),
  );
  if (!provider || registry.length === 0) return values;
  try {
    const answers = await provider(registry.map(({ key }) => key));
    for (const key of Object.keys(values)) {
      if (key in answers) values[key] = Boolean(answers[key]);
    }
  } catch {
    // PostHog failed or timed out: keep the defaults (everything off).
  }
  return values;
}

let postHog: ReturnType<typeof createPostHogAdapter> | undefined;

function postHogProvider(apiKey: string, host: string): Provider {
  return async (keys) => {
    postHog ??= createPostHogAdapter({
      postHogKey: apiKey,
      postHogOptions: {
        host,
        disableGeoip: true,
        requestTimeout: TIMEOUT_MS,
        featureFlagsRequestTimeoutMs: TIMEOUT_MS,
        featureFlagsRequestMaxRetries: 0,
        fetchRetryCount: 0,
        // The adapter reads flags through a snapshot that sends a
        // $feature_flag_called event per read, and this version has no option to
        // turn that off: dropping every event is the way to send none.
        before_send: () => null,
      },
    });
    const adapter = postHog;
    const flags = keys.map((key) =>
      flag<boolean, { distinctId: string }>({
        key,
        defaultValue: false,
        adapter: adapter(),
        identify: () => ({ distinctId: EVALUATION_ID }),
      }),
    );
    const values = await evaluate(flags);
    return Object.fromEntries(keys.map((key, i) => [key, values[i]]));
  };
}

function providerFromEnv(): Provider | undefined {
  const { FLAGS_FIXED_VALUES, POSTHOG_PROJECT_API_KEY, POSTHOG_HOST } = env;
  if (FLAGS_FIXED_VALUES) return async () => FLAGS_FIXED_VALUES;
  if (POSTHOG_PROJECT_API_KEY && POSTHOG_HOST)
    return postHogProvider(POSTHOG_PROJECT_API_KEY, POSTHOG_HOST);
  return undefined;
}

/** Evaluated on the server, once per request, for the portal layout. */
export async function getFlagValues(): Promise<FlagValues> {
  // With flags declared, never bake values at build time: the build may not
  // have the PostHog variables that the running server has.
  if (flagRegistry.length > 0) await connection();
  return resolveFlags(flagRegistry, providerFromEnv());
}
