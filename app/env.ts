import { z } from "zod";

const schema = z.object({
  NEXT_PUBLIC_AUTH0_DOMAIN: z.string().min(1),
  NEXT_PUBLIC_AUTH0_CLIENT_ID: z.string().min(1),
  NEXT_PUBLIC_AUTH0_AUDIENCE: z.string().optional(),
  NEXT_PUBLIC_API_URL: z.string(),
  // Origin of srtomy-agent (without /chat). Without it the AI assistant is
  // hidden, so the portal can ship before the agent is deployed.
  NEXT_PUBLIC_AGENT_URL: z.url({ protocol: /^https?$/ }).optional(),
  // Server only: origin of srtomy-api for the calls the Next server makes (the
  // landing's plans). Without it they go to NEXT_PUBLIC_API_URL; the e2e set it
  // to their stub, because Playwright cannot intercept the server's requests.
  SERVER_API_URL: z.url({ protocol: /^https?$/ }).optional(),
  // Server only (never NEXT_PUBLIC_*). Without the PostHog pair no call is
  // made and every feature flag has its default value (off).
  POSTHOG_PROJECT_API_KEY: z.string().min(1).optional(),
  POSTHOG_HOST: z.url({ protocol: /^https?$/ }).optional(),
  // JSON like {"release_x":true}: replaces PostHog with fixed values, for the
  // e2e server (playwright.config.ts). Never set it in a deployed environment.
  FLAGS_FIXED_VALUES: z
    .string()
    .transform((text) => JSON.parse(text) as unknown)
    .pipe(z.record(z.string(), z.boolean()))
    .optional(),
});

// Next.js only inlines NEXT_PUBLIC_* when accessed as `process.env.NAME`, so
// each variable is listed explicitly instead of passing `process.env`.
const parsed = schema.safeParse({
  NEXT_PUBLIC_AUTH0_DOMAIN: process.env.NEXT_PUBLIC_AUTH0_DOMAIN,
  NEXT_PUBLIC_AUTH0_CLIENT_ID: process.env.NEXT_PUBLIC_AUTH0_CLIENT_ID,
  NEXT_PUBLIC_AUTH0_AUDIENCE: process.env.NEXT_PUBLIC_AUTH0_AUDIENCE,
  NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  // An empty value (a blank line in .env) means "not set", not an invalid URL.
  NEXT_PUBLIC_AGENT_URL: process.env.NEXT_PUBLIC_AGENT_URL || undefined,
  SERVER_API_URL: process.env.SERVER_API_URL || undefined,
  POSTHOG_PROJECT_API_KEY: process.env.POSTHOG_PROJECT_API_KEY || undefined,
  POSTHOG_HOST: process.env.POSTHOG_HOST || undefined,
  FLAGS_FIXED_VALUES: process.env.FLAGS_FIXED_VALUES || undefined,
});

if (!parsed.success) {
  const missing = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
  throw new Error(`Invalid environment variables: ${missing}`);
}

export const env = parsed.data;
